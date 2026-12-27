import Image, { type StaticImageData } from "next/image";
import { ViewTransition, type CSSProperties } from "react";
import { formatKit, LIMITS, type Brief, type Kit } from "@/lib/kit";
import { CopyButton } from "./copy-button";
import { Tick, TypeIcon } from "./icons";

type Props = {
  type: Brief["type"];
  kit: Kit;
  selected: number;
  /** A sample's picture, which moves here from the sample list. */
  picture?: { image: StaticImageData; name: string };
  onSelect: (index: number) => void;
  onEdit: (kit: Kit) => void;
};

export function KitPanel({ type, kit, selected, picture, onSelect, onEdit }: Props) {
  const editTitle = (index: number, value: string) =>
    onEdit({
      ...kit,
      titles: kit.titles.map((title, i) => (i === index ? value.replace(/\n/g, " ") : title)),
    });

  return (
    <div className="space-y-3 sm:space-y-5">
      <Preview type={type} kit={kit} selected={selected} picture={picture} />

      <section aria-labelledby="titles-heading" className="box arrive" style={{ "--i": 1 } as CSSProperties}>
        <div className="flex min-h-13 items-center justify-between gap-3 pr-1.5 pl-4 sm:min-h-16 sm:pr-2.5 sm:pl-5">
          <h3 id="titles-heading" className="display text-[1.3rem] sm:text-2xl">
            Titles
          </h3>
          <p className="pr-2.5 text-sm text-muted">Pick one for the kit</p>
        </div>
        <ol className="px-1.5 pb-1.5 sm:px-2 sm:pb-2">
          {kit.titles.map((title, index) => {
            const long = title.length > LIMITS.titleTarget;
            const chosen = selected === index;
            return (
              <li
                key={index}
                data-on={chosen}
                className="wipe relative isolate flex items-start gap-0.5 overflow-hidden rounded-xl sm:gap-1.5 sm:rounded-2xl sm:p-1 [--wipe:var(--stock)]"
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
                    className="grow leading-snug font-semibold sm:text-xl"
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
                  <p id={`count-${index}`} className={long ? "-mt-1.5 pb-2 text-[13px] sm:mt-0 sm:pb-1.5 sm:text-sm" : "sr-only"}>
                    {title.length} characters{long && ", so YouTube may cut it off"}
                  </p>
                </div>
                <CopyButton text={title} what={`title ${index + 1}`} />
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="description-heading" className="box arrive" style={{ "--i": 2 } as CSSProperties}>
        <div className="flex min-h-13 items-center justify-between gap-3 pr-1.5 pl-4 sm:min-h-16 sm:pr-2.5 sm:pl-5">
          <h3 id="description-heading" className="display text-[1.3rem] sm:text-2xl">
            Description
          </h3>
          <CopyButton text={kit.description} what="description" label="Copy" />
        </div>
        <div className="grow -mt-2 px-4 pb-1 leading-normal sm:mt-0 sm:px-5 sm:pb-3 sm:text-[17px] sm:leading-relaxed" data-value={kit.description}>
          <textarea
            value={kit.description}
            maxLength={LIMITS.description}
            aria-labelledby="description-heading"
            onChange={(event) => onEdit({ ...kit, description: event.target.value })}
          />
        </div>
      </section>

      <section aria-labelledby="hashtags-heading" className="box arrive" style={{ "--i": 3 } as CSSProperties}>
        <div className="flex min-h-13 items-center justify-between gap-3 pr-1.5 pl-4 sm:min-h-16 sm:pr-2.5 sm:pl-5">
          <h3 id="hashtags-heading" className="display text-[1.3rem] sm:text-2xl">
            Hashtags
          </h3>
          <CopyButton text={kit.hashtags.join(" ")} what="hashtags" label="Copy" />
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-0.5 px-4 pb-4 text-[15px] font-medium text-muted sm:gap-x-4 sm:gap-y-1 sm:px-5 sm:pt-1 sm:pb-5 sm:text-base">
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

function Preview({ type, kit, selected, picture }: Pick<Props, "type" | "kit" | "selected" | "picture">) {
  return (
    <section aria-labelledby="preview-heading" className="box arrive" style={{ "--i": 0 } as CSSProperties}>
      <div className="flex min-h-14 items-center justify-between gap-3 pr-2 pl-4 sm:min-h-16 sm:pr-2.5 sm:pl-5">
        <h3 id="preview-heading" className="display text-[1.3rem] sm:text-2xl">
          On YouTube
        </h3>
        <CopyButton
          text={formatKit(kit, selected)}
          what="full kit"
          label="Copy full kit"
          className="btn-solid [--wipe:var(--stock)]"
        />
      </div>
      <div className="flex gap-3 px-4 pt-1 pb-4 sm:gap-5 sm:px-5 sm:pb-5">
        {picture ? (
          <ViewTransition name={picture.name} share="morph" default="none">
            <div className="relative aspect-video w-28 shrink-0 self-start overflow-hidden rounded-lg sm:w-64 sm:rounded-xl">
              <Image
                src={picture.image}
                alt=""
                fill
                sizes="(width < 40rem) 160px, 400px"
                className="object-cover object-[50%_30%]"
              />
            </div>
          </ViewTransition>
        ) : (
          <div className="flex aspect-video w-28 shrink-0 flex-col items-center justify-center gap-1 self-start rounded-lg bg-stock text-[11px] font-bold transition-colors sm:w-64 sm:gap-2 sm:rounded-xl sm:text-sm">
            <TypeIcon type={type} className="size-6 sm:size-10" />
            Your thumbnail
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p
            key={selected}
            className="swap line-clamp-2 text-[15px] leading-snug font-semibold wrap-anywhere sm:text-lg"
          >
            {kit.titles[selected] || "Untitled"}
          </p>
          <p className="mt-1 line-clamp-2 text-[13px] text-muted sm:mt-1.5 sm:text-sm wrap-anywhere">{kit.description}</p>
          <p className="mt-1 line-clamp-1 text-[13px] text-muted sm:mt-1.5 sm:text-sm wrap-anywhere">
            {kit.hashtags.join(" ")}
          </p>
        </div>
      </div>
    </section>
  );
}
