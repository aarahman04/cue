import { z } from "zod";
import { LIMITS, type Brief, type Kit } from "./kit";

export type Snapshot = { brief: Brief; kit: Kit; selected: number };

type Failure = { field?: keyof Brief; message: string };

export type Session = {
  brief: Brief;
  kit: Kit | null;
  selected: number;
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
  previous: null,
  pending: false,
  error: null,
};

type Action =
  | { do: "load"; saved: Pick<Session, "brief" | "kit" | "selected"> }
  | { do: "brief"; change: Partial<Brief> }
  | { do: "request" }
  | { do: "succeed"; kit: Kit }
  | { do: "fail"; error: Failure }
  | { do: "edit"; kit: Kit }
  | { do: "select"; index: number }
  | { do: "restore" }
  | { do: "reset" };

const snapshot = ({ brief, kit, selected }: Session) => (kit ? { brief, kit, selected } : null);

export function reduce(state: Session, action: Action): Session {
  switch (action.do) {
    case "load":
      return { ...state, ...action.saved };
    case "brief":
      return { ...state, brief: { ...state.brief, ...action.change }, error: null };
    case "request":
      return { ...state, pending: true, error: null };
    case "succeed":
      return { ...state, kit: action.kit, selected: 0, previous: snapshot(state), pending: false };
    case "fail":
      return { ...state, pending: false, error: action.error };
    case "edit":
      return { ...state, kit: action.kit };
    case "select":
      return { ...state, selected: action.index };
    case "restore":
      return state.previous ? { ...initialSession, ...state.previous } : state;
    case "reset":
      return { ...initialSession, previous: snapshot(state) };
  }
}

const STORAGE_KEY = "cue:v1";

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
      description: z.string(),
      hashtags: z.array(z.string()),
    })
    .nullable(),
  selected: z
    .number()
    .int()
    .min(0)
    .max(LIMITS.titles - 1),
});

export function loadSession() {
  try {
    return savedSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? ""));
  } catch {
    return null; // Nothing saved, storage blocked, or an old format.
  }
}

export function saveSession({ brief, kit, selected }: Session) {
  try {
    if (!kit && !brief.topic) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify({ brief, kit, selected }));
  } catch {
    // Storage is full or blocked. The app works without it.
  }
}
