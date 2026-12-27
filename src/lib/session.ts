import { z } from "zod";
import { LIMITS, type Brief, type Detail, type Kit } from "./kit";

/** `sample` says which kit written in advance this is, so it is never passed off as the AI's work. */
export type Snapshot = { brief: Brief; kit: Kit; selected: number; sample: number | null };

type Failure = { field?: keyof Brief; message: string };

export type Session = {
  brief: Brief;
  kit: Kit | null;
  selected: number;
  sample: number | null;
  /** What was in the form before a sample was opened. */
  draft: Brief | null;
  /** The last kit that was replaced or cleared, with any edits, so it can be restored. */
  previous: Snapshot | null;
  pending: boolean;
  error: Failure | null;
};

export const emptyBrief: Brief = { type: "song", topic: "", mood: "", audience: "", tone: "" };

export const initialSession: Session = {
  brief: emptyBrief,
  kit: null,
  selected: 0,
  sample: null,
  draft: null,
  previous: null,
  pending: false,
  error: null,
};

type Action =
  | { do: "load"; saved: Pick<Session, "brief" | "kit" | "selected" | "sample"> }
  | { do: "brief"; change: Partial<Brief> }
  | { do: "request" }
  | { do: "succeed"; titles: string[] }
  | { do: "detail"; index: number; detail: Detail }
  | { do: "sample"; brief: Pick<Brief, "type" | "topic">; kit: Kit; sample: number }
  | { do: "fail"; error: Failure }
  | { do: "edit"; kit: Kit }
  | { do: "select"; index: number }
  | { do: "cancel" }
  | { do: "home" }
  | { do: "revise" }
  | { do: "restore" }
  | { do: "reset" };

const snapshot = ({ brief, kit, selected, sample, previous }: Session) =>
  kit ? { brief, kit, selected, sample } : previous;

export function reduce(state: Session, action: Action): Session {
  switch (action.do) {
    case "load":
      return { ...state, ...action.saved };
    case "brief":
      return { ...state, brief: { ...state.brief, ...action.change }, error: null };
    case "request":
      return { ...state, pending: true, error: null };
    case "succeed":
      return {
        ...state,
        kit: { titles: action.titles, details: action.titles.map(() => null) },
        selected: 0,
        sample: null,
        previous: snapshot(state),
        pending: false,
      };
    case "detail":
      return state.kit
        ? { ...state, kit: { ...state.kit, details: state.kit.details.with(action.index, action.detail) } }
        : state;
    case "sample":
      return {
        ...initialSession,
        brief: { ...emptyBrief, ...action.brief },
        kit: action.kit,
        sample: action.sample,
        draft: state.sample === null ? state.brief : state.draft,
        previous: snapshot(state),
      };
    case "fail":
      return { ...state, pending: false, error: action.error };
    case "edit":
      return { ...state, kit: action.kit };
    case "select":
      return { ...state, selected: action.index };
    case "cancel":
      return { ...state, pending: false };
    case "home":
      return {
        ...initialSession,
        brief:
          state.sample === null ? state.brief : (state.draft ?? { ...emptyBrief, type: state.brief.type }),
        previous: snapshot(state),
      };
    case "revise":
      return { ...initialSession, brief: state.brief, previous: snapshot(state) };
    case "restore":
      // The form's words are kept, because going back from a sample returns to them.
      return state.previous ? { ...initialSession, ...state.previous, draft: state.brief } : state;
    case "reset":
      return {
        ...initialSession,
        brief: { ...emptyBrief, type: state.brief.type },
        previous: snapshot(state),
      };
  }
}

const STORAGE_KEY = "cue:v2";

// Looser than the API schemas, because people can save half-written edits.
const savedSchema = z.object({
  brief: z.object({
    type: z.enum(["song", "film"]),
    topic: z.string(),
    mood: z.string().optional(),
    audience: z.string().optional(),
    tone: z.string().optional(),
  }),
  kit: z
    .object({
      titles: z.array(z.string()).length(LIMITS.titles),
      details: z
        .array(z.object({ description: z.string(), hashtags: z.array(z.string()) }).nullable())
        .length(LIMITS.titles),
    })
    .nullable(),
  selected: z
    .number()
    .int()
    .min(0)
    .max(LIMITS.titles - 1),
  sample: z.number().int().nullable(),
});

export function loadSession() {
  try {
    return savedSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? ""));
  } catch {
    return null; // Nothing saved, storage blocked, or an old format.
  }
}

export function saveSession({ brief, kit, selected, sample }: Session) {
  try {
    if (!kit && !brief.topic) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify({ brief, kit, selected, sample }));
  } catch {
    // Storage is full or blocked. The app works without it.
  }
}
