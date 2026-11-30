import { describe, it, expect, vi, beforeEach } from "vitest";

// Заглушки вместо браузера: шапки и полосы фильтров нет, значит верхняя
// граница — 0.
const card = (top, height) => ({
  getBoundingClientRect: () => ({ top, bottom: top + height, height }),
});

describe("keepCardInView", () => {
  let scrollBy;
  let keepCardInView;

  beforeEach(async () => {
    vi.resetModules();
    scrollBy = vi.fn();
    globalThis.window = { innerHeight: 900, scrollBy };
    globalThis.document = { querySelector: () => null };
    ({ keepCardInView } = await import("../keepCardInView"));
  });

  it("не трогает прокрутку, если карточка видна целиком", () => {
    keepCardInView(card(100, 300));
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("подтягивает карточку снизу", () => {
    keepCardInView(card(700, 300));
    expect(scrollBy).toHaveBeenCalledWith({ top: 112, behavior: "smooth" });
  });

  it("опускает карточку, уехавшую выше полосы", () => {
    keepCardInView(card(-50, 300));
    expect(scrollBy).toHaveBeenCalledWith({ top: -62, behavior: "smooth" });
  });

  it("карточку выше свободного места выравнивает по верху", () => {
    keepCardInView(card(40, 950));
    expect(scrollBy).toHaveBeenCalledWith({ top: 28, behavior: "smooth" });
  });

  it("молчит, если карточки нет", () => {
    keepCardInView(null);
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
