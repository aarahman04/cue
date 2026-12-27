import { expect, test } from "vitest";
import { FILM, filmSound, pluckString } from "./sound";

const loudest = (samples: Float32Array, from: number, to: number) =>
  Math.max(...samples.slice(from, to).map(Math.abs));

test("a plucked string stays in range and dies away", () => {
  const samples = pluckString(8000, 220);
  expect(samples).toHaveLength(16000);
  expect(loudest(samples, 0, 16000)).toBeLessThanOrEqual(1);
  expect(loudest(samples, 15000, 16000)).toBeLessThan(loudest(samples, 0, 1000) / 4);
});

test.each(Object.entries(FILM))("the film sound %s is heard, stays in range and ends quietly", (_, index) => {
  const samples = filmSound(8000, index);
  expect(loudest(samples, 0, 8000)).toBeGreaterThan(0.2);
  expect(loudest(samples, 0, 8000)).toBeLessThanOrEqual(1);
  expect(loudest(samples, 7900, 8000)).toBeLessThan(0.01);
});
