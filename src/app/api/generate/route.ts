import { after } from "next/server";
import { CueError, ERRORS } from "@/lib/errors";
import { requestSchema } from "@/lib/kit";
import { warmUp, writeDetails, writeTitles } from "@/lib/ollama";
import { isRateLimited } from "@/lib/rate-limit";

export const maxDuration = 120;

const MAX_BODY_BYTES = 16_000;

async function readRequest(request: Request) {
  // Browsers preflight cross-site JSON, and this route never allows it, so other
  // websites can't use their visitors to use up the AI allowance.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new CueError("invalid_request");

  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for await (const chunk of request.body ?? []) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new CueError("too_large");
    text += decoder.decode(chunk, { stream: true });
  }
  try {
    return requestSchema.parse(JSON.parse(text));
  } catch {
    throw new CueError("invalid_request");
  }
}

/** The start screen calls this, so a local model is loaded by the time an idea is written. */
export async function GET(request: Request) {
  // Browsers say when another website is asking. It has no business loading a model here.
  if (/^(cross|same)-site$/.test(request.headers.get("sec-fetch-site") ?? ""))
    return new Response(null, { status: 403 });
  after(warmUp);
  return new Response(null, { status: 204 });
}

export async function POST(request: Request) {
  try {
    const brief = await readRequest(request);
    // Vercel sets this header itself. Behind another host, a client may be able to fake it.
    const client = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    if (isRateLimited(client)) throw new CueError("rate_limited");
    const { titles } = brief;
    if (!titles) return Response.json(await writeTitles(brief, request.signal));
    return new Response(await writeDetails({ ...brief, titles }, request.signal), {
      headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (!(error instanceof CueError)) console.error("Unexpected failure in /api/generate");
    const code = error instanceof CueError ? error.code : "provider_error";
    const [status, message] = ERRORS[code];
    return Response.json({ error: { code, message } }, { status });
  }
}
