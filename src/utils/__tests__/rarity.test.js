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
    G("a", "A", 9, 10, {
      genre: "Экшен, Метроидвания",
      features: "Пиксельарт, Сложная",
      setting: "Тёмное фэнтези",
    }),
    G("b", "B", 9, 10, { genre: "Экшен" }),
    G("c", "C", 10, 10, { genre: "Карточный", features: "Спокойная" }),
  ];

  // Слой «любые две категории» убран (правка владельца 30.11.2026): пары
  // почти всегда содержали жанр, и выдача была на 96% жанровой.
  test("двухкатегорийные совпадения не вытесняют чистые", () => {
    const pair = G("p", "Пара", 9, 10, { genre: "Экшен", setting: "Тёмное фэнтези" });
    const rec = recommendSimilar(cur, [cur, pair, games[2]], 1);
    // «Пара» (жанр+сеттинг, без тегов) не должна попасть — только чистый жанр
    expect(rec.map((g) => g.slug)).toEqual(["b"]);
  });
  test("не рекомендует саму себя и режет до n", () => {
    const rec = recommendSimilar(cur, games, 2);
    expect(rec).toHaveLength(2);
    expect(rec.every((g) => g.slug !== "cur")).toBe(true);
    expect(rec[0].slug).toBe("a");
  });
  test("несовпадающие не попадают", () => {
    const rec = recommendSimilar(cur, games, 4);
    expect(rec.map((g) => g.slug)).not.toContain("c");
  });
  test("полное совпадение жанр/сеттинг/теги идёт раньше двух категорий", () => {
    const base = G("base", "База", 5, 10, {
      genre: "Экшен", setting: "Фэнтези", features: "Пиксельарт",
    });
    const two = G("two", "Две", 5, 10, { genre: "Экшен", features: "Пиксельарт" });
    const full = G("full", "Все три", 5, 10, {
      genre: "Экшен", setting: "Фэнтези", features: "Пиксельарт",
    });
    expect(recommendSimilar(base, [base, two, full], 2)[0].slug).toBe("full");
  });
  test("при нехватке полных совпадений категории подмешиваются поровну", () => {
    const base = G("base", "База", 5, 10, {
      genre: "Экшен", setting: "Фэнтези", features: "Пиксельарт",
    });
    const pool = [
      base,
      G("g", "Жанр", 5, 10, { genre: "Экшен" }),
      G("s", "Сеттинг", 5, 10, { setting: "Фэнтези" }),
      G("t", "Тег", 5, 10, { features: "Пиксельарт" }),
    ];
    expect(new Set(recommendSimilar(base, pool, 3).map((x) => x.slug))).toEqual(
      new Set(["g", "s", "t"]),
    );
  });
  test("редкий тег приоритетнее популярного (слово владельца 30.11.2026)", () => {
    const base = G("base", "База", 5, 10, {
      genre: "Экшен", setting: "Фэнтези",
      features: "РедкийРаз, РедкийДва, ПопулярныйТег",
    });
    const rareSharer = G("rare", "Редкий", 5, 10, { features: "РедкийРаз, РедкийДва" });
    const commonSharer = G("common", "Попул.", 5, 10, { features: "ПопулярныйТег" });
    const pool = [
      base,
      rareSharer,
      commonSharer,
      ...Array.from({ length: 6 }, (_, i) => G("f" + i, "F" + i, 5, 10, { features: "ПопулярныйТег" })),
    ];
    // Оба кандидата — «чистый тег»; у rare совпадение по двум редким тегам,
    // у common — по одному популярному. Редкий должен идти первым.
    const rec = recommendSimilar(base, pool, 2);
    expect(rec[0].slug).toBe("rare");
  });
  test("порядок меняется от прогресса, сложности и оценки", () => {
    const G2 = (slug, rating, progress, complexity) =>
      G(slug, slug, rating, progress, {
        genre: "Экшен", setting: "Фэнтези", features: "Пиксельарт",
        complexity: String(complexity), progress: String(progress),
      });
    const pool = [G2("a", 5, 50, 5), G2("b", 5, 50, 5), G2("c", 5, 50, 5), G2("d", 5, 50, 5)];
    const base = G2("base", 5, 50, 5);
    const byRating = recommendSimilar({ ...base, rating: "8" }, pool, 3).map((x) => x.slug);
    const byProgress = recommendSimilar({ ...base, progress: "100" }, pool, 3).map((x) => x.slug);
    const byComplexity = recommendSimilar({ ...base, complexity: "9" }, pool, 3).map((x) => x.slug);
    expect(new Set([byRating.join(), byProgress.join(), byComplexity.join()]).size).toBeGreaterThan(1);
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
