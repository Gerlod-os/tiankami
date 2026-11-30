import { describe, expect, test } from "vitest";
import { statusDescription } from "../statusDescriptions.js";

describe("statusDescription", () => {
  test("все пять статусов из данных имеют текст", () => {
    for (const status of [
      "Пройдено",
      "Обзор",
      "Дропнуто",
      "Жду релиза",
      "В процессе",
    ]) {
      expect(statusDescription(status)).not.toBe("");
    }
  });

  test("тексты из сообщения владельца без опечаток", () => {
    expect(statusDescription("На холде")).toContain("прохождение на паузе");
    expect(statusDescription("Хочу поиграть")).toContain("ещё не играл");
    expect(statusDescription("Не выйдет")).toContain("никогда не релизнется");
  });

  test("неизвестный статус остаётся без подсказки", () => {
    expect(statusDescription("")).toBe("");
    expect(statusDescription("Играю")).toBe("");
  });
});
