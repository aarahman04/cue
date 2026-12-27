import { z } from "zod";

export const LIMITS = {
  topic: 600,
  detail: 80,
  title: 100, // YouTube's hard limit
  titleTarget: 70,
  titles: 5,
  modelDescription: 2000,
  description: 5000, // YouTube's hard limit
  minHashtags: 8,
  maxHashtags: 12,
} as const;

const detail = z
  .string()
  .trim()
  .max(LIMITS.detail, `Keep this under ${LIMITS.detail} characters.`)
  .optional();

export const briefSchema = z.object({
  type: z.enum(["song", "film"]),
  topic: z
    .string()
    .trim()
    .min(3, "Describe your song or film first. A few words is enough.")
    .max(LIMITS.topic, `Keep the idea under ${LIMITS.topic} characters.`),
  mood: detail,
  audience: detail,
  tone: detail,
});

/**
 * Without `titles`, asks for five of them. With some, asks for a description and hashtags for each, in that order.
 * `avoid` carries the titles already on screen, so a regeneration offers new angles.
 */
export const requestSchema = briefSchema.extend({
  titles: z.array(z.string().trim().min(1).max(LIMITS.title)).min(1).max(LIMITS.titles).optional(),
  avoid: z.array(z.string().max(LIMITS.title)).max(LIMITS.titles).optional(),
});

const oneLine = (text: string) => text.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();

function normaliseHashtags(tags: string[]) {
  const unique = new Map<string, string>();
  for (const tag of tags) {
    const word = tag.replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
    const key = word.toLowerCase();
    if (word && !unique.has(key)) unique.set(key, `#${word}`);
  }
  return [...unique.values()].slice(0, LIMITS.maxHashtags);
}

/** Both schemas clean up model output, then enforce the rules. YouTube rejects angle brackets. */
export const titlesSchema = z.object({
  titles: z
    .array(z.string())
    .transform((titles) => titles.map(oneLine).slice(0, LIMITS.titles))
    .pipe(
      z
        .array(z.string().min(1).max(LIMITS.title))
        .length(LIMITS.titles)
        .refine(
          (titles) => new Set(titles.map((t) => t.toLowerCase())).size === titles.length,
          "Titles must be distinct",
        ),
    ),
});

export const detailSchema = z.object({
  description: z
    .string()
    // Small models like to repeat the hashtags at the end.
    .transform((text) =>
      text
        .replace(/[<>]/g, "")
        .replace(/(\s*#[\p{L}\p{M}\p{N}_]+)+\s*$/u, "")
        .trim(),
    )
    .pipe(z.string().min(1).max(LIMITS.modelDescription)),
  hashtags: z
    .array(z.string())
    .transform(normaliseHashtags)
    .pipe(z.array(z.string().max(60)).min(LIMITS.minHashtags)),
});

export type Brief = z.infer<typeof briefSchema>;
export type KitRequest = z.infer<typeof requestSchema>;
export type Detail = z.infer<typeof detailSchema>;
/** Every title has its own description and hashtags, at the same place in `details`. Null until written. */
export type Kit = { titles: string[]; details: (Detail | null)[] };

export function formatKit(kit: Kit, selected: number) {
  const detail = kit.details[selected];
  return [kit.titles[selected], detail?.description ?? "", detail?.hashtags.join(" ") ?? ""]
    .map((part) => part.trim())
    .filter(Boolean)
    .join("\n\n");
}
