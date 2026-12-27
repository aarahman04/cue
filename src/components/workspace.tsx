"use client";

import Image from "next/image";
import {
  addTransitionType,
  startTransition,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  ViewTransition,
  type CSSProperties,
  type SubmitEvent,
} from "react";
import { briefSchema, kitSchema, LIMITS, type Brief, type KitRequest } from "@/lib/kit";
import { SAMPLES } from "@/lib/samples";
import { initialSession, loadSession, reduce, saveSession } from "@/lib/session";
import { Icon, TypeIcon } from "./icons";
import { KitPanel } from "./kit-panel";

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
  const [run, setRun] = useState(0); // tells one kit from the next, so each gets its own entrance
  const [landing, setLanding] = useState<{ on: "results" | "kit" | "topic" } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const request = useRef<AbortController | null>(null);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);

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
    const stacked = window.matchMedia("(width < 64rem)").matches;
    if (landing.on === "topic") {
      topicRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (stacked || landing.on === "results") {
      // Stacked layout: the results are below the form, so take the user there.
      resultsRef.current?.focus({ preventScroll: true });
      if (stacked) resultsRef.current?.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [landing]);

  /** Changes screen with an animation, then puts focus and scroll where they belong. */
  function go(
    direction: "forward" | "back",
    change: () => void,
    on?: NonNullable<typeof landing>["on"],
  ) {
    startTransition(() => {
      addTransitionType(direction);
      change();
      if (on) setLanding({ on });
    });
  }

  const extras = [brief.mood, brief.audience, brief.tone].filter((value) => value?.trim()).length;

  function showKit(action: Parameters<typeof dispatch>[0]) {
    dispatch(action);
    setRun((count) => count + 1);
  }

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
    go("forward", () => dispatch({ do: "request" }));
    setAnnouncement("Generating your kit.");
    try {
      const avoid = regenerate ? kit?.titles : undefined;
      const next = await requestKit({ ...valid.data, avoid }, controller.signal);
      if (controller.signal.aborted) return;
      go("forward", () => showKit({ do: "succeed", kit: next }), regenerate ? undefined : "kit");
      setAnnouncement("Your kit is ready.");
    } catch (cause) {
      if (controller.signal.aborted) return;
      setAnnouncement("");
      go("back", () => dispatch({ do: "fail", error: { message: (cause as Error).message } }));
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
    go("back", () => dispatch({ do: "reset" }), "topic");
    setAnnouncement("Cleared.");
  }

  function openSample(index: number) {
    const { type, topic, kit } = SAMPLES[index];
    const brief = { type, topic };
    go("forward", () => showKit({ do: "sample", brief, kit, sample: index }), "results");
    setAnnouncement("Sample kit opened.");
  }

  function closeSample() {
    go("back", () => dispatch({ do: "reset" }), "results");
    setAnnouncement("Showing all samples.");
  }

  function restore() {
    go("back", () => showKit({ do: "restore" }), "results");
    setAnnouncement("Previous kit restored.");
  }

  const opened = sample === null ? undefined : SAMPLES[sample];
  const screen = kit ? `kit-${run}` : pending ? "loading" : "samples";
  const heading = kit
    ? (opened?.name ?? "Your kit")
    : pending
      ? "Writing your kit"
      : "Or open a sample";
  const film = brief.type === "film";

  return (
    <div
      data-type={brief.type}
      className="lg:grid lg:grid-cols-[38fr_62fr]"
    >
      <div className="[view-transition-name:panel] bg-stock px-4 pt-2 pb-5 sm:pt-3 sm:pb-8 transition-colors duration-500 sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:[scrollbar-color:var(--color-ink)_transparent] lg:[scrollbar-width:thin]">
        <header className="flex min-h-11 items-center justify-between">
          <p className="display text-[1.65rem] sm:text-[2rem]">Cue</p>
          {(kit || brief.topic || extras > 0 || pending) && (
            <button type="button" onClick={startOver} className="btn wipe swap -mr-3">
              Start over
            </button>
          )}
        </header>

        <h1 className="display mt-2 text-[2.5rem] sm:mt-6 sm:text-[clamp(3.1rem,4.9vw,4.7rem)] lg:mt-10">
          Got a{" "}
          <span key={brief.type} className="word">
            {film ? "film" : "song"}
          </span>
          ?<br />
          Let’s name it.
        </h1>
        <p className="mt-3 max-w-[40ch] leading-snug text-ink/85 sm:mt-4 sm:text-lg">
          Tell Cue what it’s about. You get YouTube titles, a description and hashtags back.
        </p>

        <form onSubmit={submit} noValidate className="mt-4 max-w-xl sm:mt-6">
          <fieldset>
            <legend className="sr-only">What are you releasing?</legend>
            <div className="relative isolate grid grid-cols-2 rounded-full bg-white/50 p-1 sm:p-1.5 has-focus-visible:outline-3">
              <span
                aria-hidden="true"
                className={`absolute inset-y-1 left-1 -z-1 w-[calc(50%-4px)] sm:inset-y-1.5 sm:left-1.5 sm:w-[calc(50%-6px)] rounded-full bg-ink transition-transform duration-400 ${film ? "translate-x-full" : ""}`}
              />
              {(["song", "film"] as const).map((type) => (
                <label
                  key={type}
                  className="flex min-h-11 items-center justify-center gap-2 font-semibold sm:min-h-12 sm:gap-2.5 sm:text-lg press has-checked:text-white"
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

          <div className="mt-3 sm:mt-4">
            <div className="field page px-4 pt-0 pb-2.5 sm:px-5 sm:pt-1 sm:pb-3">
              <div className="flex min-h-10 items-center justify-between gap-3 sm:min-h-12">
                <label htmlFor="topic" className="font-bold">
                  The idea or working title
                </label>
                <span
                  className={`text-sm ${brief.topic.length > LIMITS.topic ? "font-bold text-(--page-bad)" : "text-(--page-soft)"}`}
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
                    ? "An astronaut, alone for a year, hears a voice on the radio."
                    : "A slow one about leaving home. Just piano and voice."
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
                className="writing"
              />
            </div>
            {error?.field === "topic" && (
              <Problem id="topic-error">{error.message}</Problem>
            )}
          </div>

          <details className="group mt-1 sm:mt-2">
            <summary className="btn wipe -ml-3 marker:content-none">
              <Icon name="down" className="size-4 group-open:rotate-180" />
              Mood, audience and tone {extras ? `(${extras} set)` : "(optional)"}
            </summary>
            <div className="grid gap-3 pt-1 pb-3 min-[360px]:grid-cols-2 sm:pb-4">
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
              <div className="min-[360px]:col-span-2">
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
            className="btn btn-solid wipe mt-1 min-h-12 w-full text-[17px] sm:mt-2 sm:min-h-14 sm:text-lg [--wipe:var(--color-white)]"
          >
            <span key={String(pending)} className="swap flex items-center gap-2">
              {pending && <TypeIcon type={brief.type} busy />}
              {pending ? "Generating…" : "Generate ideas"}
            </span>
          </button>
          {error && !error.field && (
            <Problem>{error.message}</Problem>
          )}
          <p className="mt-2.5 text-[13px] leading-snug text-ink/80 sm:mt-3 sm:text-sm">
            Your brief goes to an AI model through OpenRouter. Check the copy before you publish.
          </p>
        </form>
      </div>

      <main
        aria-labelledby="results-heading"
        aria-busy={pending}
        className="min-w-0 overflow-x-clip px-4 py-5 sm:px-10 sm:py-8 lg:px-14 lg:py-10"
      >
        <div className="mx-auto max-w-[820px]">
          <div className="mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3 sm:mb-5 sm:gap-x-6">
            <h2
              ref={resultsRef}
              id="results-heading"
              tabIndex={-1}
              className="display scroll-mt-4 text-[1.75rem] sm:scroll-mt-6 sm:text-[2.4rem] outline-none"
            >
              <ViewTransition
                key={heading}
                name={opened && `sample-${sample}-name`}
                share="morph-text"
                enter="screen-in"
                exit={{ back: "screen-out-right", default: "screen-out-left" }}
                default="none"
              >
                <span className="inline-block">{heading}</span>
              </ViewTransition>
            </h2>
            <div className="-mx-3 flex flex-wrap">
              {previous && !pending && (
                <button
                  type="button"
                  onClick={restore}
                  className="btn wipe swap"
                >
                  <Icon name="undo" />
                  <span>
                    Restore<span className="max-sm:sr-only"> previous</span>
                  </span>
                </button>
              )}
              {kit && (
                <button
                  type="button"
                  aria-disabled={pending}
                  onClick={() => void generate({ regenerate: true })}
                  className="btn wipe"
                >
                  {pending ? <TypeIcon type={brief.type} busy className="size-5" /> : <Icon name="refresh" />}
                  {pending ? "Regenerating…" : "Regenerate"}
                </button>
              )}
            </div>
          </div>

          <p role="status" className="sr-only">
            {announcement}
          </p>

          <ViewTransition
            key={screen}
            enter="screen-in"
            exit={{ back: "screen-out-right", default: "screen-out-left" }}
            default="none"
          >
            <div className={kit && pending ? "opacity-50 transition-opacity" : "transition-opacity"}>
              {kit ? (
                <>
                  {sample !== null && (
                    <div className="arrive mb-3 flex items-center justify-between gap-x-3 rounded-2xl bg-stock py-2 pr-1 pl-4 max-sm:text-sm sm:mb-5 sm:rounded-[22px] sm:pr-2 sm:pl-5">
                      <p className="min-w-0 flex-1 py-1 leading-snug text-balance">
                        <strong className="font-bold">Sample kit.</strong> Written in advance, not by
                        live AI.
                        <span className="max-sm:sr-only">
                          {" "}
                          For fresh results, choose Generate ideas.
                        </span>
                      </p>
                      <button type="button" onClick={closeSample} className="btn wipe">
                        See all samples
                      </button>
                    </div>
                  )}
                  <KitPanel
                    type={brief.type}
                    kit={kit}
                    selected={selected}
                    picture={opened && { image: opened.image, name: `sample-${sample}-picture` }}
                    onSelect={(index) => dispatch({ do: "select", index })}
                    onEdit={(edited) => dispatch({ do: "edit", kit: edited })}
                  />
                </>
              ) : pending ? (
                <Loading />
              ) : (
                <Samples onOpen={openSample} />
              )}
            </div>
          </ViewTransition>
        </div>
      </main>
    </div>
  );
}

function Samples({ onOpen }: { onOpen: (index: number) => void }) {
  return (
    <>
      <ul className="grid gap-2.5 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-7">
        {SAMPLES.map(({ type, name, topic, image }, index) => (
          <li
            key={name}
            className={`arrive from-left ${index === 0 ? "sm:row-span-2" : ""}`}
            style={{ "--i": index } as CSSProperties}
          >
            <button
              type="button"
              onClick={() => onOpen(index)}
              className="example press flex h-full w-full rounded-2xl text-left max-sm:items-center max-sm:bg-white max-sm:p-2 sm:flex-col sm:rounded-[22px]"
            >
              <ViewTransition name={`sample-${index}-picture`} share="morph" default="none">
                <span
                  className={`relative overflow-hidden max-sm:size-20 max-sm:shrink-0 max-sm:rounded-xl sm:w-full sm:flex-1 sm:rounded-[22px] ${index === 0 ? "" : "sm:aspect-[8/5]"}`}
                >
                  <Image
                    src={image}
                    alt=""
                    fill
                    sizes="(width < 40rem) 160px, 400px"
                    className="object-cover max-sm:object-[50%_15%]"
                  />
                </span>
              </ViewTransition>
              <span
                data-type={type}
                className="flex w-full min-w-0 gap-3 max-sm:pr-1 max-sm:pl-3 sm:px-1 sm:pt-3.5"
              >
                <span className="min-w-0 flex-1">
                  <ViewTransition name={`sample-${index}-name`} share="morph-text" default="none">
                    <span className="display inline-block text-[1.3rem] sm:text-2xl">{name}</span>
                  </ViewTransition>
                  <span className="mt-0.5 block text-sm leading-snug text-muted sm:mt-1 sm:text-base">
                    {topic}
                  </span>
                </span>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stock sm:size-9">
                  <TypeIcon type={type} className="size-4.5 sm:size-5" />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted sm:mt-5">
        Samples were written in advance, so they work without an API key.
      </p>
    </>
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
      className="unfold mt-3 flex gap-2 rounded-xl bg-white px-3 py-2.5 font-medium text-bad"
    >
      <Icon name="warning" className="mt-0.5 size-5" />
      {children}
    </p>
  );
}

function Loading() {
  return (
    <div className="box arrive p-5">
      <p className="text-lg">Five titles, a description and hashtags. Up to 30 seconds.</p>
      <div className="mt-5 space-y-4" aria-hidden="true">
        {[82, 64, 90, 56, 72].map((width) => (
          <div
            key={width}
            className="h-5 animate-pulse rounded-full bg-stock"
            style={{ width: `${width}%`, animationDelay: `${width * 9}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
