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

  return (
    <div data-type={brief.type} className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Stage screen={screen} type={brief.type} />

      <header className="gutter flex min-h-14 w-full items-center justify-between gap-2 sm:min-h-20">
        <p className="wordmark text-[1.9rem] sm:text-[2.4rem]">Cue</p>
        <div className="-mr-3 flex">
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
            <div className="gutter flex w-full flex-1 flex-col pb-10">
              <h1 ref={headingRef} tabIndex={-1} className="display headline outline-none">
                Writing
                <br />
                your kit
              </h1>
              <p className="mt-4 text-lg font-medium sm:mt-6 sm:text-2xl">
                Five titles, a description and hashtags. Up to 30 seconds.
              </p>
            </div>
          )}

          {screen === "kit" && kit && (
            <>
              <div className="gutter flex w-full flex-wrap items-center justify-between gap-x-6 pb-3 sm:pb-5">
                <div className="min-w-0 flex-1 basis-60">
                  <h1 ref={headingRef} tabIndex={-1} className="truncate text-lg font-bold outline-none sm:text-xl">
                    {opened ? `Sample: ${opened.name}` : `Your kit: ${brief.topic}`}
                  </h1>
                  {opened && <p className="leading-snug max-sm:text-sm">Written in advance, not by live AI.</p>}
                </div>
                <div className="-mx-3 flex">
                  <button type="button" onClick={editIdea} className="btn wipe">
                    <Icon name="edit" />
                    Edit idea
                  </button>
                  <button type="button" onClick={() => void generate({ regenerate: true })} className="btn wipe">
                    <Icon name="refresh" />
                    Regenerate
                  </button>
                </div>
                {error && (
                  <div className="basis-full">
                    <Problem>{error.message}</Problem>
                  </div>
                )}
              </div>
              <KitPanel
                type={brief.type}
                kit={kit}
                selected={selected}
                picture={opened && { image: opened.image, name: `sample-${sample}` }}
                onSelect={(index) => dispatch({ do: "select", index })}
                onEdit={(edited) => dispatch({ do: "edit", kit: edited })}
              />
            </>
          )}

          {screen === "start" && (
            <div className="gutter w-full pb-6 sm:pb-10">
              <h1 ref={headingRef} tabIndex={-1} className="display headline outline-none">
                Got a{" "}
                <span key={brief.type} className="word">
                  {film ? "film" : "song"}
                </span>
                ?<br />
                Let’s name it.
              </h1>

              <div className="mt-4 grid gap-x-10 gap-y-7 sm:mt-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:gap-x-14">
                <form onSubmit={submit} noValidate className="min-w-0">
                  <p className="mb-3 leading-snug font-medium sm:mb-4 sm:text-xl">
                    Say what it’s about. Get five YouTube titles, a description and hashtags.
                  </p>
                  <div className="page">
                    <fieldset>
                      <legend className="sr-only">What are you releasing?</legend>
                      <div className="relative grid grid-cols-2 border-b-2 border-(--page-line) has-focus-visible:outline-3">
                        <span
                          aria-hidden="true"
                          className={`absolute -bottom-0.5 left-0 h-1 w-1/2 bg-(--page-ink) transition-[translate,background-color] duration-400 ${film ? "translate-x-full" : ""}`}
                        />
                        {(["song", "film"] as const).map((type) => (
                          <label
                            key={type}
                            className="press flex min-h-12 items-center justify-center gap-2.5 font-bold text-(--page-soft) has-checked:text-(--page-ink) sm:min-h-15 sm:text-lg"
                          >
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
                      </div>
                    </fieldset>

                    <div className="px-4 pt-2 sm:px-6 sm:pt-4">
                      <label htmlFor="topic" className="sr-only">
                        The idea or working title
                      </label>
                      <textarea
                        ref={topicRef}
                        id="topic"
                        rows={4}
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
                        className={`text-right text-sm ${brief.topic.length > LIMITS.topic ? "font-bold text-(--page-bad)" : "text-(--page-soft)"} ${brief.topic.length > LIMITS.topic * 0.8 ? "" : "sr-only"}`}
                      >
                        {brief.topic.length} of {LIMITS.topic} characters
                      </p>
                      {error?.field === "topic" && <Problem id="topic-error">{error.message}</Problem>}
                    </div>

                    <details className="group px-4 sm:px-6">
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
                              onChange={(event) => dispatch({ do: "brief", change: { tone: event.target.value } })}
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

                    <button type="submit" className="btn go wipe min-h-14 w-full text-lg sm:min-h-17 sm:text-xl">
                      Generate ideas
                    </button>
                  </div>
                  {error && !error.field && <Problem>{error.message}</Problem>}
                  <p className="mt-3 text-sm leading-snug">
                    Your idea goes to an AI model through OpenRouter. Check the copy before you publish.
                  </p>
                </form>

                <section aria-labelledby="samples-heading" className="flex min-w-0 flex-col">
                  <h2 id="samples-heading" className="mb-3 leading-snug font-medium sm:mb-4 sm:text-xl">
                    Or open a sample, no API key needed.
                  </h2>
                  <ul className="flex flex-1 flex-col gap-1.5 sm:gap-2">
                    {SAMPLES.map(({ type, name, image }, index) => (
                      <li key={name} data-type={type} className="strip relative isolate flex overflow-hidden">
                        <ViewTransition name={`sample-${index}`} share="morph" default="none">
                          <div className="absolute inset-0 -z-1 bg-ink">
                            <Image
                              src={image}
                              alt=""
                              fill
                              sizes="(width < 64rem) 100vw, 45vw"
                              className="object-cover object-[50%_14%]"
                            />
                          </div>
                        </ViewTransition>
                        <button
                          type="button"
                          onClick={() => openSample(index)}
                          style={{ viewTransitionName: `strip-${index}` }}
                          className="strip-text words flex w-full items-end justify-between gap-3 px-4 py-3 text-left text-white sm:px-5 sm:py-4"
                        >
                          <span className="display text-[1.7rem] sm:text-4xl">{name}</span>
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
    <p
      id={id}
      role="alert"
      className="unfold mt-3 flex gap-2 bg-white px-3 py-2.5 font-medium text-bad"
    >
      <Icon name="warning" className="mt-0.5 size-5" />
      {children}
    </p>
  );
}
