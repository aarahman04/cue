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
    <div className="space-y-6">
      <Preview kit={kit} selected={selected} />

      <fieldset>
        <legend className="display mb-1 text-xl">Titles</legend>
        <p className="mb-2 text-sm text-muted">Pick one for the kit. Click any title to edit it.</p>
        <ol className="divide-y divide-line border-y border-line">
          {kit.titles.map((title, index) => {
            const long = title.length > LIMITS.titleTarget;
            return (
              <li key={index} className="flex items-start gap-1 py-1.5">
                <label className="group flex size-11 shrink-0 items-center justify-center">
                  <input
                    type="radio"
                    name="title"
                    checked={selected === index}
                    onChange={() => onSelect(index)}
                    className="sr-only"
                  />
                  <span className="sr-only">Use title</span>
                  <span
                    className={`flex h-8 w-6 items-center justify-center rounded-[50%] border text-sm font-semibold transition-colors group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2 group-has-focus-visible:outline-amber ${
                      selected === index
                        ? "border-amber bg-amber text-ink"
                        : "border-edge text-muted group-hover:border-paper group-hover:text-paper"
                    }`}
                  >
                    {index + 1}
                  </span>
                </label>
                <div className="grow flex-1 font-medium" data-value={title}>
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
                <span
                  id={`count-${index}`}
                  className={`w-12 shrink-0 pt-3 text-right text-sm leading-tight ${long ? "text-amber" : "text-muted"}`}
                >
                  {title.length}
                  <span className="sr-only"> of {LIMITS.title} characters</span>
                  {long && <span className="block">long</span>}
                </span>
                <CopyButton text={title} what={`title ${index + 1}`} />
              </li>
            );
          })}
        </ol>
      </fieldset>

      <section aria-labelledby="description-heading">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 id="description-heading" className="display text-xl">
            Description
          </h3>
          <CopyButton text={kit.description} what="description" label="Copy description" />
        </div>
        <div className="grow rounded-md border border-line bg-panel" data-value={kit.description}>
          <textarea
            value={kit.description}
            maxLength={LIMITS.description}
            aria-labelledby="description-heading"
            onChange={(event) => onEdit({ ...kit, description: event.target.value })}
          />
        </div>
      </section>

      <section aria-labelledby="hashtags-heading">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 id="hashtags-heading" className="display text-xl">
            Hashtags
          </h3>
          <CopyButton text={kit.hashtags.join(" ")} what="hashtags" label="Copy hashtags" />
        </div>
        <ul className="flex flex-wrap gap-2">
          {kit.hashtags.map((tag) => (
            <li
              key={tag}
              className="rounded border border-line bg-panel px-2 py-1 text-sm wrap-anywhere"
            >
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
    <section
      aria-labelledby="preview-heading"
      className="rounded-lg border border-line bg-panel p-3 sm:p-4"
    >
      <h3 id="preview-heading" className="sr-only">
        Preview as a YouTube search result
      </h3>
      <div className="flex gap-3 sm:gap-4">
        <div className="relative flex aspect-video w-28 shrink-0 items-center justify-center self-start rounded bg-well text-xs text-muted sm:w-52 sm:text-sm">
          Your thumbnail
          <span className="cue-mark absolute top-1.5 right-1.5 text-xs sm:top-3 sm:right-3 sm:text-base" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 leading-snug sm:text-lg font-medium wrap-anywhere">
            {kit.titles[selected] || "Untitled"}
          </p>
          <p className="mt-1.5 line-clamp-2 text-sm text-muted wrap-anywhere">{kit.description}</p>
          <p className="mt-1.5 line-clamp-1 text-sm text-muted wrap-anywhere">
            {kit.hashtags.join(" ")}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          How title {selected + 1} could look in search. Long text gets cut off.
        </p>
        <CopyButton
          text={formatKit(kit, selected)}
          what="full kit"
          label="Copy full kit"
          className="btn-primary shrink-0 sm:min-w-40"
        />
      </div>
    </section>
  );
}
