"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useReducer, useRef, useState, type SubmitEvent } from "react";
import { briefSchema, kitSchema, LIMITS, type Brief, type KitRequest } from "@/lib/kit";
import { initialSession, loadSession, reduce, saveSession } from "@/lib/session";
import { Icon, Reel } from "./icons";
import { KitPanel } from "./kit-panel";
import astronaut from "../../public/examples/astronaut.jpg";
import brawl from "../../public/examples/brawl.jpg";
import city from "../../public/examples/city.jpg";

const EXAMPLES: (Pick<Brief, "type" | "topic"> & { image: StaticImageData })[] = [
  {
    type: "film",
    topic: "A cinematic short about a lonely astronaut finding a signal from Earth.",
    image: astronaut,
  },
  {
    type: "song",
    topic: "A slow synth ballad about the last look at your city from a night flight out.",
    image: city,
  },
  {
    type: "film",
    topic: "A comedy short where two rival street musicians have to share one corner.",
    image: brawl,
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

  function fillExample({ type, topic }: (typeof EXAMPLES)[number]) {
    dispatch({ do: "brief", change: { type, topic } });
    topicRef.current?.focus();
  }

  const film = brief.type === "film";

  return (
    <div data-type={brief.type} className="lg:grid lg:grid-cols-[38fr_62fr]">
      <div className="bg-stock px-5 pt-3 pb-8 transition-colors sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:[scrollbar-color:var(--color-ink)_transparent] lg:[scrollbar-width:thin]">
        <header className="flex min-h-11 items-center justify-between">
          <p className="display flex items-center gap-2 text-2xl">
            <Reel className="size-7" />
            Cue
          </p>
          {(kit || brief.topic || extras > 0 || pending) && (
            <button type="button" onClick={startOver} className="btn -mr-3">
              Start over
            </button>
          )}
        </header>

        <h1 className="display mt-6 text-[clamp(2.75rem,4.5vw,4.5rem)] lg:mt-10">
          {film ? "Got a film?" : "Got a song?"}
          <br />
          Let’s name it.
        </h1>
        <p className="mt-4 max-w-[40ch] text-lg leading-snug">
          Tell Cue what it’s about. You get YouTube titles, a description and hashtags back.
        </p>

        <form onSubmit={submit} noValidate className="mt-6 max-w-xl">
          <fieldset>
            <legend className="sr-only">What are you releasing?</legend>
            <div className="grid grid-cols-2 overflow-hidden rounded-[10px] border-[1.5px] border-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2">
              {(["song", "film"] as const).map((type) => (
                <label
                  key={type}
                  className="flex min-h-14 items-center justify-center gap-2.5 text-lg font-bold transition-colors hover:bg-ink/10 has-checked:bg-ink has-checked:text-white"
                >
                  <input
                    type="radio"
                    name="type"
                    value={type}
                    checked={brief.type === type}
                    onChange={() => dispatch({ do: "brief", change: { type } })}
                    className="peer sr-only"
                  />
                  <Icon name={type} className="size-6 peer-checked:text-stock" />
                  {type === "song" ? "Song" : "Short film"}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-4">
            <div className="label">
              <div className="label-band">
                <label htmlFor="topic" className="font-bold">
                  The idea or working title
                </label>
                <span
                  className={`text-sm ${brief.topic.length > LIMITS.topic ? "font-bold text-stock" : ""}`}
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
                  film
                    ? "What happens in the film, and how does it feel?"
                    : "What is the song about, and how does it sound?"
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
                className="ruled"
              />
            </div>
            {error?.field === "topic" && (
              <Problem id="topic-error">{error.message}</Problem>
            )}
          </div>

          <details className="group mt-2">
            <summary className="btn -ml-3 marker:content-none">
              <Icon name="down" className="size-4 transition-transform group-open:rotate-180" />
              Mood, audience and tone {extras ? `(${extras} set)` : "(optional)"}
            </summary>
            <div className="grid gap-3 pt-1 pb-4 sm:grid-cols-2">
              <Detail
                id="mood"
                label="Mood"
                placeholder="Wistful, tense"
                value={brief.mood}
                onChange={(mood) => dispatch({ do: "brief", change: { mood } })}
              />
              <div>
                <label htmlFor="tone" className="mb-1.5 block font-bold">
                  Tone of the copy
                </label>
                <div className="relative">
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
                  <Icon
                    name="down"
                    className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
                  />
                </div>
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

          <button
            type="submit"
            aria-disabled={pending}
            className="btn btn-solid mt-2 min-h-14 w-full rounded-[10px] text-lg"
          >
            {pending && <Reel className="spooling size-6" />}
            {pending ? "Generating…" : "Generate ideas"}
          </button>
          {error && !error.field && (
            <Problem>{error.message}</Problem>
          )}
          <p className="mt-3 text-sm">
            Your brief goes to an AI model through OpenRouter. Check the copy before you publish.
          </p>
        </form>
      </div>

      <main
        aria-labelledby="results-heading"
        aria-busy={pending}
        className="min-w-0 bg-sheet px-5 py-8 sm:px-10 lg:px-14 lg:py-10"
      >
        <div className="mx-auto max-w-[820px]">
          <div className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-x-6">
            <h2
              ref={resultsRef}
              id="results-heading"
              tabIndex={-1}
              className="display scroll-mt-6 text-[2rem] outline-none"
            >
              {kit ? "Your kit" : pending ? "Writing your kit" : "Or borrow an idea"}
            </h2>
            <div className="flex flex-wrap max-sm:-ml-3 sm:-mr-3">
              {previous && !pending && (
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ do: "restore" });
                    setAnnouncement("Previous kit restored.");
                    resultsRef.current?.focus({ preventScroll: true });
                  }}
                  className="btn"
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
                  {pending ? <Reel className="spooling size-5" /> : <Icon name="refresh" />}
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
              type={brief.type}
              kit={kit}
              selected={selected}
              onSelect={(index) => dispatch({ do: "select", index })}
              onEdit={(edited) => dispatch({ do: "edit", kit: edited })}
            />
          ) : pending ? (
            <Loading />
          ) : (
            <>
              <ul className="grid gap-5 sm:grid-cols-2">
                {EXAMPLES.map((example, index) => (
                  <li key={example.topic} className={index === 0 ? "sm:row-span-2" : ""}>
                    <button
                      type="button"
                      onClick={() => fillExample(example)}
                      className="label group flex h-full w-full flex-col text-left"
                    >
                      <Image
                        src={example.image}
                        alt=""
                        sizes="(width < 40rem) 100vw, 400px"
                        className={`min-h-0 w-full flex-1 object-cover max-sm:aspect-[8/5] max-sm:object-[50%_12%] ${index === 0 ? "" : "sm:aspect-[8/5]"}`}
                      />
                      <span
                        data-type={example.type}
                        className="flex w-full gap-3 p-3.5 leading-snug font-medium transition-colors group-hover:bg-stock"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-stock">
                          <Icon name={example.type} />
                        </span>
                        <span>
                          <span className="sr-only">
                            {example.type === "song" ? "Song: " : "Short film: "}
                          </span>
                          {example.topic}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm text-muted">
                Picking one fills in the form. Nothing is sent until you choose Generate ideas.
              </p>
            </>
          )}
        </div>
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
      <label htmlFor={props.id} className="mb-1.5 block font-bold">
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

function Problem({ id, children }: { id?: string; children: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-3 flex gap-2 rounded-lg bg-white px-3 py-2.5 font-medium text-bad"
    >
      <Icon name="warning" className="mt-0.5 size-5" />
      {children}
    </p>
  );
}

function Loading() {
  return (
    <div className="label">
      <div className="label-band">
        <p className="text-lg font-bold">Titles</p>
        <p className="text-sm">Up to 30 seconds</p>
      </div>
      <div className="divide-y divide-line" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((line) => (
          <div key={line} className="flex h-15 items-center px-4">
            <Reel className="spooling size-6" />
          </div>
        ))}
      </div>
    </div>
  );
}
