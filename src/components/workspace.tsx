"use client";

import Image from "next/image";
import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  ViewTransition,
  type SubmitEvent,
} from "react";
import { briefSchema, kitSchema, LIMITS, type Brief, type KitRequest } from "@/lib/kit";
import { SAMPLES } from "@/lib/samples";
import { initialSession, loadSession, reduce, saveSession } from "@/lib/session";
import { playString, setSound } from "@/lib/sound";
import { Icon, TypeIcon } from "./icons";
import { KitPanel } from "./kit-panel";
import { Stage } from "./stage";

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
  const { brief, kit, selected, sample, previous, pending, error } = session;
  const [ready, setReady] = useState(false);
  const [landing, setLanding] = useState<{ on: "heading" | "topic" } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [loud, setLoud] = useState(false);
  const request = useRef<AbortController | null>(null);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Storage can only be read in the browser, after the server markup has hydrated.
    const saved = loadSession();
    if (saved) dispatch({ do: "load", saved });

    setReady(true);
    return () => request.current?.abort();
  }, []);

  useEffect(() => {
    if (ready) saveSession(session);
  }, [ready, session]);

  // Runs before the browser captures the new screen, so it animates from where the user will be.
  useLayoutEffect(() => {
    if (!landing) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    (landing.on === "topic" ? topicRef : headingRef).current?.focus({ preventScroll: true });
  }, [landing]);

  /** Changes screen with an animation, then puts focus and scroll where they belong. */
  function go(change: () => void, on: "heading" | "topic" = "heading") {
    startTransition(() => {
      change();
      setLanding({ on });
    });
  }

  const film = brief.type === "film";
  const extras = [brief.mood, brief.audience, brief.tone].filter((value) => value?.trim()).length;
  const opened = sample === null ? undefined : SAMPLES[sample];
  const screen = pending ? "loading" : kit ? "kit" : "start";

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
    go(() => dispatch({ do: "request" }));
    setAnnouncement("Generating your kit.");
    try {
      const avoid = regenerate ? kit?.titles : undefined;
      const next = await requestKit({ ...valid.data, avoid }, controller.signal);
      if (controller.signal.aborted) return;
      go(() => dispatch({ do: "succeed", kit: next }));
      setAnnouncement("Your kit is ready.");
    } catch (cause) {
      if (controller.signal.aborted) return;
      setAnnouncement("");
      go(() => dispatch({ do: "fail", error: { message: (cause as Error).message } }));
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    void generate();
  }

  function cancel() {
    request.current?.abort();
    request.current = null;
    go(() => dispatch({ do: "cancel" }));
    setAnnouncement("Cancelled.");
  }

  function startOver() {
    go(() => dispatch({ do: "reset" }), sample === null ? "topic" : "heading");
    setAnnouncement("Cleared.");
  }

  function editIdea() {
    go(() => dispatch({ do: "revise" }), "topic");
    setAnnouncement("Edit your idea.");
  }

  function openSample(index: number) {
    const { type, topic, kit } = SAMPLES[index];
    go(() => dispatch({ do: "sample", brief: { type, topic }, kit, sample: index }));
    setAnnouncement("Sample kit opened.");
  }

  function restore() {
    go(() => dispatch({ do: "restore" }));
    setAnnouncement("Previous kit restored.");
  }

  function toggleSound() {
    setSound(!loud);
    setLoud(!loud);
    // A strum, so it's clear what was switched on.
    if (!loud) [4, 3, 2, 1, 0].forEach((string, i) => setTimeout(playString, 60 + i * 70, string, 0.6, film));
  }

  return (
    <div
      data-type={brief.type}
      data-screen={screen}
      className="relative isolate flex min-h-dvh flex-col overflow-x-clip"
    >
      <Stage screen={screen} type={brief.type} />

      <header className="masthead">
        <p className="wordmark text-[1.9rem] sm:text-[2.6rem]">Cue</p>
        <div className="-mr-3 flex">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={loud}
            aria-label="Sound"
            title={loud ? "Turn sound off" : "Turn sound on and play the strings"}
            className="btn wipe"
          >
            <Icon key={String(loud)} name={loud ? "sound" : "mute"} className="pop size-5" />
            <span className="max-sm:sr-only">Sound {loud ? "on" : "off"}</span>
          </button>
          {previous && !pending && (
            <button type="button" onClick={restore} className="btn wipe swap">
              <Icon name="undo" />
              <span>
                <span className="max-sm:sr-only">Restore </span>
                <span className="inline-block first-letter:uppercase sm:contents">last kit</span>
              </span>
            </button>
          )}
          {pending ? (
            <button type="button" onClick={cancel} className="btn wipe swap">
              Cancel
            </button>
          ) : (
            (kit || brief.topic || extras > 0) && (
              <button type="button" onClick={startOver} className="btn wipe swap">
                {opened ? "All samples" : "Start over"}
              </button>
            )
          )}
        </div>
      </header>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <ViewTransition key={screen} enter="screen-in" exit="screen-out" default="none">
        <main aria-busy={pending} className="flex flex-1 flex-col">
          {screen === "loading" && (
            <div className="gutter flex w-full flex-1 flex-col pt-14 pb-10 sm:pt-20">
              <h1 ref={headingRef} tabIndex={-1} className="display headline outline-none">
                Writing <br className="lg:hidden" />
                your kit
              </h1>
              <p className="mt-4 text-lg leading-snug font-medium sm:mt-8 sm:text-2xl">
                Five titles, a description and hashtags. Up to 30 seconds.
              </p>
              <p className="idea">{brief.topic}</p>
            </div>
          )}

          {screen === "kit" && kit && (
            <KitPanel
              type={brief.type}
              kit={kit}
              selected={selected}
              picture={opened && { image: opened.image, name: `sample-${sample}` }}
              onSelect={(index) => dispatch({ do: "select", index })}
              onEdit={(edited) => dispatch({ do: "edit", kit: edited })}
            >
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="truncate text-lg font-bold outline-none sm:text-xl"
              >
                {opened ? `Sample: ${opened.name}` : `Your kit: ${brief.topic}`}
              </h1>
              {opened && <p className="leading-snug max-sm:text-sm">Written in advance, not by live AI.</p>}
              <div className="-mx-3 flex">
                <button type="button" onClick={editIdea} className="btn wipe">
                  <Icon name="edit" />
                  Edit idea
                </button>
                <button
                  type="button"
                  onClick={() => void generate({ regenerate: true })}
                  className="btn wipe"
                >
                  <Icon name="refresh" />
                  Regenerate
                </button>
              </div>
              {error && <Problem>{error.message}</Problem>}
            </KitPanel>
          )}

          {screen === "start" && (
            <div className="split">
              <form onSubmit={submit} noValidate data-panel className="panel pt-14 sm:pt-20">
                <h1 ref={headingRef} tabIndex={-1} className="display headline outline-none">
                  Got a{" "}
                  <span key={brief.type} className="word">
                    {film ? "film" : "song"}
                  </span>
                  ?<br />
                  Let’s name it.
                </h1>
                <p className="mt-3 leading-snug font-medium sm:mt-5 sm:text-xl">
                  Say what it’s about. Get five YouTube titles, a description and hashtags.
                </p>

                <fieldset className="mt-3 flex gap-1 sm:mt-5">
                  <legend className="sr-only">What are you releasing?</legend>
                  {(["song", "film"] as const).map((type) => (
                    <label key={type} className="kind press" data-on={brief.type === type}>
                      <input
                        type="radio"
                        name="type"
                        value={type}
                        checked={brief.type === type}
                        onChange={() => dispatch({ do: "brief", change: { type } })}
                        className="sr-only"
                      />
                      <TypeIcon type={type} className="size-5 sm:size-6" />
                      {type === "song" ? "Song" : "Short film"}
                    </label>
                  ))}
                </fieldset>

                <label htmlFor="topic" className="sr-only">
                  The idea or working title
                </label>
                <textarea
                  ref={topicRef}
                  id="topic"
                  rows={5}
                  value={brief.topic}
                  placeholder={
                    film
                      ? "An astronaut, alone for a year, hears a voice on the radio."
                      : "A slow one about leaving home. Just piano and voice."
                  }
                  aria-required="true"
                  aria-invalid={error?.field === "topic"}
                  aria-describedby={error?.field === "topic" ? "topic-error" : "topic-count"}
                  onChange={(event) => dispatch({ do: "brief", change: { topic: event.target.value } })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void generate();
                  }}
                  className="writing"
                />
                <p
                  id="topic-count"
                  className={`text-right text-sm ${brief.topic.length > LIMITS.topic ? "font-bold text-bad" : "text-(--soft)"} ${brief.topic.length > LIMITS.topic * 0.8 ? "" : "sr-only"}`}
                >
                  {brief.topic.length} of {LIMITS.topic} characters
                </p>
                {error?.field === "topic" && <Problem id="topic-error">{error.message}</Problem>}

                <details className="group mt-2">
                  <summary className="flex min-h-11 w-fit items-center gap-2 font-semibold marker:content-none sm:min-h-13">
                    <Icon name="down" className="size-4 group-open:rotate-180" />
                    Mood, tone, audience {extras ? `(${extras} set)` : "(optional)"}
                  </summary>
                  <div className="grid gap-x-6 gap-y-3 pt-1 pb-5 sm:grid-cols-3">
                    <Detail
                      id="mood"
                      label="Mood"
                      placeholder="Wistful, tense"
                      value={brief.mood}
                      onChange={(mood) => dispatch({ do: "brief", change: { mood } })}
                    />
                    <div>
                      <label htmlFor="tone" className="block text-sm font-semibold">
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
                          className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2"
                        />
                      </div>
                    </div>
                    <Detail
                      id="audience"
                      label="Audience"
                      placeholder="Science fiction fans"
                      value={brief.audience}
                      onChange={(audience) => dispatch({ do: "brief", change: { audience } })}
                    />
                  </div>
                </details>

                {error && !error.field && <Problem>{error.message}</Problem>}
                <p className="mt-1 mb-4 text-sm leading-snug">
                  Your idea goes to an AI model through OpenRouter. Check the copy before you publish.
                </p>
                <button type="submit" className="go btn wipe">
                  Generate ideas
                </button>
              </form>

              <section aria-labelledby="samples-heading" className="flex min-w-0 flex-col bg-white">
                <h2
                  id="samples-heading"
                  className="flex min-h-14 items-center px-4 text-lg font-bold sm:min-h-20 sm:px-8 sm:text-xl"
                >
                  Or open a sample, no API key needed
                </h2>
                <ul className="flex flex-1 flex-col">
                  {SAMPLES.map(({ type, name, image }, index) => (
                    <li key={name} data-type={type} className="strip relative isolate flex overflow-hidden">
                      <ViewTransition name={`sample-${index}`} share="morph" default="none">
                        <div className="absolute inset-0 -z-1 bg-ink">
                          <Image
                            src={image}
                            alt=""
                            fill
                            sizes="(width < 64rem) 100vw, 56vw"
                            className="object-cover object-[50%_31%] lg:object-[50%_34%]"
                          />
                        </div>
                      </ViewTransition>
                      <button
                        type="button"
                        onClick={() => openSample(index)}
                        style={{ viewTransitionName: `strip-${index}` }}
                        className="strip-text words flex w-full items-end justify-between gap-3 px-4 py-3 text-left text-white sm:px-8 sm:py-5"
                      >
                        <span className="display text-[2rem] sm:text-5xl">{name}</span>
                        <span className="flex items-center gap-2 pb-0.5 text-sm font-semibold sm:text-base">
                          <TypeIcon type={type} className="size-5" />
                          {type === "song" ? "Song" : "Film"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </main>
      </ViewTransition>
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
      <label htmlFor={props.id} className="block text-sm font-semibold">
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
    <p id={id} role="alert" className="unfold mt-3 flex gap-2 bg-white px-3 py-2.5 font-medium text-bad">
      <Icon name="warning" className="mt-0.5 size-5" />
      {children}
    </p>
  );
}
