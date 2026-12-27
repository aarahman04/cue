import { formatKit, LIMITS, type Kit } from "@/lib/kit";
import { CopyButton } from "./copy-button";

type Props = {
  kit: Kit;
  selected: number;
  onSelect: (index: number) => void;
  onEdit: (kit: Kit) => void;
};

export function KitPanel({ kit, selected, onSelect, onEdit }: Props) {
  const editTitle = (index: number, value: string) =>
    onEdit({
      ...kit,
      titles: kit.titles.map((title, i) => (i === index ? value.replace(/\n/g, " ") : title)),
    });

  return (
    <div className="space-y-12">
      <Preview kit={kit} selected={selected} />

      <fieldset>
        <legend className="display text-2xl">Titles</legend>
        <p className="mt-1.5 mb-3 text-muted">
          Pick one for the kit. To change a title or the description, select it and type.
        </p>
        <ol className="border-t border-ink">
          {kit.titles.map((title, index) => {
            const long = title.length > LIMITS.titleTarget;
            return (
              <li
                key={index}
                className={`flex items-start gap-3 border-b border-ink py-2 pr-3 transition-colors ${
                  selected === index ? "bg-stock" : ""
                }`}
              >
                <label className="flex size-11 shrink-0 items-center justify-center">
                  <input
                    type="radio"
                    name="title"
                    checked={selected === index}
                    onChange={() => onSelect(index)}
                    className="sr-only"
                  />
                  <span className="sr-only">Use title {index + 1}</span>
                  <span className="tick" aria-hidden="true" />
                </label>
                <div className="min-w-0 flex-1">
                  <div
                    className="grow text-xl leading-snug font-bold tracking-tight"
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
                  <p id={`count-${index}`} className={long ? "pb-1 text-sm" : "sr-only"}>
                    {title.length} characters{long && ", so YouTube may cut it off"}
                  </p>
                </div>
                <CopyButton text={title} what={`title ${index + 1}`} />
              </li>
            );
          })}
        </ol>
      </fieldset>

      <section aria-labelledby="description-heading">
        <div className="flex items-center justify-between gap-3 border-b border-ink">
          <h3 id="description-heading" className="display text-2xl">
            Description
          </h3>
          <CopyButton text={kit.description} what="description" label="Copy description" />
        </div>
        <div className="grow mt-2 max-w-[68ch] text-lg" data-value={kit.description}>
          <textarea
            value={kit.description}
            maxLength={LIMITS.description}
            aria-labelledby="description-heading"
            onChange={(event) => onEdit({ ...kit, description: event.target.value })}
          />
        </div>
      </section>

      <section aria-labelledby="hashtags-heading">
        <div className="flex items-center justify-between gap-3 border-b border-ink">
          <h3 id="hashtags-heading" className="display text-2xl">
            Hashtags
          </h3>
          <CopyButton text={kit.hashtags.join(" ")} what="hashtags" label="Copy hashtags" />
        </div>
        <ul className="mt-4 flex max-w-[68ch] flex-wrap gap-x-4 gap-y-1 text-lg">
          {kit.hashtags.map((tag) => (
            <li key={tag} className="wrap-anywhere">
              {tag}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Preview({ kit, selected }: { kit: Kit; selected: number }) {
  return (
    <section aria-labelledby="preview-heading">
      <h3 id="preview-heading" className="sr-only">
        Preview as a YouTube search result
      </h3>
      <div className="flex gap-4 sm:gap-5">
        <div className="flex aspect-video w-32 shrink-0 items-end self-start bg-stock p-2 text-sm leading-tight font-bold transition-colors sm:w-72 sm:p-3 sm:text-base">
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
      <div className="mt-4 flex flex-col gap-x-6 gap-y-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">Roughly how it could look in YouTube search.</p>
        <CopyButton
          text={formatKit(kit, selected)}
          what="full kit"
          label="Copy full kit"
          className="btn sm:min-w-44"
        />
      </div>
    </section>
  );
}
