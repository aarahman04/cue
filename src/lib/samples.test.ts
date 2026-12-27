import { expect, it } from "vitest";
import { briefSchema, detailSchema, LIMITS, titlesSchema } from "./kit";
import { SAMPLES } from "./samples";

it.each(SAMPLES)("holds the sample to the same rules as the AI: $topic", ({ type, topic, kit }) => {
  expect(briefSchema.safeParse({ type, topic }).success).toBe(true);
  expect(titlesSchema.parse(kit)).toEqual({ titles: kit.titles });
  expect(kit.details).toHaveLength(LIMITS.titles);
  for (const detail of kit.details) expect(detailSchema.parse(detail)).toEqual(detail);
  // Every title has a description and hashtags of its own.
  expect(new Set(kit.details.map((detail) => detail?.description)).size).toBe(LIMITS.titles);
  expect(new Set(kit.details.map((detail) => detail?.hashtags.join())).size).toBe(LIMITS.titles);
  for (const title of kit.titles) expect(title.length).toBeLessThanOrEqual(LIMITS.titleTarget);
});
