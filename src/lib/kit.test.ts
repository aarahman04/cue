import { describe, expect, it } from "vitest";
import { briefSchema, formatKit, kitSchema, requestSchema } from "./kit";
import { parseKit } from "./openrouter";

const kit = {
  titles: ["One", "Two", "Three", "Four", "Five"],
  description: "A quiet film about a signal.",
  hashtags: ["#A", "#B", "#C", "#D", "#E", "#F", "#G", "#H"],
};

describe("brief", () => {
  it("accepts a topic alone and trims it", () => {
    expect(briefSchema.parse({ type: "song", topic: "  Night drive " }).topic).toBe("Night drive");
  });

  it.each([
    [{ type: "song", topic: "   " }],
    [{ type: "podcast", topic: "Night drive" }],
    [{ type: "film", topic: "x".repeat(601) }],
    [{ type: "film", topic: "Night drive", mood: "x".repeat(81) }],
    [{ topic: "Night drive" }],
  ])("rejects %j", (brief) => {
    expect(briefSchema.safeParse(brief).success).toBe(false);
  });

  it("bounds the titles to avoid", () => {
    const request = { type: "song", topic: "Night drive", avoid: Array(6).fill("Title") };
    expect(requestSchema.safeParse(request).success).toBe(false);
  });
});

describe("kit", () => {
  it("normalises hashtags: prefix, spaces, punctuation, duplicates, count", () => {
    const hashtags = ["sci fi", "#SciFi", "##Short-Film", "#", "#Été", ..."abcdefghijkl"];
    const result = kitSchema.parse({ ...kit, hashtags }).hashtags;
    expect(result.slice(0, 3)).toEqual(["#scifi", "#ShortFilm", "#Été"]);
    expect(result).toHaveLength(12);
  });

  it("flattens titles, drops angle brackets and extra titles", () => {
    const titles = [" The <Last>\nSignal ", "Two", "Three", "Four", "Five", "Six"];
    const result = kitSchema.parse({ ...kit, titles }).titles;
    expect(result[0]).toBe("The Last Signal");
    expect(result).toHaveLength(5);
  });

  it.each([
    ["too few titles", { ...kit, titles: ["One"] }],
    ["repeated titles", { ...kit, titles: ["One", "one", "Three", "Four", "Five"] }],
    ["a title over 100 characters", { ...kit, titles: ["x".repeat(101), "2", "3", "4", "5"] }],
    ["a blank description", { ...kit, description: "  " }],
    ["too few hashtags after cleanup", { ...kit, hashtags: Array(9).fill("#Same") }],
    ["a missing field", { titles: kit.titles, description: kit.description }],
  ])("rejects %s", (_, value) => {
    expect(kitSchema.safeParse(value).success).toBe(false);
  });

  it("parses fenced JSON and rejects prose or truncated JSON", () => {
    expect(parseKit("```json\n" + JSON.stringify(kit) + "\n```")).toEqual(kit);
    expect(() => parseKit("Sorry, I can't")).toThrow("invalid_output");
    expect(() => parseKit(JSON.stringify(kit).slice(0, 60))).toThrow("invalid_output");
  });

  it("formats the selected title, description and hashtags as one block", () => {
    expect(formatKit(kit, 1)).toBe(
      "Two\n\nA quiet film about a signal.\n\n#A #B #C #D #E #F #G #H",
    );
  });
});
