"use client";

import { useEffect, useReducer, useRef, useState, type SubmitEvent } from "react";
import { briefSchema, kitSchema, LIMITS, type Brief, type KitRequest } from "@/lib/kit";
import { initialSession, loadSession, reduce, saveSession } from "@/lib/session";
import { Icon } from "./icons";
import { KitPanel } from "./kit-panel";

const EXAMPLES: Pick<Brief, "type" | "topic">[] = [
  {
    type: "film",
    topic: "A cinematic short about a lonely astronaut finding a signal from Earth.",
  },
  {
    type: "song",
    topic: "A slow synth ballad about driving home the night before moving away for good.",
  },
  {
    type: "film",
    topic: "A comedy short where two rival street musicians have to share one corner.",
  },
];

const TONES = ["Cinematic", "Heartfelt", "Intriguing", "Playful", "Raw", "Understated"];
const CLIENT_TIMEOUT_MS = 45_000;

async function requestKit(request: KitRequest, signal: AbortSignal) {
  let response: Response;
  let body: { error?: { message?: string } } | null;
  try {
    response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(CLIENT_TIMEOUT_MS)]),
    });
    body = await response.json().catch(() => null);
  } catch {
    throw new Error("Couldn't reach Cue. Check your connection and try again.");
  }
  const kit = kitSchema.safeParse(body);
  if (response.ok && kit.success) return kit.data;
  throw new Error(body?.error?.message ?? "Something went wrong on the server. Try again.");
}

