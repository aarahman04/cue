import Image, { type StaticImageData } from "next/image";
import { ViewTransition, type CSSProperties } from "react";
import type { Brief } from "@/lib/kit";

/** Letter widths of each display face, as a share of its size: on average, and in a word full of wide letters. */
const LETTER = { song: 0.52, film: 0.38 };
const WIDE_LETTER = { song: 0.66, film: 0.46 };

/** The largest size, in % of the poster's width, at which a title of any length still fits. */
function fitTitle(text: string, type: Brief["type"]) {
  const letter = LETTER[type];
  const longest = Math.max(...text.split(/\s+/).map((word) => word.length), 1);
  return Math.min(
    type === "film" ? 27 : 19,
    Math.sqrt(3000 / (text.length * letter)),
    88 / (longest * WIDE_LETTER[type]),
  );
}

/** The chosen title as a poster, over a sample's picture or a drawing made from the five lines. */
export function TitleCard({
  type,
  title,
  art,
  picture,
}: {
  type: Brief["type"];
  title: string;
  /** Which of the five drawings to use when there is no picture. */
  art: number;
  /** A sample's picture, which moves here from the start screen. */
  picture?: { image: StaticImageData; name: string };
}) {
  // "Signal | Sci-Fi Short Film": the name goes big, the rest underneath.
  const [name, ...rest] = title.split(" | ");
  const text = name.trim() || "Untitled";

  return (
    <div data-poster={picture ? "picture" : (art + (type === "film" ? 3 : 0)) % 5} className="poster">
      {picture ? (
        <ViewTransition name={picture.name} share="morph" default="none">
          <div className="absolute inset-0 overflow-hidden bg-ink">
            <Image
              src={picture.image}
              alt=""
              fill
              preload
              sizes="(width < 64rem) 100vw, 56vw"
              className="drift object-cover object-[50%_25%]"
            />
          </div>
        </ViewTransition>
      ) : (
        <Art drawing={DRAWINGS[(art + (type === "film" ? 2 : 0)) % 5]} />
      )}
      <div key={art} className="poster-text words [view-transition-name:card-words]">
        <p className="display wrap-anywhere text-balance" style={{ fontSize: `${fitTitle(text, type)}cqw` }}>
          {text.split(/\s+/).map((word, index) => (
            <span key={index}>
              <span className="card-word" style={{ "--i": index } as CSSProperties}>
                {word}
              </span>{" "}
            </span>
          ))}
        </p>
        {rest.length > 0 && (
          <p className="card-rest mt-[2cqw] text-[max(3cqw,15px)] leading-tight font-semibold">
            {rest.join(" | ")}
          </p>
        )}
      </div>
    </div>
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

function Art({ drawing }: { drawing: Drawing }) {
  return (
    <svg
      viewBox="0 0 150 100"
      preserveAspectRatio="xMidYMin slice"
      className="h-0 w-full grow basis-0 overflow-hidden fill-none stroke-(--poster-art)"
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
