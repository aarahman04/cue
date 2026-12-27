"use client";

import { useLayoutEffect, useRef } from "react";
import type { Brief } from "@/lib/kit";
import { play } from "@/lib/sound";

type Line = { x1: number; y1: number; x2: number; y2: number; width: number };
type Screen = "start" | "loading" | "kit";
type Point = { x: number; y: number };

const LINES = [0, 1, 2, 3, 4];
const HARMONICS = [1, 2, 3, 4, 5];

/** Where the five lines rest: ruled lines to write a song on, rays from a camera for a film, rules under a kit's titles. */
function restingLines(canvas: HTMLCanvasElement, screen: Screen, film: boolean): Line[] {
  const w = canvas.clientWidth;
  const h = Math.min(window.innerHeight, canvas.clientHeight);
  const weight = (i: number) => (w < 640 ? 1.5 + i * 0.5 : 2 + i); // thin to thick, like strings

  // Offsets, not on-screen positions, because things may still be moving into place.
  if (screen === "kit") {
    const rows = [...document.querySelectorAll<HTMLElement>("[data-line]")];
    return LINES.map((i) => {
      const { offsetLeft: x = 0, offsetTop: y = 0, offsetWidth = w, offsetHeight = 0 } = rows[i] ?? {};
      const bottom = y + offsetHeight;
      return { x1: x, y1: bottom, x2: x + offsetWidth, y2: bottom, width: film ? 2 : weight(i) };
    });
  }

  const writing = document.getElementById("topic");
  if (screen === "loading" || !writing) {
    return film
      ? LINES.map((i) => ({ x1: -20, y1: h * (0.1 + i * 0.22), x2: w + 10, y2: h * 0.42, width: 2 }))
      : LINES.map((i) => ({
          x1: -20,
          y1: h * (0.64 + i * 0.075),
          x2: w + 20,
          y2: h * (0.64 + i * 0.075),
          width: weight(i) * 1.6,
        }));
  }

  const { offsetTop: top, offsetHeight: height } = writing;
  const edge = document.querySelector<HTMLElement>("[data-panel]")?.offsetWidth ?? w;
  if (film) {
    // The right-hand ends follow the camera's lens. The left-hand ends fan out along the top of the screen.
    const { offsetLeft: left, offsetWidth: width } = writing;
    return LINES.map((i) => ({ x1: left + (width * i) / 4, y1: top + 2, x2: edge, y2: 100, width: 1.5 }));
  }
  const rule = height / LINES.length;
  return LINES.map((i) => {
    const y = top + rule * (i + 1) - rule * 0.12;
    return { x1: -20, y1: y, x2: edge, y2: y, width: weight(i) }; // not on behind the examples, where they'd ring unseen
  });
}

/** Dust drifting in the light: how far along the beam, how far across it, and its own pace. */
const DUST = Array.from({ length: 44 }, (_, i) => ({
  along: (i * 0.618) % 1,
  across: (i * 0.414) % 1,
  pace: 0.012 + ((i * 7) % 5) * 0.004,
}));

const heightAt = (line: Line, x: number) =>
  line.y1 + ((line.y2 - line.y1) * (x - line.x1)) / (line.x2 - line.x1);

/** How many lines of a textarea are filled. */
function filledLines(area: HTMLTextAreaElement) {
  const { scrollTop } = area;
  area.style.height = "0";
  const lines = area.scrollHeight / parseFloat(getComputedStyle(area).lineHeight);
  area.style.height = "";
  area.scrollTop = scrollTop;
  return Math.round(lines);
}

/** The coloured backdrop and its five lines. For a song they are strings: pull one and it twangs. For a film
    they are rays of light from a camera: touch one and it flares, touch the camera and it sounds. */
