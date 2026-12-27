import { describe, expect, it } from "vitest";
import { briefSchema, detailSchema, formatKit, requestSchema, titlesSchema } from "./kit";
import { parseReply } from "./ollama";

const titles = ["One", "Two", "Three", "Four", "Five"];
const detail = {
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
    const result = detailSchema.parse({ ...detail, hashtags }).hashtags;
    expect(result.slice(0, 3)).toEqual(["#scifi", "#ShortFilm", "#Été"]);
    expect(result).toHaveLength(12);
  });

  it("flattens titles, drops angle brackets and extra titles", () => {
    const messy = [" The <Last>\nSignal ", "Two", "Three", "Four", "Five", "Six"];
    const result = titlesSchema.parse({ titles: messy }).titles;
    expect(result[0]).toBe("The Last Signal");
    expect(result).toHaveLength(5);
  });

  it("drops hashtags repeated at the end of a description", () => {
    const description = "Track #1 of the night.\n\n#SynthBallad #Été\n#NightFlight ";
    expect(detailSchema.parse({ ...detail, description }).description).toBe("Track #1 of the night.");
  });

  it.each([
    ["too few titles", ["One"]],
    ["repeated titles", ["One", "one", "Three", "Four", "Five"]],
    ["a title over 100 characters", ["x".repeat(101), "2", "3", "4", "5"]],
  ])("rejects %s", (_, titles) => {
    expect(titlesSchema.safeParse({ titles }).success).toBe(false);
  });

  it.each([
    ["a blank description", { ...detail, description: "  " }],
    ["a description that is only hashtags", { ...detail, description: "#A #B" }],
    ["too few hashtags after cleanup", { ...detail, hashtags: Array(9).fill("#Same") }],
    ["a missing field", { description: detail.description }],
  ])("rejects %s", (_, value) => {
    expect(detailSchema.safeParse(value).success).toBe(false);
  });

  it("parses fenced JSON and rejects prose or truncated JSON", () => {
    expect(parseReply(detailSchema, "```json\n" + JSON.stringify(detail) + "\n```")).toEqual(detail);
    expect(() => parseReply(detailSchema, "Sorry, I can't")).toThrow("invalid_output");
    expect(() => parseReply(detailSchema, JSON.stringify(detail).slice(0, 60))).toThrow("invalid_output");
  });

  it("formats the selected title with its own description and hashtags", () => {
    const own = { description: "Only for Two.", hashtags: ["#Two"] };
    const kit = { titles, details: [detail, own, null, null, null] };
    expect(formatKit(kit, 1)).toBe("Two\n\nOnly for Two.\n\n#Two");
    expect(formatKit(kit, 2)).toBe("Three");
  });
});
