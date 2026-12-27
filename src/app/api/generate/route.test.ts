import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const KEY = "test-key-not-real";
const kit = {
  titles: ["One", "Two", "Three", "Four", "Five"],
  description: "A quiet film about a signal.",
  hashtags: ["#A", "#B", "#C", "#D", "#E", "#F", "#G", "#H"],
};
const brief = { type: "film", topic: "A lonely astronaut finds a signal", tone: "intriguing" };

const provider = vi.fn<typeof fetch>();
const logged = vi.spyOn(console, "error").mockImplementation(() => {});

let client = 0;
const send = (body: unknown, ip = `client-${client++}`, type = "application/json") =>
  POST(
    new Request("http://localhost/api/generate", {
      method: "POST",
      headers: { "x-forwarded-for": ip, "content-type": type },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const reply = (body: unknown, status = 200) =>
  provider.mockResolvedValueOnce(Response.json(body, { status }));
const complete = (content: string | null, finish_reason = "stop") =>
  reply({ choices: [{ finish_reason, message: { content } }] });

beforeEach(() => {
  vi.stubGlobal("fetch", provider);
  vi.stubEnv("OPENROUTER_API_KEY", KEY);
  vi.stubEnv("OPENROUTER_MODEL", "test/model");
});
afterEach(() => {
  provider.mockReset();
  logged.mockClear();
  vi.unstubAllEnvs();
});

describe("POST /api/generate", () => {
  it("returns a validated kit and sends the brief as data", async () => {
    complete(JSON.stringify(kit));
    const response = await send(brief);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(kit);

    const [url, init] = provider.mock.calls[0];
    const sent = JSON.parse(init!.body as string);
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(sent.model).toBe("test/model");
    expect(sent.max_tokens).toBeGreaterThan(0);
    expect(sent.messages[0].content).not.toContain(brief.topic);
    expect(JSON.parse(sent.messages[1].content)).toEqual(brief);
  });

  it.each([
    ["an empty topic", { ...brief, topic: "" }, 400, "invalid_request"],
    ["malformed JSON", "{nope", 400, "invalid_request"],
    ["an oversized body", { ...brief, extra: "x".repeat(20_000) }, 413, "too_large"],
  ])("rejects %s without calling the provider", async (_, body, status, code) => {
    const response = await send(body);
    expect(response.status).toBe(status);
    expect((await response.json()).error.code).toBe(code);
    expect(provider).not.toHaveBeenCalled();
  });

  it("rejects the simple requests another website could send", async () => {
    expect((await send(brief, "other-site", "text/plain")).status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it("reports a missing key without calling the provider", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    expect((await (await send(brief)).json()).error.code).toBe("misconfigured");
    expect(provider).not.toHaveBeenCalled();
  });

  it.each([
    [400, {}, "misconfigured"],
    [401, {}, "misconfigured"],
    [402, {}, "quota_reached"],
    [402, { limit_source: "openrouter_in_flight_budget" }, "rate_limited"],
    [403, { limit_source: "openrouter_key_limit" }, "quota_reached"],
    [403, { reasons: ["violence"] }, "blocked"],
    [408, {}, "timeout"],
    [429, {}, "rate_limited"],
    [502, {}, "provider_error"],
    [503, {}, "provider_error"],
  ])("maps provider %i %j to %s and hides the detail", async (code, metadata, expected) => {
    reply({ error: { code, message: `secret detail ${KEY}`, metadata } }, code);
    const response = await send(brief);
    const text = await response.text();
    expect(response.ok).toBe(false);
    expect(JSON.parse(text).error.code).toBe(expected);
    expect(text + JSON.stringify(logged.mock.calls)).not.toContain("secret detail");
  });

  it("survives a non-JSON error page", async () => {
    provider.mockResolvedValueOnce(new Response("<html>Bad gateway</html>", { status: 502 }));
    expect((await (await send(brief)).json()).error.code).toBe("provider_error");
  });

  it("catches errors reported inside a 200", async () => {
    reply({ error: { code: 429, message: "slow down" } });
    expect((await (await send(brief)).json()).error.code).toBe("rate_limited");

    reply({
      choices: [
        { finish_reason: "error", error: { code: 502 }, message: { content: JSON.stringify(kit) } },
      ],
    });
    expect((await (await send(brief)).json()).error.code).toBe("provider_error");
  });

  it.each([
    ["empty output that ran out of tokens", null, "length"],
    ["prose", "Here are some ideas!", "stop"],
    ["a kit with too few titles", JSON.stringify({ ...kit, titles: ["One"] }), "stop"],
  ])("never reports success for %s", async (_, content, reason) => {
    complete(content, reason);
    const response = await send(brief);
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("invalid_output");
  });

  it("separates timeouts from network failures", async () => {
    provider.mockRejectedValueOnce(new DOMException("late", "TimeoutError"));
    expect((await send(brief)).status).toBe(504);
    provider.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect((await send(brief)).status).toBe(502);
  });

  it("limits repeat requests from one client", async () => {
    for (let i = 0; i < 10; i++) {
      complete(JSON.stringify(kit));
      expect((await send(brief, "busy")).status).toBe(200);
    }
    expect((await send(brief, "busy")).status).toBe(429);
    expect(provider).toHaveBeenCalledTimes(10);
  });
});
