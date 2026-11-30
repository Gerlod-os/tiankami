import { describe, test, expect } from "vitest";
import { skullCount, skullHint, skullTier } from "../skulls";

describe("черепы сложности", () => {
  test("пороги 1/5/8 не изменились", () => {
    expect(skullCount(0)).toBe(0);
    expect(skullCount(1)).toBe(1);
    expect(skullCount(4)).toBe(1);
    expect(skullCount(5)).toBe(2);
    expect(skullCount(7)).toBe(2);
    expect(skullCount(8)).toBe(3);
    expect(skullCount(10)).toBe(3);
  });

  test("три ступени оформления", () => {
    expect(skullTier(4)).toEqual({ key: "low", label: "Лёгкие" });
    expect(skullTier(5)).toEqual({ key: "mid", label: "Средне" });
    expect(skullTier(8)).toEqual({ key: "high", label: "Хардкор" });
  });

  test("подсказка называет точное число и ступень", () => {
    expect(skullHint(4)).toBe("Сложность: 4/10 — Лёгкие");
    expect(skullHint(8)).toBe("Сложность: 8/10 — Хардкор");
  });
});
