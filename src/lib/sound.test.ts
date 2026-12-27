import { expect, test } from "vitest";
import { FILM, filmSound } from "./sound";

const loudest = (samples: Float32Array, from: number, to: number) =>
  Math.max(...samples.slice(from, to).map(Math.abs));

test.each(Object.entries(FILM))("the film sound %s is heard, stays in range and ends quietly", (_, index) => {
  const samples = filmSound(8000, index);
  expect(loudest(samples, 0, 8000)).toBeGreaterThan(0.2);
  expect(loudest(samples, 0, 8000)).toBeLessThanOrEqual(1);
  expect(loudest(samples, 7900, 8000)).toBeLessThan(0.01);
});
