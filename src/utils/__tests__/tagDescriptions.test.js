import { describe, test, expect } from "vitest";
import { tagDescription } from "../tagDescriptions";
import games from "../../data/games.json";

describe("tagDescription", () => {
  test("возвращает текст из заметки колонки «Особенности»", () => {
    expect(tagDescription("RogueLIKE")).toBe(
      "В игре отсутствует вертикальная (прямое усиление персонажа) метапрогрессия."
    );
  });

  test("находит тег независимо от регистра и пробелов", () => {
    expect(tagDescription(" Сочетание рас ")).toBe(tagDescription("Сочетание Рас"));
  });

  test("нет описания — пустая строка", () => {
    expect(tagDescription("Такого тега нет")).toBe("");
  });

  test("все теги из данных имеют описание", () => {
    // В данных есть варианты регистра («ПУШКИ», «трэйты»), поэтому считаем
    // уникальные ключи без учёта регистра, а не написания.
    const keys = new Set();
    games.forEach((g) =>
      String(g.features || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((t) => keys.add(t.toLowerCase()))
    );
    const covered = [...keys].filter((t) => tagDescription(t));
    expect(covered.length).toBe(keys.size);
    expect(keys.size).toBe(251);
  });
});
