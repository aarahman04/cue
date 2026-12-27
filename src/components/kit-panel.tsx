import type { CSSProperties, ReactNode } from "react";
import { formatKit, LIMITS, type Brief, type Kit } from "@/lib/kit";
import type { Picture } from "@/lib/samples";
import { CopyButton } from "./copy-button";
import { Tick } from "./icons";
import { TitleCard } from "./title-card";

type Props = {
  type: Brief["type"];
  kit: Kit;
  selected: number;
  /** How many titles have their description. */
  written: number;
  /** Set for a sample: its artwork, and the strip its poster grows out of. */
  sample?: { name: string; picture: Picture };
  onSelect: (index: number) => void;
  onEdit: (kit: Kit) => void;
  /** Why the chosen title's description couldn't be written, if it couldn't. */
  problem: ReactNode;
  /** The heading and actions above the titles. */
  children: ReactNode;
};

export function KitPanel({
  type,
  kit,
  selected,
  written,
  sample,
  onSelect,
  onEdit,
  problem,
  children,
}: Props) {
  const title = kit.titles[selected];
  const detail = kit.details[selected];
  const editTitle = (index: number, value: string) =>
    onEdit({
      ...kit,
      titles: kit.titles.map((title, i) => (i === index ? value.replace(/\n/g, " ") : title)),
    });

  return (
    <>
      <div className="split max-sm:pt-12.5 sm:max-lg:pt-20">
        <TitleCard type={type} title={title} art={selected} sample={sample} />

        <section aria-labelledby="titles-heading" className="panel pt-3 pb-7 lg:pt-18 lg:pb-6">
          {children}
          <h2 id="titles-heading" className="mt-1 leading-snug font-semibold max-sm:text-sm">
            Pick a title.{" "}
            {written < LIMITS.titles
              ? `${written} of ${LIMITS.titles} descriptions written.`
              : "Each has its own description and hashtags."}
          </h2>
          <ol className="mt-2 lg:my-auto">
            {kit.titles.map((title, index) => {
              const long = title.length > LIMITS.titleTarget;
              const chosen = selected === index;
              return (
                <li
                  key={index}
                  data-line
                  data-on={chosen}
                  style={{ "--i": index } as CSSProperties}
                  className="land pick tint relative isolate flex items-start overflow-hidden [--tint:var(--color-ink)]"
                >
                  <label className="flex h-11.5 w-9 shrink-0 sm:w-11 items-center justify-center sm:h-19">
                    <input
                      type="radio"
                      name="title"
                      value={index}
                      checked={chosen}
                      onChange={() => onSelect(index)}
                      className="sr-only"
                    />
                    <span className="sr-only">Use title {index + 1}</span>
                    <Tick />
                  </label>
                  <div className="min-w-0 flex-1">
                    <div className="grow display title-row" data-value={title}>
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
                    <p id={`count-${index}`} className={long ? "-mt-1 pb-2.5 text-sm" : "sr-only"}>
                      {title.length} characters{long && ", so YouTube may cut it off"}
                    </p>
                  </div>
                  <span className="max-sm:-mr-1 sm:mt-4">
                    <CopyButton text={title} what={`title ${index + 1}`} />
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-3 max-lg:hidden">
            <CopyKit kit={kit} selected={selected} />
          </div>
        </section>
      </div>

      <div className="bg-white">
        <div className="split gap-y-6 pt-4 pb-6 sm:pt-10 sm:pb-14">
          <section aria-labelledby="description-heading" className="panel">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <h2 id="description-heading" className="display text-2xl sm:text-5xl">
                Description
              </h2>
              {detail && (
                <CopyButton text={detail.description} what="description" label="Copy" className="-mr-3.5" />
              )}
            </div>
            <p className="font-semibold sm:mt-3">For “{title}”</p>
            {detail ? (
              <div key={selected} className="unfold">
                <div
                  className="grow max-w-[65ch] leading-relaxed sm:text-lg sm:leading-relaxed"
                  data-value={detail.description}
                >
                  <textarea
                    value={detail.description}
                    maxLength={LIMITS.description}
                    aria-labelledby="description-heading"
                    onChange={(event) =>
                      onEdit({
                        ...kit,
                        details: kit.details.with(selected, { ...detail, description: event.target.value }),
                      })
                    }
                  />
                </div>
                <p className="mt-1 text-sm text-muted">
                  Titles and descriptions are editable. Click the text and type.
                </p>
              </div>
            ) : (
              (problem ?? <Writing>Writing this title’s description</Writing>)
            )}
          </section>

          <section aria-labelledby="hashtags-heading" className="panel">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <h2 id="hashtags-heading" className="display text-2xl sm:text-5xl">
                Hashtags
              </h2>
              {detail && (
                <CopyButton
                  text={detail.hashtags.join(" ")}
                  what="hashtags"
                  label="Copy"
                  className="-mr-3.5"
                />
              )}
            </div>
            {detail ? (
              <ul key={selected} className="unfold flex flex-wrap gap-x-4 gap-y-1 pt-2.5 sm:text-lg">
                {detail.hashtags.map((tag) => (
                  <li key={tag} className="wrap-anywhere">
                    {tag}
                  </li>
                ))}
              </ul>
            ) : (
              !problem && <Writing>Then its hashtags</Writing>
            )}
          </section>
        </div>
        <div className="sticky bottom-0 bg-white px-4 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-10 lg:hidden">
          <CopyKit kit={kit} selected={selected} />
        </div>
      </div>
    </>
  );
}

/** Five lines that fill like a page being written. */
function Writing({ children }: { children: string }) {
  return (
    <div role="status" className="pt-2.5">
      <p className="text-muted">{children}</p>
      <div aria-hidden="true" className="writing-lines">
        {[92, 100, 84, 96, 58].map((width, i) => (
          <i key={i} style={{ width: `${width}%`, "--i": i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}

function CopyKit({ kit, selected }: Pick<Props, "kit" | "selected">) {
  if (!kit.details[selected])
    return (
      <button
        type="button"
        disabled
        className="btn btn-solid min-h-12 w-full opacity-60 sm:min-h-13 sm:text-lg"
      >
        Writing the description
      </button>
    );
  return (
    <CopyButton
      text={formatKit(kit, selected)}
      what="full kit"
      label="Copy full kit"
      className="btn-solid min-h-12 w-full sm:min-h-13 sm:text-lg [--tint:#2b3f70]"
    />
  );
}
