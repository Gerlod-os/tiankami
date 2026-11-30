import { describe, test, expect } from "vitest";
import { pickClosest } from "../closeMatches.js";

const G = (slug, title, rating, extra = {}) => ({
  slug,
  title,
  rating: String(rating),
  hours: "10",
  genre: "",
  features: "",
  setting: "",
  notes: "",
  ...extra,
});

describe("pickClosest", () => {
  // Три мифика каталога: оценка 10, под фильтры не подходят.
  const mythics = [
    G("m1", "Мифик 1", 10),
    G("m2", "Мифик 2", 10),
    G("m3", "Мифик 3", 10),
  ];

  test("мифики не попадают в ближайшие, если не совпали ни по одному условию", () => {
    // Запрос не нашёл ничего, тег нашёл две игры — раньше окно показывало
    // мификов, потому что снимало самый мешающий фильтр целиком.
    const games = [
      ...mythics,
      G("a", "Игра А", 7, { features: "рогалик" }),
      G("b", "Игра Б", 6, { features: "рогалик" }),
    ];
    const checks = [
      (g) => g.title.includes("Зельда"),
      (g) => g.features.includes("рогалик"),
    ];
    expect(pickClosest(games, checks).map((g) => g.slug)).toEqual(["a", "b"]);
  });

  test("порядок — по числу выполненных условий, а не по оценке", () => {
    const games = [
      G("top", "Лучшая по оценке", 10, { features: "рогалик" }),
      G("two", "Совпала дважды", 5, { features: "рогалик", genre: "карты" }),
    ];
    const checks = [
      (g) => g.features.includes("рогалик"),
      (g) => g.genre.includes("карты"),
    ];
    expect(pickClosest(games, checks).map((g) => g.slug)).toEqual(["two", "top"]);
  });

  test("при равном числе совпадений выше идёт оценка", () => {
    const games = [
      G("low", "Низкая", 3, { features: "рогалик" }),
      G("high", "Высокая", 9, { features: "рогалик" }),
    ];
    const checks = [(g) => g.features.includes("рогалик")];
    expect(pickClosest(games, checks).map((g) => g.slug)).toEqual(["high", "low"]);
  });

  test("больше трёх не возвращает", () => {
    const games = Array.from({ length: 6 }, (_, i) =>
      G(`g${i}`, `Игра ${i}`, i, { features: "рогалик" }),
    );
    expect(pickClosest(games, [(g) => g.features.includes("рогалик")])).toHaveLength(3);
  });

  test("без условий ничего не показывает", () => {
    expect(pickClosest(mythics, [])).toEqual([]);
  });
});
