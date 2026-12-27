import { CueError, ERRORS } from "@/lib/errors";
import { requestSchema } from "@/lib/kit";
import { generateKit } from "@/lib/openrouter";
import { isRateLimited } from "@/lib/rate-limit";

export const maxDuration = 40;

const MAX_BODY_BYTES = 16_000;

async function readRequest(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES)
    throw new CueError("too_large");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) throw new CueError("too_large");
  try {
    return requestSchema.parse(JSON.parse(text));
  } catch {
    throw new CueError("invalid_request");
  }
}

export async function POST(request: Request) {
  try {
    const brief = await readRequest(request);
    const client = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    if (isRateLimited(client)) throw new CueError("rate_limited");
    return Response.json(await generateKit(brief, request.signal));
  } catch (error) {
    if (!(error instanceof CueError)) console.error("Unexpected failure in /api/generate");
    const code = error instanceof CueError ? error.code : "provider_error";
    const [status, message] = ERRORS[code];
    return Response.json({ error: { code, message } }, { status });
  }
}
