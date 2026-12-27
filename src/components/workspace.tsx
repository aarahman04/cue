"use client";

import Image from "next/image";
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  ViewTransition,
  type CSSProperties,
  type SubmitEvent,
} from "react";
import { flushSync } from "react-dom";
import { briefSchema, detailSchema, LIMITS, titlesSchema, type Brief, type KitRequest } from "@/lib/kit";
import { SAMPLES } from "@/lib/samples";
import { initialSession, loadSession, reduce, saveSession } from "@/lib/session";
import { FILM, play, runProjector, setSound } from "@/lib/sound";
import { Icon, TypeIcon } from "./icons";
import { KitPanel } from "./kit-panel";
import { Stage } from "./stage";

const TONES = ["Cinematic", "Heartfelt", "Intriguing", "Playful", "Raw", "Understated"];
const CONTROLS = "button, label, summary, textarea, input, select";
const CLIENT_TIMEOUT_MS = 125_000;

const BROKEN = "Something went wrong on the server. Try again.";

/** Sends a request to Cue's own server. Throws an error whose message is ready to show. */
async function post(request: KitRequest, signal: AbortSignal) {
  let response: Response;
  try {
    response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(CLIENT_TIMEOUT_MS)]),
    });
  } catch {
    throw new Error("Couldn't reach Cue. Check your connection and try again.");
  }
  if (response.ok) return response;
  const body: { error?: { message?: string } } | null = await response.json().catch(() => null);
  throw new Error(body?.error?.message ?? BROKEN);
}

