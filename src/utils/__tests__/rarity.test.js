import { describe, test, expect } from "vitest";
import { computeRarities } from "../rarity.js";
import { recommendSimilar, moodOf } from "../recommend.js";

const G = (slug, title, rating, hours, extra = {}) => ({
  slug,
  title,
  rating: String(rating),
  hours: String(hours),
  genre: "",
  features: "",
  setting: "",
  ...extra,
});

const collections = [
  {
    name: "ЗОЛОТОЙ СПИСОК",
    games: [{ name: "Hades", rank: "" }],
  },
];

describe("computeRarities", () => {
  const games = [
    G("mc", "Monster Train", 9, 50),
    G("brotato", "Brotato", 7, 20),
    G("six", "Шестёрка", 6, 8),
    G("five", "Пятёрка", 5, 4),
    G("weak", "Слабая игра", 4, 3),
    G("bad", "Плохая игра", 2, 2),
  ];
  const { bySlug } = computeRarities(games, collections);

  // 11 игр с оценкой 10: десять уходят в мифики, одна остаётся золотой.
  const rated10 = Array.from({ length: 11 }, (_, i) =>
    G(`t${i}`, `Игра ${String(i).padStart(2, "0")}`, 10, (i + 1) * 10)
  );

  test("mythic — ровно топ-10 по часам среди 10/10", () => {
    const { bySlug: b, mythicSlugs } = computeRarities(rated10, []);
    expect(mythicSlugs.size).toBe(10);
    expect(b["t0"]).toBe("perfect");
    expect(b["t10"]).toBe("mythic");
  });

  test("при равных часах порядок по названию", () => {
    const tied = Array.from({ length: 11 }, (_, i) =>
      G(`t${i}`, `Game ${String.fromCharCode(65 + i)}`, 10, 5)
    );
    const { mythicSlugs } = computeRarities(tied, []);
    expect(mythicSlugs.size).toBe(10);
    expect(mythicSlugs.has("t0")).toBe(true);
    expect(mythicSlugs.has("t10")).toBe(false);
  });

  test("legendary — золотой список с оценкой 10 не зависит от оценки", () => {
    const withGold = [G("gold", "Hades", 10, 1), ...rated10];
    const { bySlug: b } = computeRarities(withGold, collections);
    expect(b["gold"]).toBe("legendary");
  });

  test("perfect — 10/10 вне топ-10 и не из золотого списка", () => {
    const { bySlug: b } = computeRarities(rated10, []);
    expect(b["t0"]).toBe("perfect");
  });

  test("золотой список с оценкой ниже 10 остаётся legendary", () => {
    const { bySlug: b } = computeRarities([G("h2", "Hades", 8, 5)], collections);
    expect(b["h2"]).toBe("legendary");
  });

  test("epic при оценке >= 9", () => {
    expect(bySlug["mc"]).toBe("epic");
  });
  test("rare при оценке >= 7", () => {
    expect(bySlug["brotato"]).toBe("rare");
  });
  test("normal — белое яйцо за 5–6", () => {
    expect(bySlug["six"]).toBe("normal");
    expect(bySlug["five"]).toBe("normal");
  });
  test("common — только оценка 4", () => {
    expect(bySlug["weak"]).toBe("common");
  });
  test("broken — разбитое яйцо за оценку 1–3", () => {
    expect(bySlug["bad"]).toBe("broken");
    expect(computeRarities([G("x", "X", 1, 0)], [])["bySlug"]["x"]).toBe("broken");
    expect(computeRarities([G("x", "X", 3, 0)], [])["bySlug"]["x"]).toBe("broken");
  });
});

describe("recommendSimilar", () => {
  const cur = G("cur", "Текущая", 8, 10, {
    genre: "Экшен, Метроидвания",
    features: "Пиксельарт, Сложная",
    setting: "Тёмное фэнтези",
  });
  const games = [
    cur,
    G("a", "A", 9, 10, { genre: "Экшен, Метроидвания", features: "Пиксельарт, Сложная" }),
    G("b", "B", 9, 10, { genre: "Экшен", features: "Пиксельарт" }),
    G("c", "C", 10, 10, { genre: "Карточный", features: "Спокойная" }),
  ];

  test("особенности весят больше жанра", () => {
    const rec = recommendSimilar(cur, games, 2);
    expect(rec[0].slug).toBe("a");
  });
  test("не рекомендует саму себя и режет до n", () => {
    const rec = recommendSimilar(cur, games, 2);
    expect(rec).toHaveLength(2);
    expect(rec.every((g) => g.slug !== "cur")).toBe(true);
  });
  test("несовпадающие не попадают", () => {
    const rec = recommendSimilar(cur, games, 4);
    expect(rec.map((g) => g.slug)).not.toContain("c");
  });
});

describe("moodOf (5 настроений)", () => {
  test("hardcore при сложности 9-10", () => {
    expect(moodOf(G("x", "X", 9, 150, { complexity: "9" })).key).toBe("hardcore");
  });
  test("mindfuck при сложности 8 или 100+ часов", () => {
    expect(moodOf(G("x", "X", 9, 150, { complexity: "8" })).key).toBe("mindfuck");
    expect(moodOf(G("x", "X", 7, 150, { complexity: "5" })).key).toBe("mindfuck");
  });
  test("intense для экшенов", () => {
    expect(moodOf(G("x", "X", 8, 10, { genre: "Экшен", complexity: "6" })).key).toBe("intense");
  });
  test("chill для карточных/автобатлеров", () => {
    expect(moodOf(G("x", "X", 7, 10, { genre: "Карточный", complexity: "3" })).key).toBe("chill");
  });
  test("casual для простых", () => {
    expect(moodOf(G("x", "X", 6, 10, { genre: "Аркада", complexity: "4" })).key).toBe("casual");
  });
});
