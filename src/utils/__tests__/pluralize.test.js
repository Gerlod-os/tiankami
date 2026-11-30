import { describe, expect, test } from "vitest";
import { gamesPassed, gamesWord, plural } from "../pluralize.js";

describe("plural", () => {
  test("one / few / many", () => {
    expect(plural(1, "игра", "игры", "игр")).toBe("игра");
    expect(plural(2, "игра", "игры", "игр")).toBe("игры");
    expect(plural(4, "игра", "игры", "игр")).toBe("игры");
    expect(plural(5, "игра", "игры", "игр")).toBe("игр");
    expect(plural(11, "игра", "игры", "игр")).toBe("игр");
    expect(plural(21, "игра", "игры", "игр")).toBe("игра");
    expect(plural(23, "игра", "игры", "игр")).toBe("игры");
  });
});

describe("gamesWord / gamesPassed", () => {
  test("склоняет «игру»", () => {
    expect(gamesWord(1)).toBe("1 игра");
    expect(gamesWord(4)).toBe("4 игры");
    expect(gamesWord(15)).toBe("15 игр");
    expect(gamesWord(23)).toBe("23 игры");
  });

  test("«прошло» и «прошла»", () => {
    expect(gamesPassed(23)).toBe("23 игры прошло");
    expect(gamesPassed(1)).toBe("1 игра прошла");
    expect(gamesPassed(5)).toBe("5 игр прошло");
  });
});
