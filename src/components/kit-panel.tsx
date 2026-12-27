import type { StaticImageData } from "next/image";
import { type CSSProperties } from "react";
import { formatKit, LIMITS, type Brief, type Kit } from "@/lib/kit";
import { CopyButton } from "./copy-button";
import { Tick } from "./icons";
import { TitleCard } from "./title-card";

type Props = {
  type: Brief["type"];
  kit: Kit;
  selected: number;
  picture?: { image: StaticImageData; name: string };
  onSelect: (index: number) => void;
  onEdit: (kit: Kit) => void;
};

export function KitPanel({ type, kit, selected, picture, onSelect, onEdit }: Props) {
  const title = kit.titles[selected];
  const editTitle = (index: number, value: string) =>
    onEdit({
      ...kit,
      titles: kit.titles.map((title, i) => (i === index ? value.replace(/\n/g, " ") : title)),
    });

  return (
    <>
      <div className="gutter grid gap-x-10 gap-y-4 pb-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:pb-12 xl:gap-x-14">
        <section aria-label="YouTube preview" className="min-w-0 max-sm:-mx-4">
          <TitleCard type={type} title={title} art={selected} picture={picture} />
          <div className="mt-3 max-sm:hidden">
            <p key={selected} className="swap line-clamp-1 text-lg font-bold wrap-anywhere">
              {title || "Untitled"}
            </p>
            <p className="line-clamp-1 text-[15px] wrap-anywhere">{kit.description}</p>
            <p className="line-clamp-1 text-[15px] font-semibold wrap-anywhere">
              {kit.hashtags.slice(0, 3).join(" ")}
            </p>
          </div>
        </section>

        <section aria-labelledby="titles-heading" className="flex min-w-0 flex-col">
          <h2 id="titles-heading" className="text-lg font-bold sm:text-xl">
            Pick a title
          </h2>
          <ol className="mt-1">
            {kit.titles.map((title, index) => {
              const long = title.length > LIMITS.titleTarget;
              const chosen = selected === index;
              return (
                <li
                  key={index}
                  data-line
                  data-on={chosen}
                  style={{ "--i": index } as CSSProperties}
                  className="land pick wipe relative isolate flex items-start overflow-hidden [--wipe:var(--color-ink)]"
                >
                  <label className="flex h-13 w-11 shrink-0 items-center justify-center sm:h-15">
                    <input
                      type="radio"
                      name="title"
                      checked={chosen}
                      onChange={() => onSelect(index)}
                      className="sr-only"
                    />
                    <span className="sr-only">Use title {index + 1}</span>
                    <Tick />
                  </label>
                  <div className="min-w-0 flex-1">
                    <div
                      className="grow py-1 text-[17px] leading-snug font-semibold sm:py-1.5 sm:text-xl sm:leading-snug"
                      data-value={title}
                    >
                      <textarea
                        rows={1}
                        value={title}
                        maxLength={LIMITS.title}
                        aria-label={`Title ${index + 1}`}
                        aria-describedby={`count-${index}`}
                        onFocus={() => onSelect(index)}
                        onChange={(event) => editTitle(index, event.target.value)}
                      />
                    </div>
                    <p id={`count-${index}`} className={long ? "-mt-2.5 pb-2.5 text-sm" : "sr-only"}>
                      {title.length} characters{long && ", so YouTube may cut it off"}
                    </p>
                  </div>
                  <span className="mt-1 sm:mt-2">
                    <CopyButton text={title} what={`title ${index + 1}`} />
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 max-lg:hidden">
            <CopyKit kit={kit} selected={selected} />
          </div>
        </section>
      </div>

      <div className="bg-white">
        <div className="gutter grid gap-x-10 gap-y-6 pt-4 pb-6 sm:pt-8 sm:pb-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:gap-x-14">
          <section aria-labelledby="description-heading">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <h2 id="description-heading" className="text-lg font-bold sm:text-xl">
                Description
              </h2>
              <CopyButton text={kit.description} what="description" label="Copy" className="-mr-3.5" />
            </div>
            <div
              className="grow max-w-[65ch] leading-relaxed sm:text-lg sm:leading-relaxed"
              data-value={kit.description}
            >
              <textarea
                value={kit.description}
                maxLength={LIMITS.description}
                aria-labelledby="description-heading"
                onChange={(event) => onEdit({ ...kit, description: event.target.value })}
              />
            </div>
            <p className="mt-1 text-sm text-muted">
              Titles and description are editable. Click the text and type.
            </p>
          </section>

          <section aria-labelledby="hashtags-heading">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <h2 id="hashtags-heading" className="text-lg font-bold sm:text-xl">
                Hashtags
              </h2>
              <CopyButton text={kit.hashtags.join(" ")} what="hashtags" label="Copy" className="-mr-3.5" />
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-2.5 sm:text-lg">
              {kit.hashtags.map((tag) => (
                <li key={tag} className="wrap-anywhere">
                  {tag}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="sticky bottom-0 bg-white px-4 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-10 lg:hidden">
          <CopyKit kit={kit} selected={selected} />
        </div>
      </div>
    </>
  );
}

function CopyKit({ kit, selected }: Pick<Props, "kit" | "selected">) {
  return (
    <CopyButton
      text={formatKit(kit, selected)}
      what="full kit"
      label="Copy full kit"
      className="btn-solid min-h-13 w-full text-lg [--wipe:var(--color-white)]"
    />
  );
}
