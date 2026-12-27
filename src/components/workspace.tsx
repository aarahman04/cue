"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useReducer, useRef, useState, type SubmitEvent } from "react";
import { briefSchema, kitSchema, LIMITS, type Brief, type KitRequest } from "@/lib/kit";
import { initialSession, loadSession, reduce, saveSession } from "@/lib/session";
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
          <p className="display text-2xl">Cue</p>
          {(kit || brief.topic || extras > 0 || pending) && (
            <button type="button" onClick={startOver} className="text-btn">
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
          <fieldset className="flex gap-7">
            <legend className="sr-only">What are you releasing?</legend>
            {(["song", "film"] as const).map((type) => (
              <label key={type} className="flex min-h-11 items-center gap-2.5 text-lg font-bold">
                <input
                  type="radio"
                  name="type"
                  value={type}
                  checked={brief.type === type}
                  onChange={() => dispatch({ do: "brief", change: { type } })}
                  className="sr-only"
                />
                <span className="tick" aria-hidden="true" />
                {type === "song" ? "Song" : "Short film"}
              </label>
            ))}
          </fieldset>

          <div className="mt-3">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <label htmlFor="topic" className="font-bold">
                The idea or working title
              </label>
              <span
                className={`text-sm ${brief.topic.length > LIMITS.topic ? "font-bold underline" : ""}`}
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
              onChange={(event) => dispatch({ do: "brief", change: { topic: event.target.value } })}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void generate();
              }}
              className="field block resize-y"
            />
            {error?.field === "topic" && (
              <p id="topic-error" role="alert" className="mt-2 bg-white px-3 py-2 text-bad">
                {error.message}
              </p>
            )}
          </div>

          <details className="mt-1">
            <summary className="text-btn marker:content-none">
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

          <button
            type="submit"
            aria-disabled={pending}
            className="btn mt-2 min-h-14 w-full text-lg"
          >
            {pending ? "Generating…" : "Generate ideas"}
          </button>
          {error && !error.field && (
            <p role="alert" className="mt-3 bg-white px-3 py-2 text-bad">
              {error.message}
            </p>
          )}
          <p className="mt-3 text-sm">
            Your brief goes to an AI model through OpenRouter. Check the copy before you publish.
          </p>
        </form>
      </div>

      <main
        aria-labelledby="results-heading"
        aria-busy={pending}
        className="min-w-0 px-5 py-8 sm:px-10 lg:px-14 lg:py-10"
      >
        <div className="mx-auto max-w-[820px]">
          <div className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-x-6">
            <h2
              ref={resultsRef}
              id="results-heading"
              tabIndex={-1}
              className="display scroll-mt-6 text-[2rem] outline-none"
            >
              {kit ? (
                "Your kit"
              ) : pending ? (
                <span className="caret">Writing your kit</span>
              ) : (
                "Or borrow an idea"
              )}
            </h2>
            <div className="flex flex-wrap gap-x-6">
              {previous && !pending && (
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ do: "restore" });
                    setAnnouncement("Previous kit restored.");
                    resultsRef.current?.focus({ preventScroll: true });
                  }}
                  className="text-btn"
                >
                  Restore previous
                </button>
              )}
              {kit && (
                <button
                  type="button"
                  aria-disabled={pending}
                  onClick={() => void generate({ regenerate: true })}
                  className="text-btn"
                >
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
            <>
              <ul className="grid gap-x-6 gap-y-7 sm:grid-cols-2 sm:grid-rows-[auto_1fr]">
                {EXAMPLES.map((example, index) => (
                  <li key={example.topic} className={index === 0 ? "sm:row-span-2" : ""}>
                    <button
                      type="button"
                      onClick={() => fillExample(example)}
                      className="group block w-full text-left"
                    >
                      <Image
                        src={example.image}
                        alt=""
                        sizes="(width < 40rem) 100vw, 400px"
                        className="w-full max-sm:aspect-[8/5] max-sm:object-cover max-sm:object-[50%_12%]"
                      />
                      <span className="mt-2.5 block leading-snug decoration-1 underline-offset-4 group-hover:underline">
                        <b>{example.type === "song" ? "Song." : "Film."}</b> {example.topic}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-7 text-sm text-muted">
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

function Loading() {
  return (
    <>
      <p className="text-lg">This can take up to 30 seconds.</p>
      <div className="mt-6" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((line) => (
          <div key={line} className="flex h-16 items-center border-b border-ink">
            <span className="tick" />
          </div>
        ))}
      </div>
    </>
  );
}
