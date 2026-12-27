const WINDOW_MS = 5 * 60_000;
const MAX_REQUESTS = 20; // ten full kits: one request for the titles, then one for the descriptions

const hits = new Map<string, number[]>();

// shortcut: counts live in one server instance's memory, so this slows down casual
// repeat use but is not a quota. The allowance on the Ollama account is the real cap.
// Move to a shared store (such as Redis) or a platform firewall rule for real traffic.
export function isRateLimited(client: string, now = Date.now()) {
  if (hits.size > 5_000) hits.clear();
  const recent = (hits.get(client) ?? []).filter((time) => now - time < WINDOW_MS);
  const limited = recent.length >= MAX_REQUESTS;
  if (!limited) recent.push(now);
  hits.set(client, recent);
  return limited;
}
