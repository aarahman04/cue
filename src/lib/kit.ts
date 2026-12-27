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

/** `avoid` carries the titles already on screen, so a regeneration offers new angles. */
export const requestSchema = briefSchema.extend({
  avoid: z.array(z.string().max(LIMITS.title)).max(LIMITS.titles).optional(),
});

const oneLine = (text: string) =>
  text.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();

function normaliseHashtags(tags: string[]) {
  const unique = new Map<string, string>();
  for (const tag of tags) {
    const word = tag.replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
    const key = word.toLowerCase();
    if (word && !unique.has(key)) unique.set(key, `#${word}`);
  }
  return [...unique.values()].slice(0, LIMITS.maxHashtags);
}

/** Cleans up model output, then enforces the rules. YouTube rejects angle brackets. */
export const kitSchema = z.object({
  titles: z
    .array(z.string())
    .transform((titles) => titles.map(oneLine).slice(0, LIMITS.titles))
    .pipe(
      z
        .array(z.string().min(1).max(LIMITS.title))
        .length(LIMITS.titles)
        .refine(
          (titles) =>
            new Set(titles.map((t) => t.toLowerCase())).size === titles.length,
          "Titles must be distinct",
        ),
    ),
  description: z
    .string()
    .transform((text) => text.replace(/[<>]/g, "").trim())
    .pipe(z.string().min(1).max(LIMITS.modelDescription)),
  hashtags: z
    .array(z.string())
    .transform(normaliseHashtags)
    .pipe(z.array(z.string().max(60)).min(LIMITS.minHashtags)),
});

export type Brief = z.infer<typeof briefSchema>;
export type KitRequest = z.infer<typeof requestSchema>;
export type Kit = z.infer<typeof kitSchema>;

export function formatKit(kit: Kit, selected: number) {
  return [kit.titles[selected], kit.description, kit.hashtags.join(" ")]
    .map((part) => part.trim())
    .filter(Boolean)
    .join("\n\n");
}