export function Stage({ screen, type }: { screen: Screen; type: Brief["type"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lines = useRef<Line[] | null>(null); // survives a change of screen, so the lines travel
  const camera = useRef<HTMLDivElement>(null);
  const beam = useRef(0);
  const shown = useRef(type);

  // A layout effect, so the lines set off together with the change of screen.
  useLayoutEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const film = type === "film";
    const rays = film && screen !== "kit";
    const glow = LINES.map(() => 0);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reach = screen === "kit" ? 9 : screen === "loading" ? 60 : 34; // how far a line stretches before it slips
    const swings = LINES.map(() => ({ size: 0, at: 0.5, age: 0 }));
    let targets = restingLines(canvas, screen, film);
    // A switch of kind is swept in whole, so the lines are already in place. Then the strings ring, or the rays flare.
    const switched = shown.current !== type;
    shown.current = type;
    if (switched) {
      lines.current = null;
      beam.current = film ? 1 : 0;
    }
    const ringing = switched
      ? LINES.map((i) => setTimeout(() => (film ? flare(i) : swing(i, 9)), 260 + i * 70))
      : [];
    let frame = 0;
    let last = 0;
    let nextStrum = 0;
    let strum = 0;
    let pointer: Point | null = null;
    let held: number | null = null;
    let shots = 0;
    let aiming = false;

    function bend(i: number, along: number) {
      const line = lines.current![i];
      if (held === i && pointer) {
        const at = Math.min(0.98, Math.max(0.02, (pointer.x - line.x1) / (line.x2 - line.x1)));
        const pull = pointer.y - heightAt(line, pointer.x);
        return pull * (along < at ? along / at : (1 - along) / (1 - at));
      }
      // The shape of a real plucked string: harmonics set by where it was pulled, the high ones fading first.
      const { size, at, age } = swings[i];
      if (!size) return 0;
      const scale = (2 * size) / (Math.PI ** 2 * at * (1 - at));
      return HARMONICS.reduce(
        (sum, n) =>
          sum +
          ((scale * Math.sin(n * Math.PI * at)) / n ** 2) *
            Math.sin(n * Math.PI * along) *
            Math.cos(n * age * (26 + i * 3)) *
            Math.exp(-age * (1.6 + n * 0.9)),
        0,
      );
    }

    function draw(now: number) {
      frame = 0;
      if (!canvas || !context) return;
      const seconds = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
      last = now;
      const glide = still ? 1 : 1 - Math.exp(-seconds * 8);
      const playing = screen === "loading" && !still;
      let moving = playing || rays; // dust never settles

      if (playing && now > nextStrum) {
        const i = [0, 2, 4, 1, 3, 2][strum++ % 6];
        if (film) flare(i);
        else swing(i, 34 + ((strum * 11) % 26), 0.2 + ((strum * 0.31) % 0.6));
        nextStrum = now + 260;
      }

      const current = (lines.current ??= targets.map((line) => ({ ...line })));
      const { offsetLeft = 0, offsetTop = 0, offsetWidth = 0, offsetHeight = 0 } = camera.current ?? {};
      const lens = { x: offsetLeft + offsetWidth * 0.139, y: offsetTop + offsetHeight * 0.833 };
      if (rays) {
        for (const lines of [current, targets])
          for (const line of lines) [line.x2, line.y2] = [lens.x, lens.y];
      }
      const light = film ? 1 : 0;
      beam.current += (light - beam.current) * glide;
      if (Math.abs(light - beam.current) > 0.004) moving = true;

      current.forEach((line, i) => {
        const sway = playing && film ? Math.sin(now / 520 + i * 0.7) * 26 : 0;
        for (const key of ["x1", "y1", "x2", "y2", "width"] as const) {
          const gap = targets[i][key] + (key === "y1" ? sway : 0) - line[key];
          line[key] += gap * glide;
          if (Math.abs(gap) > 0.1) moving = true;
        }
        glow[i] *= Math.exp(-seconds * 3.2);
        const ring = swings[i];
        ring.age += seconds;
        if (ring.size * Math.exp(-ring.age * 2.5) > 0.2) moving = true;
        else ring.size = 0;
      });

      const scale = Math.min(window.devicePixelRatio, 2);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, canvas.width / scale, canvas.height / scale); // scale is below 1 when zoomed out
      context.fillStyle = context.strokeStyle = "#fff";

      if (rays) {
        const [first, last] = [current[0], current[4]];
        const reach = Math.max(...current.map(({ x1, y1 }) => Math.hypot(x1 - lens.x, y1 - lens.y)));
        const fade = context.createRadialGradient(lens.x, lens.y, 0, lens.x, lens.y, reach);
        fade.addColorStop(0, "#fff");
        fade.addColorStop(0.3, "rgb(255 255 255 / 0.72)");
        fade.addColorStop(1, "rgb(255 255 255 / 0.4)");
        context.fillStyle = context.strokeStyle = fade;
        const lamp = beam.current * (still ? 1 : 0.95 + 0.05 * Math.sin(now / 170) * Math.sin(now / 410));
        for (const i of [0, 1, 2, 3]) {
          context.globalAlpha =
            lamp * Math.min(1, (i % 2 ? 0.42 : 0.74) + 0.5 * Math.max(glow[i], glow[i + 1]));
          context.beginPath();
          context.moveTo(lens.x, lens.y);
          context.lineTo(current[i].x1, current[i].y1);
          context.lineTo(current[i + 1].x1, current[i + 1].y1);
          context.fill();
        }
        current.forEach((line, i) => {
          context.globalAlpha = lamp;
          context.lineWidth = 1.5 + glow[i] * 4;
          context.beginPath();
          context.moveTo(lens.x, lens.y);
          context.lineTo(line.x1, line.y1);
          context.stroke();
        });
        // The hot spot at the lens.
        const size = offsetWidth * 0.34;
        const halo = context.createRadialGradient(lens.x, lens.y, 0, lens.x, lens.y, size);
        halo.addColorStop(0, "#fff");
        halo.addColorStop(0.35, "rgb(255 255 255 / 0.75)");
        halo.addColorStop(1, "rgb(255 255 255 / 0)");
        context.fillStyle = halo;
        context.globalAlpha = lamp;
        context.fillRect(lens.x - size, lens.y - size, size * 2, size * 2);

        context.fillStyle = "#fff";
        for (const speck of still ? [] : DUST) {
          const along = (speck.along + (now / 1000) * speck.pace) % 1;
          const across = speck.across + 0.05 * Math.sin(now / 1900 + speck.along * 20);
          const x = first.x1 + (last.x1 - first.x1) * across;
          const y = first.y1 + (last.y1 - first.y1) * across;
          context.globalAlpha = lamp * Math.sin(Math.PI * along) * 0.95;
          context.beginPath();
          context.arc(
            lens.x + (x - lens.x) * along,
            lens.y + (y - lens.y) * along,
            0.9 + speck.pace * 60,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
        context.globalAlpha = 1;
      } else if (beam.current > 0.01) {
        // Alternate gaps are lit, so the beam reads as light coming through.
        for (const i of [0, 1, 2, 3]) {
          const [a, b] = [current[i], current[i + 1]];
          context.globalAlpha = beam.current * (i % 2 ? 0.26 : 0.5);
          context.beginPath();
          context.moveTo(a.x1, a.y1);
          context.lineTo(a.x2, a.y2);
          context.lineTo(b.x2, b.y2);
          context.lineTo(b.x1, b.y1);
          context.fill();
        }
        context.globalAlpha = 1;
      }

      if (!rays)
        current.forEach((line, i) => {
          const steps = swings[i].size || held === i ? 72 : 1;
          context.lineWidth = line.width;
          context.beginPath();
          for (let step = 0; step <= steps; step++) {
            const along = step / steps;
            context.lineTo(
              line.x1 + (line.x2 - line.x1) * along,
              line.y1 + (line.y2 - line.y1) * along + bend(i, along),
            );
          }
          context.stroke();
        });

      if (moving && !still) wake();
      else last = 0;
    }
    function wake() {
      frame ||= requestAnimationFrame(draw);
    }

    function flare(i: number) {
      if (still) return;
      glow[i] = 1;
      wake();
    }
    function swing(i: number, size: number, at = 0.3) {
      if (rays) return flare(i);
      if (still) return;
      swings[i] = { size: Math.min(reach, size), at, age: 0 };
      wake();
    }
    /** A string moved by hand is heard. Typing, waiting and choosing titles only move them. */
    function pluck(i: number, size: number, at?: number) {
      if (!film && screen !== "kit") play("song", i, Math.min(1, size / reach));
      swing(i, size, at);
    }
    /** Touching the camera sets off one of its sounds and all of its light. */
    function shoot() {
      play("film", shots++ % LINES.length, 0.7);
      LINES.forEach(flare);
    }
    function onCamera({ clientX: x, clientY: y }: PointerEvent) {
      const box = camera.current?.getBoundingClientRect();
      return Boolean(box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom);
    }
    function onPress(event: PointerEvent) {
      if (onCamera(event)) shoot();
    }
    function letGo() {
      if (held === null || !pointer || !lines.current) return;
      const line = lines.current[held];
      const at = (pointer.x - line.x1) / (line.x2 - line.x1);
      const pull = Math.abs(pointer.y - heightAt(line, pointer.x));
      const i = held;
      held = null;
      pluck(i, pull, Math.min(0.92, Math.max(0.08, at)));
    }

    function onInput({ target }: Event) {
      if (target instanceof HTMLInputElement && target.name === "title") {
        swing(Number(target.value), reach);
      } else if (target instanceof HTMLTextAreaElement && target.id === "topic") {
        swing(
          film ? strum++ % 5 : Math.min(LINES.length, filledLines(target)) - 1,
          12,
          0.15 + Math.random() * 0.7,
        );
      }
    }
    function onPointer(event: PointerEvent) {
      const aimed = onCamera(event);
      if (aimed && !aiming) shoot();
      aiming = aimed;
      if (!canvas || !lines.current || still) return;
      const box = canvas.getBoundingClientRect();
      const before = pointer;
      const now = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (held !== null) {
        const line = lines.current[held];
        const slipped = now.x < line.x1 || now.x > line.x2 || Math.abs(now.y - heightAt(line, now.x)) > reach;
        if (slipped) letGo(); // from where it was last held, before the pointer moves on
        pointer = now;
        wake();
        return;
      }
      pointer = now;
      if (!before) return;
      const crossed = lines.current.flatMap((line, i) =>
        now.x >= Math.min(line.x1, line.x2) &&
        now.x <= Math.max(line.x1, line.x2) &&
        now.y > heightAt(line, now.x) !== before.y > heightAt(line, before.x)
          ? [i]
          : [],
      );
      // A slow hand catches a string. A quick one strums straight across. Light can't be caught.
      if (!rays && crossed.length === 1 && Math.abs(now.y - before.y) < reach) {
        held = crossed[0];
        wake();
      } else {
        for (const i of crossed) pluck(i, reach * 0.8);
      }
    }
    function fit() {
      if (!canvas) return;
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      targets = restingLines(canvas, screen, film);
      cancelAnimationFrame(frame);
      draw(performance.now()); // resizing clears the canvas, so repaint before the next frame
    }

    const resize = new ResizeObserver(fit);
    resize.observe(canvas);
    const rows = document.querySelector("[data-line]")?.parentElement;
    if (rows) resize.observe(rows); // an edited title can grow without the page growing
    document.addEventListener("input", onInput);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPress);
    for (const end of ["pointerup", "pointercancel"]) window.addEventListener(end, letGo);
    document.documentElement.addEventListener("pointerleave", letGo);
    return () => {
      ringing.forEach(clearTimeout);
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("input", onInput);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPress);
      for (const end of ["pointerup", "pointercancel"]) window.removeEventListener(end, letGo);
      document.documentElement.removeEventListener("pointerleave", letGo);
    };
  }, [screen, type]);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-1 overflow-hidden bg-stock transition-colors duration-500"
    >
      <canvas ref={ref} className="absolute inset-0 size-full" />
      {type === "film" && screen !== "kit" && (
        <div ref={camera} className="camera">
          <Camera />
        </div>
      )}
    </div>
  );
}

/** An old film camera, tipped down towards the box, with its two reels turning. */
function Camera() {
  return (
    <svg viewBox="0 0 120 100" className="size-full overflow-visible fill-ink">
      <g transform="rotate(-18 70 66)">
        {[52, 89].map((x) => (
          <g key={x} className="reel">
            <circle cx={x} cy={27} r={18} />
            {[0, 120, 240].map((turn) => (
              <circle
                key={turn}
                cx={x}
                cy={17.5}
                r={5}
                transform={`rotate(${turn} ${x} 27)`}
                className="fill-stock"
              />
            ))}
          </g>
        ))}
        <path d="M38 47h66v40H38zM104 58h9v14h-9zM38 57 15 50v32l23-7z" />
        <path d="M46 56h28v5H46zM46 66h18v5H46z" className="fill-stock" />
        <circle cx={92} cy={74} r={6} className="fill-stock" />
      </g>
    </svg>
  );
}
