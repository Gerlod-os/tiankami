import { describe, expect, test } from "vitest";
import {
  eggHint,
  ratingHint,
  RATING_EGG_DESCRIPTIONS,
  RATING_LINES,
} from "../eggHints.js";

const LEVELS = [
  "broken",
  "common",
  "normal",
  "rare",
  "epic",
  "perfect",
  "legendary",
  "mythic",
];

describe("eggHint", () => {
  test("текущий режим возвращает подпись редкости", () => {
    expect(eggHint("broken", "current")).toContain("Оценка 1–3");
    expect(eggHint("common", "current")).toContain("Оценка 4");
  });

  test("в режиме оценки у игры показывается только её строка", () => {
    expect(eggHint("rare", "rating", 8)).toBe(RATING_LINES[8]);
    expect(eggHint("rare", "rating", 8)).not.toContain(RATING_LINES[7]);
    expect(eggHint("rare", "rating", 8)).not.toContain("субъектив");
    expect(eggHint("normal", "rating", 5)).toBe(RATING_LINES[5]);
    expect(eggHint("legendary", "rating", "10")).toBe(RATING_LINES[10]);
    expect(eggHint("broken", "rating", 2)).toBe(RATING_LINES[1]);
  });

  test("без оценки показывается диапазон уровня", () => {
    for (const level of LEVELS) {
      expect(eggHint(level, "rating")).toBe(RATING_EGG_DESCRIPTIONS[level]);
    }
    expect(eggHint("normal", "rating")).toContain(RATING_LINES[5]);
    expect(eggHint("normal", "rating")).toContain(RATING_LINES[6]);
  });

  test("неизвестный уровень не роняет подсказку", () => {
    expect(eggHint("unknown", "rating")).toBe(RATING_EGG_DESCRIPTIONS.common);
  });
});

describe("ratingHint", () => {
  test("приводит строку к числу и ограничивает диапазон", () => {
    expect(ratingHint("8")).toBe(RATING_LINES[8]);
    expect(ratingHint(10)).toBe(RATING_LINES[10]);
    expect(ratingHint(12)).toBe(RATING_LINES[10]);
    expect(ratingHint(1)).toBe(RATING_LINES[1]);
  });

  test("пустая или нулевая оценка не даёт строки", () => {
    expect(ratingHint(null)).toBe("");
    expect(ratingHint("")).toBe("");
    expect(ratingHint(0)).toBe("");
  });
});
