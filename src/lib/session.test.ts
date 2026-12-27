import { expect, it } from "vitest";
import { initialSession, reduce, type Session } from "./session";

const kit = (name: string) => ({
  titles: [1, 2, 3, 4, 5].map((n) => `${name} ${n}`),
  details: Array(5).fill({ description: name, hashtags: [] }),
});
/** What the AI does: five titles, then a description for each. */
const written = (state: Session, name: string) =>
  kit(name).details.reduce(
    (state, detail, index) => reduce(state, { do: "detail", index, detail }),
    reduce(state, { do: "succeed", titles: kit(name).titles }),
  );
const started = reduce(initialSession, { do: "brief", change: { topic: "Night drive" } });
const first = written(started, "first");

it("keeps the current kit while pending and after a failure", () => {
  const pending = reduce(first, { do: "request" });
  expect(pending.kit).toBe(first.kit);
  expect(reduce(pending, { do: "fail", error: { message: "No" } }).kit).toBe(first.kit);
});

it("restores an edited kit after a regeneration", () => {
  const edited = reduce(reduce(first, { do: "edit", kit: kit("edited") }), { do: "select", index: 3 });
  const second = written(edited, "second");
  expect(second.selected).toBe(0);
  expect(reduce(second, { do: "restore" })).toMatchObject({ kit: kit("edited"), selected: 3 });
});

it("restores the brief and kit after starting over", () => {
  const cleared = reduce(first, { do: "reset" });
  expect(cleared).toMatchObject({ kit: null, brief: { topic: "" } });
  expect(reduce(cleared, { do: "restore" })).toMatchObject({ kit: first.kit, brief: first.brief });
});

it("labels a sample until the AI replaces it, and again when restored", () => {
  const sample = reduce(first, {
    do: "sample",
    brief: { type: "film", topic: "Astronaut" },
    kit: kit("sample"),
    sample: 1,
  });
  expect(sample).toMatchObject({ sample: 1, previous: { kit: kit("first"), sample: null } });
  const live = written(sample, "live");
  expect(live.sample).toBeNull();
  expect(reduce(live, { do: "restore" })).toMatchObject({ kit: kit("sample"), sample: 1 });
});

it("goes back to the idea without losing the kit, and cancels without losing either", () => {
  const revising = reduce(first, { do: "revise" });
  expect(revising).toMatchObject({ kit: null, brief: { topic: "Night drive" } });
  expect(reduce(revising, { do: "restore" }).kit).toBe(first.kit);
  expect(reduce(reduce(first, { do: "request" }), { do: "cancel" })).toEqual(first);
});

it("stays on the same kind of release after starting over", () => {
  const film = reduce(first, { do: "brief", change: { type: "film" } });
  expect(reduce(film, { do: "reset" }).brief).toMatchObject({ type: "film", topic: "" });
});

it("goes home with the person's own words, not the sample's, and can go forward again", () => {
  expect(reduce(first, { do: "home" }).brief).toBe(first.brief);
  const sample = reduce(started, {
    do: "sample",
    brief: { type: "song", topic: "Sample idea" },
    kit: kit("sample"),
    sample: 0,
  });
  const home = reduce(sample, { do: "home" });
  expect(home).toMatchObject({ kit: null, sample: null, brief: { topic: "Night drive" } });
  const again = reduce(home, { do: "restore" });
  expect(again).toMatchObject({ kit: kit("sample"), sample: 0 });
  expect(reduce(again, { do: "home" }).brief.topic).toBe("Night drive");
});

it("still offers the last kit after the form is cleared", () => {
  const cleared = reduce(reduce(first, { do: "home" }), { do: "reset" });
  expect(cleared.brief.topic).toBe("");
  expect(reduce(cleared, { do: "restore" }).kit).toBe(first.kit);
});

it("gives each title its own description, and ignores one that arrives after the kit has gone", () => {
  const titled = reduce(started, { do: "succeed", titles: kit("new").titles });
  expect(titled.kit?.details).toEqual([null, null, null, null, null]);
  const detail = { description: "Third", hashtags: ["#Three"] };
  const third = reduce(titled, { do: "detail", index: 2, detail });
  expect(third.kit?.details).toEqual([null, null, detail, null, null]);
  const home = reduce(titled, { do: "home" });
  expect(reduce(home, { do: "detail", index: 0, detail })).toBe(home);
});
