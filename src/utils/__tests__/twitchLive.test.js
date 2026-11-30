import { describe, it, expect, vi, afterEach } from "vitest";

// Ответ api.ivr.fi: стрим идёт час.
const ivrLive = [
  { stream: { createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString() } },
];

function fakeWindow(patch = {}) {
  globalThis.window = {
    __tkLive: Promise.resolve(ivrLive),
    __tkLiveData: ivrLive,
    __tkLiveAt: Date.now(),
    ...patch,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
  delete globalThis.window;
});

describe("twitchLive", () => {
  it("встроенный ответ отдаётся без сети", async () => {
    fakeWindow();
    globalThis.fetch = vi.fn();
    const { liveStatus } = await import("../twitchLive");
    const s = liveStatus();
    expect(s.live).toBe(true);
    expect(s.text).toMatch(/hour/);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("встроенный ответ берётся один раз, дальше идёт настоящий запрос", async () => {
    fakeWindow();
    globalThis.fetch = vi.fn(async () => ({ text: async () => "" }));
    const { refreshLive } = await import("../twitchLive");

    const first = await refreshLive();
    expect(first.live).toBe(true);

    // Прошло шесть минут: кеш просрочен, стрим кончился.
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 6 * 60 * 1000);

    const second = await refreshLive();
    expect(second.live).toBe(false);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("без встроенного ответа сразу идёт запрос", async () => {
    globalThis.window = {};
    globalThis.fetch = vi.fn(async () => ({
      text: async () => "2 hours, 5 minutes",
    }));
    const { refreshLive } = await import("../twitchLive");
    const s = await refreshLive();
    expect(s.live).toBe(true);
    expect(s.text).toBe("2 hours, 5 minutes");
  });

  it("обрыв сети не гасит прошлый ответ", async () => {
    fakeWindow();
    globalThis.fetch = vi.fn(async () => {
      throw new Error("offline");
    });
    const { refreshLive } = await import("../twitchLive");
    await refreshLive();

    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 6 * 60 * 1000);
    const s = await refreshLive();
    expect(s.live).toBe(true);
  });
});
