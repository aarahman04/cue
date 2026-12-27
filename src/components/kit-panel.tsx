import type { CSSProperties } from "react";
import { formatKit, LIMITS, type Brief, type Kit } from "@/lib/kit";
import { CopyButton } from "./copy-button";
import { Tick, TypeIcon } from "./icons";

type Props = {
  type: Brief["type"];
  kit: Kit;
  selected: number;
  onSelect: (index: number) => void;
  onEdit: (kit: Kit) => void;
};

export function KitPanel({ type, kit, selected, onSelect, onEdit }: Props) {
  const editTitle = (index: number, value: string) =>
    onEdit({
      ...kit,
      titles: kit.titles.map((title, i) => (i === index ? value.replace(/\n/g, " ") : title)),
    });

  return (
    <div className="space-y-5">
      <Preview type={type} kit={kit} selected={selected} />

      <section aria-labelledby="titles-heading" className="box rise" style={{ "--i": 1 } as CSSProperties}>
        <div className="flex min-h-14 items-center justify-between gap-3 pr-2.5 pl-5">
          <h3 id="titles-heading" className="text-lg font-bold">
            Titles
          </h3>
          <p className="pr-2.5 text-sm text-muted">Pick one for the kit</p>
        </div>
        <ol className="px-2 pb-2">
          {kit.titles.map((title, index) => {
            const long = title.length > LIMITS.titleTarget;
            const chosen = selected === index;
            return (
              <li
                key={index}
                data-on={chosen}
                className="wipe relative isolate flex items-start gap-1.5 overflow-hidden rounded-xl p-1 [--wipe:var(--stock)]"
              >
                <label className="flex size-11 shrink-0 items-center justify-center">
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
                    className="grow text-lg leading-snug font-semibold sm:text-xl"
                    data-value={title}
                  >
                    <textarea
                      rows={1}
                      value={title}
                      maxLength={LIMITS.title}
                      aria-label={`Title ${index + 1}`}
                      aria-describedby={`count-${index}`}
                      onClick={() => onSelect(index)}
                      onChange={(event) => editTitle(index, event.target.value)}
                    />
                  </div>
                  <p id={`count-${index}`} className={long ? "pb-1.5 text-sm" : "sr-only"}>
                    {title.length} characters{long && ", so YouTube may cut it off"}
                  </p>
                </div>
                <CopyButton text={title} what={`title ${index + 1}`} />
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="description-heading" className="box rise" style={{ "--i": 2 } as CSSProperties}>
        <div className="flex min-h-14 items-center justify-between gap-3 pr-2.5 pl-5">
          <h3 id="description-heading" className="text-lg font-bold">
            Description
          </h3>
          <CopyButton text={kit.description} what="description" label="Copy" />
        </div>
        <div className="grow px-5 pb-3 text-[17px] leading-relaxed" data-value={kit.description}>
          <textarea
            value={kit.description}
            maxLength={LIMITS.description}
            aria-labelledby="description-heading"
            onChange={(event) => onEdit({ ...kit, description: event.target.value })}
          />
        </div>
      </section>

      <section aria-labelledby="hashtags-heading" className="box rise" style={{ "--i": 3 } as CSSProperties}>
        <div className="flex min-h-14 items-center justify-between gap-3 pr-2.5 pl-5">
          <h3 id="hashtags-heading" className="text-lg font-bold">
            Hashtags
          </h3>
          <CopyButton text={kit.hashtags.join(" ")} what="hashtags" label="Copy" />
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 px-5 pt-1 pb-5 text-[17px] font-medium">
          {kit.hashtags.map((tag) => (
            <li key={tag} className="wrap-anywhere">
              {tag}
            </li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-muted">
        To change a title or the description, select the text and type.
      </p>
    </div>
  );
}

function Preview({ type, kit, selected }: Pick<Props, "type" | "kit" | "selected">) {
  return (
    <section aria-labelledby="preview-heading" className="box rise" style={{ "--i": 0 } as CSSProperties}>
      <div className="flex min-h-14 items-center justify-between gap-3 pr-2.5 pl-5">
        <h3 id="preview-heading" className="text-lg font-bold">
          In YouTube search
        </h3>
        <CopyButton
          text={formatKit(kit, selected)}
          what="full kit"
          label="Copy full kit"
          className="btn-solid [--wipe:var(--stock)]"
        />
      </div>
      <div className="flex gap-3.5 px-5 pt-1 pb-5 sm:gap-5">
        <div className="flex aspect-video w-32 shrink-0 flex-col items-center justify-center gap-1 self-start rounded-lg bg-stock text-xs font-bold transition-colors sm:w-64 sm:gap-2 sm:text-sm">
          <TypeIcon type={type} className="size-6 sm:size-10" />
          Your thumbnail
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 leading-snug font-medium wrap-anywhere sm:text-lg">
            {kit.titles[selected] || "Untitled"}
          </p>
          <p className="mt-1.5 line-clamp-2 text-sm text-muted wrap-anywhere">{kit.description}</p>
          <p className="mt-1.5 line-clamp-1 text-sm text-muted wrap-anywhere">
            {kit.hashtags.join(" ")}
          </p>
        </div>
      </div>
    </section>
  );
}
