import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { warmUp } from "@/lib/ollama";
import { GET, POST } from "./route";

const after = vi.hoisted(() => vi.fn());
vi.mock("next/server", () => ({ after }));

const KEY = "test-key-not-real";
const kit = { titles: ["One", "Two", "Three", "Four", "Five"] };
const detail = {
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
const complete = (content: unknown) =>
  reply({ message: { content: typeof content === "string" ? content : JSON.stringify(content) } });

beforeEach(() => {
  vi.stubGlobal("fetch", provider);
  vi.stubEnv("CUE_API_KEY", "");
  vi.stubEnv("OLLAMA_URL", "");
  vi.stubEnv("OLLAMA_MODEL", "");
});
afterEach(() => {
  provider.mockReset();
  logged.mockClear();
  vi.unstubAllEnvs();
});

describe("GET /api/generate", () => {
  const visit = (site: string) =>
    GET(new Request("http://localhost/api/generate", { headers: { "sec-fetch-site": site } }));

  it("loads the model for Cue's own page but not for another website", async () => {
    expect((await visit("cross-site")).status).toBe(403);
    expect(after).not.toHaveBeenCalled();
    expect((await visit("same-origin")).status).toBe(204);
    expect(after).toHaveBeenCalledOnce();
  });

  it("shares one request between everyone who asks at once", async () => {
    reply({});
    await Promise.all([warmUp(), warmUp(), warmUp()]);
    expect(provider).toHaveBeenCalledOnce();
  });
});

describe("POST /api/generate", () => {
  it("asks the local model for titles and sends the brief as data", async () => {
    complete(kit);
    const response = await send(brief);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(kit);

    const [url, init] = provider.mock.calls[0];
    const sent = JSON.parse(init!.body as string);
    expect(url).toBe("http://127.0.0.1:11434/api/chat");
    expect(init!.headers).not.toHaveProperty("Authorization");
    expect(sent.format.required).toEqual(["titles"]);
    expect(sent.messages[0].content).not.toContain(brief.topic);
    expect(JSON.parse(sent.messages[1].content)).toEqual(brief);
  });

  describe("descriptions", () => {
    const titles = ["Signal From Home", "Day 400"];
    /** Ollama's stream, cut into small pieces that ignore where lines and items end. */
    const stream = (content: string) => {
      const line = (text: string) => `${JSON.stringify({ message: { content: text } })}\n`;
      const body = (content.match(/[^]{1,7}/g) ?? []).map(line).join("");
      const pieces = body.match(/[^]{1,50}/g) ?? [];
      const bytes = new TextEncoder();
      provider.mockResolvedValueOnce(
        new Response(
          new ReadableStream({
            start(controller) {
              for (const piece of pieces) controller.enqueue(bytes.encode(piece));
              controller.close();
            },
          }),
        ),
      );
    };

    const other = { description: "Another.", hashtags: detail.hashtags.map((tag) => `${tag}2`) };

    it("doesn't accept the same hashtags for two titles", async () => {
      stream(JSON.stringify({ details: [detail, { ...detail, description: "Another." }] }));
      expect(await (await send({ ...brief, titles })).text()).toBe(`${JSON.stringify(detail)}\nnull\n`);
    });

    it("sends one line for each title, in order", async () => {
      stream(JSON.stringify({ details: [detail, other] }));
      const lines = (await (await send({ ...brief, titles })).text()).trim().split("\n");
      expect(lines.map((line) => JSON.parse(line))).toEqual([detail, other]);
      const sent = JSON.parse(provider.mock.calls[0][1]!.body as string);
      expect(sent.format.properties.details.maxItems).toBe(2);
      expect(JSON.parse(sent.messages[1].content)).toEqual({ ...brief, titles });
    });

    it("marks one that broke the rules and keeps its place", async () => {
      stream(JSON.stringify({ details: [{ description: "No tags.", hashtags: ["#A"] }, detail] }));
      expect(await (await send({ ...brief, titles })).text()).toBe(`null\n${JSON.stringify(detail)}\n`);
    });

    it("stops a model that writes on forever", async () => {
      stream(`{"details": [${JSON.stringify(detail)},${" ".repeat(400)}${JSON.stringify(detail)}]}`);
      expect(await (await send({ ...brief, titles })).text()).toBe(`${JSON.stringify(detail)}\n`);
    });

    it("reports a failure before anything is written", async () => {
      reply({ error: "x" }, 402);
      const response = await send({ ...brief, titles });
      expect((await response.json()).error.code).toBe("quota_reached");
    });
  });

  it("uses Ollama's own servers when there is a key", async () => {
    vi.stubEnv("CUE_API_KEY", KEY);
    complete(kit);
    await send(brief);
    const [url, init] = provider.mock.calls[0];
    expect(url).toBe("https://ollama.com/api/chat");
    expect(init!.headers).toHaveProperty("Authorization", `Bearer ${KEY}`);
  });

  it("tries once more when the model breaks the rules", async () => {
    complete({ titles: ["One"] });
    complete(kit);
    expect(await (await send(brief)).json()).toEqual(kit);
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

  it("says so when Ollama isn't running", async () => {
    provider.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect((await (await send(brief)).json()).error.code).toBe("misconfigured");
  });

  it.each([
    [401, "misconfigured"],
    [402, "quota_reached"],
    [404, "misconfigured"],
    [408, "timeout"],
    [429, "rate_limited"],
    [500, "provider_error"],
    [504, "timeout"],
  ])("maps provider %i to %s and hides the detail", async (status, expected) => {
    reply({ error: `secret detail ${KEY}` }, status);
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

  it.each([
    ["an empty answer", ""],
    ["prose", "Here are some ideas!"],
    ["too few titles", { titles: ["One"] }],
  ])("never reports success for %s, twice", async (_, content) => {
    complete(content);
    complete(content);
    const response = await send(brief);
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("invalid_output");
    expect(provider).toHaveBeenCalledTimes(2);
  });

  it("separates timeouts from network failures", async () => {
    vi.stubEnv("CUE_API_KEY", KEY);
    provider.mockRejectedValueOnce(new DOMException("late", "TimeoutError"));
    expect((await send(brief)).status).toBe(504);
    provider.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect((await send(brief)).status).toBe(502);
  });

  it("limits repeat requests from one client", async () => {
    for (let i = 0; i < 20; i++) {
      complete(kit);
      expect((await send(brief, "busy")).status).toBe(200);
    }
    expect((await send(brief, "busy")).status).toBe(429);
    expect(provider).toHaveBeenCalledTimes(20);
  });
});
