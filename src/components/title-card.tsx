import Image, { type StaticImageData } from "next/image";
import { ViewTransition, type CSSProperties } from "react";
import type { Brief } from "@/lib/kit";

/** Average letter width of each display face, as a share of its size. */
const LETTER = { song: 0.5, film: 0.37 };

/** The largest size, in % of the card's width, at which a title of any length still fits. */
function fitTitle(text: string, type: Brief["type"]) {
  const letter = LETTER[type];
  const longest = Math.max(...text.split(/\s+/).map((word) => word.length), 1);
  return Math.min(type === "film" ? 19 : 14, Math.sqrt(2150 / (text.length * letter)), 86 / (longest * letter));
}

/** The chosen title, set like a film's opening title or a record sleeve. */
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
    <div className="@container relative aspect-video overflow-hidden text-white">
      {picture ? (
        <ViewTransition name={picture.name} share="morph" default="none">
          <div className="absolute inset-0 bg-ink">
            <Image
              src={picture.image}
              alt=""
              fill
              preload
              sizes="(width < 64rem) 100vw, 60vw"
              className="object-cover object-[50%_30%]"
            />
          </div>
        </ViewTransition>
      ) : (
        <Art type={type} art={art} />
      )}
      <div className="card-text words [view-transition-name:card-words] absolute inset-0 flex flex-col justify-end p-[5cqw]" key={art}>
        <p
          className="display wrap-anywhere text-balance"
          style={{ fontSize: `${fitTitle(text, type)}cqw` }}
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
          <p className="card-rest mt-[1.5cqw] text-[max(3cqw,13px)] font-semibold">{rest.join(" | ")}</p>
        )}
      </div>
    </div>
  );
}

function Art({ type, art }: { type: Brief["type"]; art: number }) {
  return (
    <svg
      viewBox="0 0 160 90"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full bg-ink fill-none stroke-stock"
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const wave = (i === art ? 13 : 3) * (i % 2 ? -1 : 1);
        const y = 8 + i * 6;
        const d = `M-5 ${y} C35 ${y - wave} 35 ${y - wave} 80 ${y} S125 ${y + wave} 165 ${y}`;
        return type === "song" ? (
          <path
            key={i}
            className="art-line"
            strokeWidth={0.5 + i * 0.3}
            d={d}
            style={{ d: `path("${d}")` } as CSSProperties} // the CSS property is what animates
          />
        ) : (
          <path
            key={i}
            className="art-line stroke-none"
            fill="var(--stock)"
            fillOpacity={i === art ? 1 : 0.22}
            d={`M154 8 L${-10 + i * 34} 100 L${16 + i * 34} 100 Z`}
          />
        );
      })}
    </svg>
  );
}