export function Workspace() {
  const [session, dispatch] = useReducer(reduce, initialSession);
  const { brief, kit, selected, previous, pending, error } = session;
  const [ready, setReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const request = useRef<AbortController | null>(null);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const revealResults = useRef(false);

  useEffect(() => {
    // Storage can only be read in the browser, after the server markup has hydrated.
    const saved = loadSession();
    if (saved) dispatch({ do: "load", saved });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    return () => request.current?.abort();
  }, []);

  useEffect(() => {
    if (ready) saveSession(session);
  }, [ready, session]);

  useEffect(() => {
    if (!revealResults.current) return;
    revealResults.current = false;
    // Stacked layout: the results are below the form, so take the user there once they render.
    if (!window.matchMedia("(width < 64rem)").matches) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
  }, [kit]);

  const extras = [brief.mood, brief.audience, brief.tone].filter((value) => value?.trim()).length;

  async function generate({ regenerate = false } = {}) {
    if (request.current) return;

    const valid = briefSchema.safeParse(brief);
    if (!valid.success) {
      const issue = valid.error.issues[0];
      const field = issue.path[0] as keyof Brief;
      dispatch({ do: "fail", error: { field, message: issue.message } });
      document.getElementById(field)?.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    dispatch({ do: "request" });
    setAnnouncement("Generating your kit.");
    try {
      const avoid = regenerate ? kit?.titles : undefined;
      const next = await requestKit({ ...valid.data, avoid }, controller.signal);
      if (controller.signal.aborted) return;
      revealResults.current = !regenerate;
      dispatch({ do: "succeed", kit: next });
      setAnnouncement("Your kit is ready.");
    } catch (cause) {
      if (controller.signal.aborted) return;
      setAnnouncement("");
      dispatch({ do: "fail", error: { message: (cause as Error).message } });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    void generate();
  }

  function startOver() {
    request.current?.abort();
    request.current = null;
    dispatch({ do: "reset" });
    setAnnouncement("Cleared.");
    topicRef.current?.focus();
  }

  function fillExample(example: (typeof EXAMPLES)[number]) {
    dispatch({ do: "brief", change: example });
    topicRef.current?.focus();
  }

  const requestError = error && !error.field && (
    <div role="alert" className="rounded-md border border-bad/60 px-4 py-3 text-bad">
      {error.message}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
      <header className="flex h-16 items-center justify-between border-b border-line">
        <p className="display flex items-center gap-2 text-2xl">
          <span className="cue-mark" aria-hidden="true" />
          Cue
        </p>
        {(kit || brief.topic || extras > 0 || pending) && (
          <button type="button" onClick={startOver} className="btn btn-quiet -mr-3 text-muted">
            Start over
          </button>
        )}
      </header>

      <main className="grid gap-10 py-6 lg:grid-cols-[38fr_62fr] lg:gap-12 lg:py-8">
        <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <h1 className="display text-4xl leading-[1.05] text-balance sm:text-[2.75rem]">
            From rough idea to ready to upload
          </h1>
          <p className="mt-3 text-muted">
            Describe a song or short film. Cue writes the YouTube titles, description and hashtags.
          </p>

          <form onSubmit={submit} noValidate className="mt-5 space-y-4">
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">What are you releasing?</legend>
              <div className="grid grid-cols-2 gap-1 rounded-md border border-edge bg-well p-1">
                {(["song", "film"] as const).map((type) => (
                  <label
                    key={type}
                    className="flex min-h-11 items-center justify-center rounded text-muted transition-colors hover:text-paper has-checked:bg-line has-checked:font-medium has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber"
                  >
                    <input
                      type="radio"
                      name="type"
                      value={type}
                      checked={brief.type === type}
                      onChange={() => dispatch({ do: "brief", change: { type } })}
                      className="sr-only"
                    />
                    {type === "song" ? "Song" : "Short film"}
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                <label htmlFor="topic" className="font-medium">
                  The idea or working title
                </label>
                <span
                  className={`${brief.topic.length > LIMITS.topic ? "text-bad" : "text-muted"}`}
                >
                  {brief.topic.length}/{LIMITS.topic}
                </span>
              </div>
              <textarea
                ref={topicRef}
                id="topic"
                rows={4}
                value={brief.topic}
                placeholder={
                  brief.type === "song"
                    ? "What is the song about, and how does it sound?"
                    : "What happens in the film, and how does it feel?"
                }
                aria-required="true"
                aria-invalid={error?.field === "topic"}
                aria-describedby={error?.field === "topic" ? "topic-error" : undefined}
                onChange={(event) =>
                  dispatch({ do: "brief", change: { topic: event.target.value } })
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void generate();
                }}
                className="field block resize-y"
              />
              {error?.field === "topic" && (
                <p id="topic-error" role="alert" className="mt-1.5 text-sm text-bad">
                  {error.message}
                </p>
              )}
            </div>

            <details className="group rounded-md border border-line">
              <summary className="flex min-h-11 items-center justify-between rounded-md px-3 text-sm font-medium marker:content-none">
                <span>
                  Mood, audience and tone{" "}
                  <span className="font-normal text-muted">
                    {extras ? `(${extras} set)` : "(optional)"}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="text-lg text-muted transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="grid gap-3 px-3 pt-1 pb-3 sm:grid-cols-2">
                <Detail
                  id="mood"
                  label="Mood"
                  placeholder="Wistful, tense"
                  value={brief.mood}
                  onChange={(mood) => dispatch({ do: "brief", change: { mood } })}
                />
                <div>
                  <label htmlFor="tone" className="mb-1.5 block text-sm font-medium">
                    Tone of the copy
                  </label>
                  <select
                    id="tone"
                    value={brief.tone}
                    onChange={(event) =>
                      dispatch({ do: "brief", change: { tone: event.target.value } })
                    }
                    className="field"
                  >
                    <option value="">No preference</option>
                    {TONES.map((tone) => (
                      <option key={tone}>{tone}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <Detail
                    id="audience"
                    label="Audience"
                    placeholder="Science fiction fans"
                    value={brief.audience}
                    onChange={(audience) => dispatch({ do: "brief", change: { audience } })}
                  />
                </div>
              </div>
            </details>

            <button type="submit" aria-disabled={pending} className="btn btn-primary w-full">
              {pending ? "Generating…" : "Generate ideas"}
            </button>
            {requestError}
            <p className="text-sm text-muted">
              Your brief goes to an AI model through OpenRouter. Check the copy before you publish.
            </p>
          </form>
        </div>

        <section aria-labelledby="results-heading" aria-busy={pending} className="min-w-0">
          <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2
              ref={resultsRef}
              id="results-heading"
              tabIndex={-1}
              className="display scroll-mt-4 text-3xl outline-none"
            >
              Publishing kit
            </h2>
            <div className="flex flex-wrap gap-2">
              {previous && !pending && (
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ do: "restore" });
                    setAnnouncement("Previous kit restored.");
                    resultsRef.current?.focus({ preventScroll: true });
                  }}
                  className="btn btn-quiet"
                >
                  <Icon name="undo" />
                  Restore previous
                </button>
              )}
              {kit && (
                <button
                  type="button"
                  aria-disabled={pending}
                  onClick={() => void generate({ regenerate: true })}
                  className="btn"
                >
                  {pending ? (
                    <span className="cue-mark cueing" aria-hidden="true" />
                  ) : (
                    <Icon name="refresh" />
                  )}
                  {pending ? "Regenerating…" : "Regenerate"}
                </button>
              )}
            </div>
          </div>

          <p role="status" className="sr-only">
            {announcement}
          </p>

          {kit ? (
            <KitPanel
              kit={kit}
              selected={selected}
              onSelect={(index) => dispatch({ do: "select", index })}
              onEdit={(edited) => dispatch({ do: "edit", kit: edited })}
            />
          ) : pending ? (
            <Loading />
          ) : (
            <div className="rounded-lg border border-line p-4 sm:p-6">
              <p className="max-w-[52ch]">
                You’ll get five titles, a description and a set of hashtags here, all ready to edit
                and copy.
              </p>
              <h3 className="mt-6 mb-2 font-medium">Start from an example</h3>
              <ul className="divide-y divide-line border-y border-line">
                {EXAMPLES.map((example) => (
                  <li key={example.topic}>
                    <button
                      type="button"
                      onClick={() => fillExample(example)}
                      className="flex min-h-11 w-full gap-4 py-3 text-left transition-colors hover:text-amber"
                    >
                      <span className="w-20 shrink-0 text-muted">
                        {example.type === "song" ? "Song" : "Short film"}
                      </span>
                      <span>{example.topic}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted">
                This fills in the brief. Nothing is sent until you choose Generate ideas.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function Detail(props: {
  id: string;
  label: string;
  placeholder: string;
  value?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1.5 block text-sm font-medium">
        {props.label}
      </label>
      <input
        id={props.id}
        value={props.value}
        maxLength={LIMITS.detail}
        placeholder={props.placeholder}
        onChange={(event) => props.onChange(event.target.value)}
        className="field"
      />
    </div>
  );
}

function Loading() {
  return (
    <div className="rounded-lg border border-line p-4 sm:p-6">
      <p className="flex items-center gap-3">
        <span className="cue-mark cueing text-xl" aria-hidden="true" />
        Writing your kit. This can take up to 30 seconds.
      </p>
      <div className="mt-6 divide-y divide-line border-y border-line" aria-hidden="true">
        {[72, 58, 80, 64, 50].map((width) => (
          <div key={width} className="flex h-14 items-center gap-4">
            <span className="h-8 w-6 shrink-0 rounded-[50%] border border-line" />
            <span className="h-3 rounded-sm bg-line" style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}