export function Workspace() {
  const [session, dispatch] = useReducer(reduce, initialSession);
  const { brief, kit, selected, sample, previous, pending, error } = session;
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState(0); // counts finished kits, so new titles arrive with their animation
  const [attempt, setAttempt] = useState(0); // counts requests for descriptions that didn't all arrive
  const [landing, setLanding] = useState<{ on: "heading" | "topic" } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [loud, setLoud] = useState(false);
  const [demo, setDemo] = useState<string | null>(null); // a sample's idea while it types itself in
  const demoTimer = useRef<ReturnType<typeof setInterval>>(undefined);
  const [problem, setProblem] = useState<string | null>(null); // why the next description couldn't be written
  const request = useRef<AbortController | null>(null);
  const fruitless = useRef(0); // answers in a row without a single usable description
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Storage can only be read in the browser, after the server markup has hydrated.
    const saved = loadSession();
    if (saved) dispatch({ do: "load", saved });

    setReady(true);
    void fetch("/api/generate").catch(() => {}); // loads a local model early, so the first titles come sooner
    return () => {
      request.current?.abort();
      clearInterval(demoTimer.current);
    };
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

  // Typing done by a sample moves the strings, as typing by hand does.
  useEffect(() => {
    if (demo) topicRef.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [demo]);

  // While a screen is animating in, clicks fall through it to the backdrop. Finish the animation and pass the click on.
  useEffect(() => {
    const early = ({ target, clientX, clientY }: MouseEvent) => {
      const { activeViewTransition } = document as {
        activeViewTransition?: globalThis.ViewTransition | null;
      };
      if (!activeViewTransition || (target as Element).closest(CONTROLS)) return;
      activeViewTransition.skipTransition();
      void activeViewTransition.finished.finally(() => {
        const wanted = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>(CONTROLS);
        wanted?.focus();
        wanted?.click();
      });
    };
    document.addEventListener("click", early);
    return () => document.removeEventListener("click", early);
  }, []);

  function stopDemo() {
    clearInterval(demoTimer.current);
    setDemo(null);
  }

  /** Changes screen with an animation, then puts focus and scroll where they belong. */
  function go(change: () => void, on: "heading" | "topic" = "heading") {
    startTransition(() => {
      stopDemo();
      change();
      setLanding({ on });
    });
  }

  const film = brief.type === "film";
  const samples = SAMPLES.map((sample, index) => ({ ...sample, index })).filter(
    ({ type }) => type === brief.type,
  );
  const extras = [brief.mood, brief.audience, brief.tone].filter((value) => value?.trim()).length;
  const opened = sample === null ? undefined : SAMPLES[sample];
  const screen = kit ? "kit" : pending ? "loading" : "start"; // the old kit stays up while a new one is written

  const place = samples.findIndex(({ index }) => index === sample); // of the open sample on the start screen

  // Titles come first, because they are quick. Then every description is written in the background, starting with the
  // chosen title. Switching titles never interrupts that.
  const written = kit?.details.filter(Boolean).length ?? 0;
  const describing = Boolean(kit) && written < LIMITS.titles && sample === null && !pending && !problem;
  const describe = useEffectEvent(async (signal: AbortSignal) => {
    const valid = briefSchema.safeParse(brief);
    if (!kit || !valid.success) return;
    const missing = [selected, ...kit.titles.keys()].filter(
      (index, place, all) => !kit.details[index] && all.indexOf(index) === place,
    );
    const titles = missing.map((index) => kit.titles[index].trim());
    if (titles.includes("")) return setProblem("Give every title some words first.");
    let arrived = 0;
    let trouble = BROKEN;
    let answered = false;
    try {
      const response = await post({ ...valid.data, titles }, signal);
      answered = true;
      const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
      let waiting = "";
      let place = 0;
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        const lines = (waiting + part.value).split("\n");
        waiting = lines.pop()!;
        for (const line of lines) {
          const detail = detailSchema.safeParse(JSON.parse(line)).data;
          const index = missing[place++];
          if (signal.aborted || !detail || index === undefined) continue;
          arrived++;
          dispatch({ do: "detail", index, detail });
        }
      }
    } catch (cause) {
      if (cause instanceof Error && !arrived) trouble = cause.message;
    }
    if (signal.aborted || arrived === titles.length) return;
    // Ask again for the ones that broke the rules or never came. Give up when that brings nothing twice.
    fruitless.current = arrived ? 0 : fruitless.current + 1;
    if (answered && fruitless.current < 2) return setAttempt((count) => count + 1);
    fruitless.current = 0;
    setProblem(trouble);
  });
  useEffect(() => {
    if (!describing) return;
    const controller = new AbortController();
    void describe(controller.signal);
    return () => controller.abort();
  }, [describing, round, attempt]);

  // The projector runs while its light is on.
  useEffect(() => {
    runProjector(loud && film && screen !== "kit");
  }, [loud, film, screen]);

  // The browser's own back and forward buttons work too: leaving the start screen adds one step.
  useEffect(() => {
    if (!ready) return;
    const away = Boolean(history.state?.cue);
    if (screen !== "start" && !away) history.pushState({ cue: true }, "");
    if (screen === "start" && away) history.back();
  }, [ready, screen]);
  useEffect(() => {
    const travel = (event: PopStateEvent) => {
      if (event.state?.cue && screen === "start" && previous) restore();
      if (!event.state?.cue && screen !== "start") home();
    };
    window.addEventListener("popstate", travel);
    return () => window.removeEventListener("popstate", travel);
  });

  async function generate({ regenerate = false } = {}) {
    if (request.current) return;
    stopDemo();
    setProblem(null);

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
    if (kit) dispatch({ do: "request" });
    else go(() => dispatch({ do: "request" }));
    setAnnouncement("Writing your titles.");
    try {
      const avoid = regenerate ? kit?.titles : undefined;
      const response = await post({ ...valid.data, avoid }, controller.signal);
      const answer = titlesSchema.safeParse(await response.json().catch(() => null));
      if (!answer.success) throw new Error(BROKEN);
      const { titles } = answer.data;
      if (controller.signal.aborted) return;
      go(() => {
        dispatch({ do: "succeed", titles });
        setRound((count) => count + 1);
      });
      setAnnouncement("Your titles are ready. The descriptions are being written.");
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

  /** Back to the start screen from anywhere, with the person's own idea still written there. */
  function home() {
    request.current?.abort();
    request.current = null;
    if (screen === "start") window.scrollTo({ top: 0, behavior: "smooth" });
    else {
      go(() => dispatch({ do: "home" }));
      setAnnouncement("Start screen.");
    }
  }

  /** The new look sweeps across the old one, all of it at once. */
  function switchType(type: Brief["type"]) {
    const change = () => {
      stopDemo();
      dispatch({ do: "brief", change: { type } });
    };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || still) return change();
    const { dataset } = document.documentElement;
    const id = `${type} ${Date.now()}`; // a second switch may start before the first has finished
    dataset.sweep = id;
    const sweep = document.startViewTransition(() => flushSync(change));
    sweep.ready.catch(() => {}); // skipped by a newer one
    void sweep.finished.finally(() => {
      if (dataset.sweep === id) delete dataset.sweep;
    });
  }

  function clear() {
    stopDemo();
    dispatch({ do: "reset" });
    topicRef.current?.focus();
    setAnnouncement("Cleared.");
  }

  function editIdea() {
    go(() => dispatch({ do: "revise" }), "topic");
    setAnnouncement("Edit your idea.");
  }

  /** Writes the sample's idea on the page first, so it plays out just like typing your own. */
  function openSample(index: number) {
    const { type, topic, kit } = SAMPLES[index];
    const open = () => {
      go(() => dispatch({ do: "sample", brief: { type, topic }, kit, sample: index }));
      setAnnouncement("Sample kit opened.");
    };
    stopDemo();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return open();
    window.scrollTo({ top: 0, behavior: "smooth" });
    const words = topic.split(" ");
    let count = 0;
    demoTimer.current = setInterval(() => {
      count++;
      if (count <= words.length) setDemo(words.slice(0, count).join(" "));
      else if (count > words.length + 6) {
        clearInterval(demoTimer.current);
        open();
      }
    }, 75);
  }

  function restore() {
    go(() => dispatch({ do: "restore" }));
    setAnnouncement("Previous kit restored.");
  }

  function toggleSound() {
    setSound(!loud);
    setLoud(!loud);
    if (loud) return;
    // Something to hear straight away, so it's clear what was switched on.
    if (film) setTimeout(play, 60, "film", FILM.clapper, 0.8);
    else [4, 3, 2, 1, 0].forEach((string, i) => setTimeout(play, 60 + i * 70, "song", string, 0.6));
  }

  return (
    <div
      data-type={brief.type}
      data-screen={screen}
      className="relative isolate flex min-h-dvh flex-col overflow-x-clip"
    >
      <Stage screen={screen} type={brief.type} />

      <header className="masthead">
        <button
          type="button"
          onClick={home}
          aria-label="Cue, back to the start"
          className="wordmark flex min-h-11 items-center text-[1.6rem] sm:text-[2.6rem]"
        >
          Cue
        </button>
        <div className="-mr-3 flex">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={loud}
            aria-label="Sound"
            title={
              loud ? "Turn sound off" : film ? "Turn the camera's sound on" : "Turn the strings' sound on"
            }
            className="btn tint"
          >
            <Icon key={String(loud)} name={loud ? "sound" : "mute"} className="pop size-5" />
            <span className="max-sm:sr-only">Sound {loud ? "on" : "off"}</span>
          </button>
          {screen === "start" && (brief.topic || extras > 0) && (
            <button type="button" onClick={clear} className="btn tint swap">
              Clear
            </button>
          )}
          {screen === "start" && previous && (
            <button type="button" onClick={restore} className="btn tint swap">
              Last kit
              <Icon name="back" className="size-4 -scale-x-100" />
            </button>
          )}
          {pending && (
            <button type="button" onClick={cancel} className="btn tint swap">
              Cancel
            </button>
          )}
          {screen === "kit" && !pending && (
            <button type="button" onClick={home} className="btn tint swap">
              <Icon name="back" className="size-4" />
              Back
            </button>
          )}
        </div>
      </header>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <ViewTransition key={screen} enter="screen-in" exit="screen-out" default="none">
        <main aria-busy={pending} className="flex flex-1 flex-col">
          {screen === "loading" && (
            <div className="gutter flex w-full flex-1 flex-col pt-12.5 pb-10 sm:pt-20">
              <h1 ref={headingRef} tabIndex={-1} className="display headline outline-none">
                Writing <br className="lg:hidden" />
                your titles
              </h1>
              <p className="mt-3 leading-snug sm:mt-8 sm:text-2xl">
                Then a description and hashtags for each one.
              </p>
              <p className="idea">{brief.topic}</p>
            </div>
          )}

          {screen === "kit" && kit && (
            <KitPanel
              key={round}
              type={brief.type}
              kit={kit}
              selected={selected}
              sample={opened && { name: `sample-${place}`, picture: opened.picture }}
              problem={
                problem && (
                  <>
                    <Problem>{problem}</Problem>
                    <button type="button" onClick={() => setProblem(null)} className="btn tint -ml-3">
                      <Icon name="refresh" />
                      Try again
                    </button>
                  </>
                )
              }
              written={written}
              onSelect={(index) => dispatch({ do: "select", index })}
              onEdit={(edited) => dispatch({ do: "edit", kit: edited })}
            >
              <h1 ref={headingRef} tabIndex={-1} className="truncate font-bold outline-none sm:text-xl">
                {opened ? "Sample" : "Your kit"}: {brief.topic}
              </h1>
              <p className="leading-snug max-sm:text-sm">
                {opened
                  ? "Written in advance, not by live AI."
                  : "Written by AI. Check it before you publish."}
              </p>
              <div className="-mx-3 flex">
                <button
                  type="button"
                  onClick={editIdea}
                  disabled={pending}
                  className="btn tint disabled:opacity-50"
                >
                  <Icon name="edit" />
                  Edit idea
                </button>
                <button
                  type="button"
                  onClick={() => void generate({ regenerate: true })}
                  aria-disabled={pending}
                  className="btn tint"
                >
                  <Icon name="refresh" className={pending ? "size-5 animate-spin" : "size-5"} />
                  {pending ? "Writing new ideas" : "Regenerate"}
                </button>
              </div>
              {error && <Problem>{error.message}</Problem>}
            </KitPanel>
          )}

          {screen === "start" && (
            <div className="split">
              <form onSubmit={submit} noValidate data-panel className="panel pt-12.5 sm:pt-20">
                <h1 ref={headingRef} tabIndex={-1} className="display headline outline-none">
                  Got a {film ? "film" : "song"}?<br />
                  Let’s name it.
                </h1>
                <p className="mt-2 leading-snug max-sm:text-[15px] sm:mt-5 sm:text-xl">
                  Describe it, and Cue writes your YouTube titles, descriptions and hashtags.
                </p>

                <fieldset className="kinds mt-3 sm:mt-5">
                  <legend className="sr-only">What are you releasing?</legend>
                  {(["song", "film"] as const).map((type) => (
                    <label key={type} className="kind press" data-on={brief.type === type}>
                      <input
                        type="radio"
                        name="type"
                        value={type}
                        checked={brief.type === type}
                        onChange={() => switchType(type)}
                        className="sr-only"
                      />
                      <TypeIcon type={type} className="size-4.5 sm:size-6" />
                      {type === "song" ? "Song" : "Short film"}
                    </label>
                  ))}
                </fieldset>

                <label htmlFor="topic" className="mt-2.5 block w-fit font-semibold sm:mt-4 sm:text-lg">
                  What’s your {brief.type} about?
                </label>
                <textarea
                  ref={topicRef}
                  id="topic"
                  rows={5}
                  value={demo ?? brief.topic}
                  readOnly={demo !== null}
                  onFocus={stopDemo}
                  placeholder={
                    film
                      ? "An astronaut, alone for a year, hears a voice on the radio."
                      : "A slow one about leaving home. Just piano and voice."
                  }
                  aria-required="true"
                  enterKeyHint="send"
                  aria-invalid={error?.field === "topic"}
                  aria-describedby={error?.field === "topic" ? "topic-error" : "topic-count"}
                  onChange={(event) => dispatch({ do: "brief", change: { topic: event.target.value } })}
                  onKeyDown={(event) => {
                    // Enter sends, as in a chat. Shift and Enter starts a new line.
                    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    void generate();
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

                <button type="submit" className="go">
                  Generate ideas
                  <Icon name="send" className="size-5 sm:size-6" />
                </button>

                <div className="mt-1.5 sm:-mt-13">
                  <details
                    className="group scroll-mb-4"
                    onToggle={({ currentTarget: details }) => {
                      // Keeps the fields in view while they unfold, so it is one movement and not two.
                      const follow = () => {
                        if (!details.open) return;
                        details.scrollIntoView({ block: "nearest", behavior: "instant" });
                        if (details.getAnimations({ subtree: true }).length) requestAnimationFrame(follow);
                      };
                      follow();
                    }}
                  >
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
                  <p className="mb-3 text-[13px] leading-snug sm:text-sm">
                    Your idea goes to an open AI model.
                  </p>
                </div>

                {error && !error.field && <Problem>{error.message}</Problem>}
              </form>

              <section aria-labelledby="samples-heading" className="flex min-w-0 flex-col bg-white">
                <h2
                  id="samples-heading"
                  className="flex min-h-11.5 items-center px-4 font-bold sm:min-h-20 sm:px-8 sm:text-xl"
                >
                  Or see a finished {brief.type} example
                </h2>
                <ul className="flex flex-1 flex-col">
                  {samples.map(({ name, topic, picture, index }, i) => (
                    // Keyed and named by place, so a switch of kind updates the strips instead of rebuilding them.
                    <li
                      key={i}
                      style={{ "--poster": picture.ground } as CSSProperties}
                      className="strip relative isolate flex overflow-hidden"
                    >
                      <ViewTransition name={`sample-${i}`} share="morph" default="none">
                        <div className="absolute inset-0 -z-1 bg-(--poster)">
                          <Image
                            src={picture.image}
                            alt=""
                            fill
                            preload
                            sizes="(width < 64rem) 70vw, 32vw"
                            className="strip-picture"
                            style={{ objectPosition: picture.strip }}
                          />
                        </div>
                      </ViewTransition>
                      <button
                        type="button"
                        onClick={() => openSample(index)}
                        style={{ viewTransitionName: `strip-${index}` }}
                        className="strip-text words flex w-full items-center px-4 py-3 text-left sm:px-8"
                      >
                        <span className="w-1/2 pr-3">
                          <span className="display block text-2xl text-balance sm:text-[2.6rem]">{name}</span>
                          <span className="mt-2 block leading-snug text-balance max-sm:hidden">{topic}</span>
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
