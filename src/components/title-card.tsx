import Image from "next/image";
import { ViewTransition, type CSSProperties } from "react";
import type { Brief } from "@/lib/kit";
import type { Picture } from "@/lib/samples";
import { FILM, play } from "@/lib/sound";

/** Letter widths of each display face, as a share of its size: on average, and in a word full of wide letters. */
const LETTER = { song: 0.52, film: 0.43 };
const WIDE_LETTER = { song: 0.66, film: 0.57 };

/** The largest size, in % of the poster's width, at which a title of any length still fits. */
function fitTitle(text: string, type: Brief["type"]) {
  const letter = LETTER[type];
  const longest = Math.max(...text.split(/\s+/).map((word) => word.length), 1);
  return Math.min(
    type === "film" ? 23 : 19,
    Math.sqrt(3000 / (text.length * letter)),
    88 / (longest * WIDE_LETTER[type]),
  );
}

/** Colours and drawing number `n` for this kind of release. There are five of each. */
function posterLook(type: Brief["type"], n: number) {
  const film = type === "film";
  return { colours: (n + (film ? 3 : 0)) % 5, drawing: DRAWINGS[(n + (film ? 2 : 0)) % 5] };
}

/** Plays a run of strings, or a camera's shutter, if sound is on. A drawing's lines shake with it. */
export function strum(root: Element, type: Brief["type"]) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (type === "film") play("film", FILM.shutter, 0.4);
  else for (let i = 0; i < 5; i++) setTimeout(play, i * 45, "song", i, 0.4);
  if (still) return;
  root.querySelectorAll(".art-line").forEach((line, i) => {
    const delay = i * 45;
    line.animate(
      { translate: [0, 2.6, -2.1, 1.6, -1.1, 0.7, -0.3, 0].map((y) => `0 ${y}px`) },
      { duration: 620 + i * 60, delay, easing: "ease-in-out" },
    );
  });
}

/** The chosen title as a poster, over a sample's artwork or a drawing made from the five lines. */
export function TitleCard({
  type,
  title,
  art,
  sample,
}: {
  type: Brief["type"];
  title: string;
  /** Which of the five posters to use. */
  art: number;
  /** For a sample, its artwork and the name of the strip on the start screen that this poster grows out of. */
  sample?: { name: string; picture: Picture };
}) {
  // "Signal | Sci-Fi Short Film": the name goes big, the rest underneath.
  const [name, ...rest] = title.split(" | ");
  const text = name.trim() || "Untitled";
  const { colours, drawing } = posterLook(type, art);

  return (
    <ViewTransition name={sample?.name ?? "poster"} share="morph" default="none">
      <div
        data-poster={sample ? "picture" : colours}
        style={sample && ({ "--poster": sample.picture.ground } as CSSProperties)}
        onPointerEnter={(event) => strum(event.currentTarget, type)}
        className="poster"
      >
        {sample ? (
          <Image
            src={sample.picture.image}
            alt=""
            fill
            preload
            sizes="(width < 64rem) 100vw, 56vw"
            className="poster-picture"
            // Each title moves the camera a little closer.
            style={{ objectPosition: sample.picture.poster, scale: 1 + art * 0.07 }}
          />
        ) : (
          <Art drawing={drawing} className="h-0 w-full grow basis-0" />
        )}
        <div key={art} className="poster-text words [view-transition-name:card-words]">
          <p
            className="display wrap-anywhere text-balance"
            style={{ fontSize: `calc(${fitTitle(text, type)}cqw * var(--fit, 1))` }}
          >
            {text.split(/\s+/).map((word, index) => (
              <span key={index}>
                <span className="card-word" style={{ "--i": index } as CSSProperties}>
                  {word}
                </span>{" "}
              </span>
            ))}
          </p>
          {rest.length > 0 && (
            <p className="card-rest mt-[2cqw] text-[max(3cqw,14px)] leading-tight font-semibold">
              {rest.join(" | ")}
            </p>
          )}
        </div>
      </div>
    </ViewTransition>
  );
}

type Drawing = { width: (i: number) => number; path: (i: number) => string };

/** A path of straight strokes, written as four curves so that any drawing can turn into any other. */
function strokes(...points: [number, number][]) {
  const [first, ...others] = points;
  let from = first;
  return others.reduce(
    (path, to) => {
      const at = (share: number) => from.map((value, axis) => value + (to[axis] - value) * share).join(" ");
      const curve = `${path} C${at(1 / 3)} ${at(2 / 3)} ${to.join(" ")}`;
      from = to;
      return curve;
    },
    `M${first.join(" ")}`,
  );
}

const ROUND = 0.5523; // how far a curve's handles reach to draw a quarter circle

/** Five posters, each drawn with the same five lines, on a 150 by 100 sheet. */
const DRAWINGS: Drawing[] = [
  {
    // Waves
    width: (i) => 2 + i * 1.7,
    path: (i) => {
      const y = 38 + i * 13;
      const h = 27;
      return `M-10 ${y} C5 ${y - h} 20 ${y - h} 35 ${y} C50 ${y + h} 65 ${y + h} 80 ${y} C95 ${y - h} 110 ${y - h} 125 ${y} C140 ${y + h} 155 ${y + h} 170 ${y}`;
    },
  },
  {
    // A record, or ripples
    width: (i) => 7.5 - i * 0.9,
    path: (i) => {
      const [x, y, r] = [86, 52, 7 + i * 15];
      const k = r * ROUND;
      return `M${x} ${y - r} C${x + k} ${y - r} ${x + r} ${y - k} ${x + r} ${y} C${x + r} ${y + k} ${x + k} ${y + r} ${x} ${y + r} C${x - k} ${y + r} ${x - r} ${y + k} ${x - r} ${y} C${x - r} ${y - k} ${x - k} ${y - r} ${x + 0.8} ${y - r}`; // a slight overlap hides the join
    },
  },
  {
    // Light from a lens
    width: () => 8,
    path: (i) => {
      const angle = 0.5 + i * 0.32;
      const along = (length: number): [number, number] => [
        122 - Math.round(Math.cos(angle) * length),
        Math.round(Math.sin(angle) * length) - 12,
      ];
      return strokes(along(0), along(45), along(90), along(135), along(180));
    },
  },
  {
    // Doorways inside doorways
    width: () => 6.5,
    path: (i) => {
      const r = 9 + i * 13;
      const [x, y, k] = [75, 78, r * ROUND];
      return `M${x - r} 110 C${x - r} 100 ${x - r} 90 ${x - r} ${y} C${x - r} ${y - k} ${x - k} ${y - r} ${x} ${y - r} C${x + k} ${y - r} ${x + r} ${y - k} ${x + r} ${y} C${x + r} 90 ${x + r} 100 ${x + r} 110`;
    },
  },
  {
    // Peaks
    width: (i) => 7 - i,
    path: (i) => {
      const y = 112 - i * 17;
      return strokes([-10, y], [32, y - 24], [62, y - 6], [104, y - 48], [165, y + 6]);
    },
  },
];

function Art({ drawing, className }: { drawing: Drawing; className: string }) {
  return (
    <svg
      viewBox="0 0 150 100"
      preserveAspectRatio="xMidYMin slice"
      className={`overflow-hidden fill-none stroke-(--poster-art) ${className}`}
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const d = drawing.path(i);
        return (
          <path
            key={i}
            pathLength={1}
            className="art-line"
            d={d}
            // The CSS property is what animates. The attribute is for browsers without it.
            style={{ d: `path("${d}")`, strokeWidth: drawing.width(i), "--i": i } as CSSProperties}
          />
        );
      })}
    </svg>
  );
}
