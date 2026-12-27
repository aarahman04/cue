import { expect, test } from "vitest";
import { pluckString } from "./sound";

test("a plucked string stays in range and dies away", () => {
  const samples = pluckString(8000, 220);
  const loudest = (from: number, to: number) => Math.max(...samples.slice(from, to).map(Math.abs));
  expect(samples).toHaveLength(16000);
  expect(loudest(0, 16000)).toBeLessThanOrEqual(1);
  expect(loudest(15000, 16000)).toBeLessThan(loudest(0, 1000) / 4);
});
