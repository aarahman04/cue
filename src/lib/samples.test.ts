import { expect, it } from "vitest";
import { briefSchema, kitSchema, LIMITS } from "./kit";
import { SAMPLES } from "./samples";

it.each(SAMPLES)("holds the sample to the same rules as the AI: $topic", ({ type, topic, kit }) => {
  expect(briefSchema.safeParse({ type, topic }).success).toBe(true);
  expect(kitSchema.parse(kit)).toEqual(kit);
  for (const title of kit.titles) expect(title.length).toBeLessThanOrEqual(LIMITS.titleTarget);
});
