"use client";

import { useLayoutEffect, useRef } from "react";
import type { Brief } from "@/lib/kit";

type Line = { x1: number; y1: number; x2: number; y2: number; width: number };
type Screen = "start" | "loading" | "kit";

const LINES = [0, 1, 2, 3, 4];

/** Where the five lines rest: strings for a song, a projector beam for a film, rules under a kit's titles. */
function restingLines(canvas: HTMLCanvasElement, screen: Screen, film: boolean): Line[] {
  const box = canvas.getBoundingClientRect();
  const w = box.width;
  const h = Math.min(window.innerHeight, box.height);
  const phone = w < 640;

  if (screen === "kit") {
    // Offsets, not on-screen positions, because the rows may still be moving into place.
    const rows = [...document.querySelectorAll<HTMLElement>("[data-line]")];
    return LINES.map((i) => {
      const { offsetLeft: x = 0, offsetTop: y = 0, offsetWidth = w, offsetHeight = 0 } = rows[i] ?? {};
      return { x1: x, y1: y + offsetHeight, x2: x + offsetWidth, y2: y + offsetHeight, width: 2 };
    });
  }
  if (film) {
    const lens = screen === "loading" ? h * 0.5 : h * 0.1;
    const top = screen === "loading" ? h * 0.08 : h * 0.02;
    const spread = screen === "loading" ? h * 0.84 : h * (phone ? 0.42 : 0.8);
    return LINES.map((i) => ({
      x1: -20,
      y1: top + (spread * i) / 4,
      x2: w * (phone ? 1.02 : 0.96),
      y2: lens,
      width: 2,
    }));
  }
  const gap = screen === "loading" ? h * 0.09 : phone ? 21 : 40;
  const first = screen === "loading" ? h * 0.53 : phone ? 70 : 106;
  const rise = screen === "loading" ? 0 : w * 0.05;
  return LINES.map((i) => ({
    x1: -20,
    y1: first + gap * i + rise / 2,
    x2: w + 20,
    y2: first + gap * i - rise / 2,
    width: (phone ? 1.5 : 2) + i * (phone ? 0.8 : 1.6), // thin to thick, like strings
  }));
}

/** The coloured backdrop and its five lines. Typing, choosing or moving across a line plucks it. */
export function Stage({ screen, type }: { screen: Screen; type: Brief["type"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lines = useRef<Line[] | null>(null); // survives a change of screen, so the lines travel
  const beam = useRef(0);

  // A layout effect, so the lines set off together with the change of screen.
  useLayoutEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const film = type === "film";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shake = LINES.map((i) => ({ size: 0, phase: i, waves: 1 + (i % 3) }));
    let targets = restingLines(canvas, screen, film);
    let frame = 0;
    let last = 0;
    let pointer: { x: number; y: number } | null = null;
    let next = 0;

    function draw(now: number) {
      frame = 0;
      if (!canvas || !context) return;
      const seconds = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
      last = now;
      const glide = still ? 1 : 1 - Math.exp(-seconds * 8);
      const playing = screen === "loading" && !still;
      let moving = playing;

      const current = (lines.current ??= targets.map((line) => ({ ...line })));
      const light = film && screen !== "kit" ? 1 : 0;
      beam.current += (light - beam.current) * glide;
      if (Math.abs(light - beam.current) > 0.004) moving = true;

      current.forEach((line, i) => {
        const sway = playing && film ? Math.sin(now / 520 + i * 0.7) * 26 : 0;
        for (const key of ["x1", "y1", "x2", "y2", "width"] as const) {
          const gap = targets[i][key] + (key === "y1" ? sway : 0) - line[key];
          line[key] += gap * glide;
          if (Math.abs(gap) > 0.1) moving = true;
        }
        const string = shake[i];
        const rest = playing && !film ? 14 + i * 5 : 0;
        string.size = rest + (string.size - rest) * Math.exp(-seconds * 3);
        string.phase += seconds * (playing ? 7 + i * 1.7 : 34 + i * 5);
        if (string.size > 0.15) moving = true;
        else string.size = 0;
      });

      const scale = Math.min(window.devicePixelRatio, 2);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = "#fff";
      context.fillStyle = "#fff";
      context.lineCap = "round";

      if (beam.current > 0.01) {
        // Alternate gaps are lit, so the beam reads as light coming through.
        for (const i of [0, 1, 2, 3]) {
          const [a, b] = [current[i], current[i + 1]];
          context.globalAlpha = beam.current * (i % 2 ? 0.2 : 0.42);
          context.beginPath();
          context.moveTo(a.x1, a.y1);
          context.lineTo(a.x2, a.y2);
          context.lineTo(b.x2, b.y2);
          context.lineTo(b.x1, b.y1);
          context.fill();
        }
        context.globalAlpha = 1;
      }

      current.forEach((line, i) => {
        const { size, phase, waves } = shake[i];
        const steps = size ? 48 : 1;
        context.lineWidth = line.width;
        context.beginPath();
        for (let step = 0; step <= steps; step++) {
          const along = step / steps;
          const bend = size * Math.sin(Math.PI * waves * along) * Math.cos(phase);
          context.lineTo(
            line.x1 + (line.x2 - line.x1) * along,
            line.y1 + (line.y2 - line.y1) * along + bend,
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

    function pluck(i: number, size: number) {
      if (still) return;
      shake[i].size = Math.min(screen === "kit" ? 5 : 20, shake[i].size + size);
      wake();
    }
    function onInput() {
      pluck(next++ % LINES.length, 10);
    }
    function onPointer(event: PointerEvent) {
      if (!canvas || !lines.current) return;
      const box = canvas.getBoundingClientRect();
      const now = { x: event.clientX - box.left, y: event.clientY - box.top };
      const before = pointer;
      pointer = now;
      if (!before) return;
      lines.current.forEach((line, i) => {
        if (now.x < line.x1 || now.x > line.x2) return;
        const height = (x: number) =>
          line.y1 + ((line.y2 - line.y1) * (x - line.x1)) / (line.x2 - line.x1);
        if (now.y > height(now.x) !== before.y > height(before.x)) {
          pluck(i, 5 + Math.min(12, Math.abs(now.y - before.y)));
        }
      });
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
    document.addEventListener("input", onInput);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("input", onInput);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [screen, type]);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-1 overflow-hidden bg-stock transition-colors duration-500">
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </div>
  );
}
