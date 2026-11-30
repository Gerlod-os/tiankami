// Рекомендации «Похожие игры» (правки владельца 30.11.2026).
// Слои: ① совпадают жанр И сеттинг И теги; ② если полного набора мало —
// остаток добирается ПОРОВНУ из чистого жанра, чистого сеттинга и чистых тегов.
// Слой «любые две категории» убран: пары почти всегда содержали жанр, и выдача
// была на 96% жанровой (замер 30.11.2026, 40 игр).
// Вес тега — по редкости в каталоге (1/√частоты): совпадение по редкому тегу
// приоритетнее совпадения по популярному (слово владельца 30.11.2026).
// Внутри слоя порядок перемешивается детерминированно от прогресса, сложности
// и оценки текущей игры: на страницах разных игр наборы не повторяются, но
// серверный пререндер и браузер дают одинаковый результат (без Math.random).
import { parseNum } from "./normalize.js";
import { FaFire } from "react-icons/fa";
import { FiCoffee, FiZap, FiLayers, FiTarget } from "react-icons/fi";

const TAG_CAP = 3;

const splitList = (s) =>
  String(s || "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

function intersectSize(a, b) {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n;
}

function seedFrom(...parts) {
  let h = 2166136261;
  for (const ch of parts.join("|")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function randFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function recommendSimilar(game, games, n = 4) {
  const tags = new Set(splitList(game.features));
  const genres = new Set(splitList(game.genre));
  // Сеттинг — тоже список через запятую («Фэнтези, Нечисть»): сравниваем наборами.
  const settings = new Set(splitList(game.setting));

  // Частота тегов по всему каталогу: редкий тег — гораздо более сильный
  // признак похожести, чем популярный (слово владельца 30.11.2026: «если тег
  // редкий, то у него должен быть приоритет по весу»). Вес = 1/√частоты:
  // тег из одной игры весит 1, тег из 100 игр — 0.1.
  const df = new Map();
  for (const g of games) {
    for (const t of new Set(splitList(g.features))) {
      df.set(t, (df.get(t) || 0) + 1);
    }
  }
  const tagWeight = (t) => 1 / Math.sqrt(Math.max(1, df.get(t) || 1));

  // Шкала тегов текущей игры: TAG_CAP самых РЕДКИХ её тегов. Совпадение по
  // редкому тегу даёт основную долю веса, по популярному — почти ничего.
  const ownTags = [...tags]
    .sort((a, b) => tagWeight(b) - tagWeight(a))
    .slice(0, TAG_CAP);
  const ownWeight = ownTags.reduce((s, t) => s + tagWeight(t), 0);

  const rand = randFrom(
    seedFrom(
      game.slug,
      parseNum(game.progress),
      parseNum(game.complexity),
      parseNum(game.rating),
    ),
  );

  const curProgress = parseNum(game.progress);
  const curComplexity = parseNum(game.complexity);
  const curRating = parseNum(game.rating);

  const scored = games
    .filter((g) => g.slug !== game.slug)
    .map((g) => {
      const genreHits = intersectSize(genres, new Set(splitList(g.genre)));
      const settingHits = intersectSize(settings, new Set(splitList(g.setting)));
      const gTags = new Set(splitList(g.features));
      const hasTag = ownTags.some((t) => gTags.has(t));
      const hasGenre = genreHits > 0;
      const hasSetting = settingHits > 0;
      const layers =
        hasGenre && hasSetting && hasTag
          ? 0
          : Number(hasGenre) + Number(hasSetting) + Number(hasTag) === 2
            ? 1
            : 2;
      // Чем ближе прогресс/сложность/оценка — тем выше внутри слоя;
      // маленький шум на этом же слое и даёт разный набор на разных играх.
      const proximity =
        Math.abs(parseNum(g.complexity) - curComplexity) / 10 +
        Math.abs(parseNum(g.rating) - curRating) / 10 +
        Math.abs(parseNum(g.progress) - curProgress) / 100;
      // Доля совпавших тегов — по весу редкости: Σ весов общих тегов из шкалы
      // игры / Σ весов всей шкалы. Редкий тег решает, популярный — фон.
      const tagFrac = ownWeight
        ? ownTags.reduce((s, t) => s + (gTags.has(t) ? tagWeight(t) : 0), 0) /
          ownWeight
        : 0;
      const shared =
        (genres.size ? genreHits / genres.size : 0) +
        (settings.size ? settingHits / settings.size : 0) +
        tagFrac;
      return {
        g,
        layers,
        affinity: shared * 10 - proximity + rand() * 1.5,
        hasGenre,
        hasSetting,
        hasTag,
      };
    })
    .filter((x) => x.layers < 3);

  const byAffinity = (a, b) =>
    b.affinity - a.affinity ||
    (a.g.slug < b.g.slug ? -1 : a.g.slug > b.g.slug ? 1 : 0);

  const picked = scored.filter((x) => x.layers === 0).sort(byAffinity);

  // Остаток добираем ПОРОВНУ из чистого жанра, чистого сеттинга и чистых
  // тегов — как и сказано в правке владельца. Слой «любые две категории»
  // убран: пары почти всегда содержали жанр, и выдача была на 96% жанровой
  // (замер 30.11.2026 на 40 играх: 154 совпадения жанра из 160).
  const pools = {
    genre: scored.filter((x) => x.layers === 2 && x.hasGenre).sort(byAffinity),
    setting: scored.filter((x) => x.layers === 2 && x.hasSetting).sort(byAffinity),
    tags: scored.filter((x) => x.layers === 2 && x.hasTag).sort(byAffinity),
  };
  const order = ["genre", "setting", "tags"];
  let turn = Math.floor(rand() * order.length);
  while (picked.length < n && Object.values(pools).some((p) => p.length)) {
    const key = order[turn % order.length];
    turn += 1;
    if (pools[key].length) picked.push(pools[key].shift());
  }

  return picked.slice(0, n).map((x) => x.g);
}

// Настроение (AI-теги): 5 уровней — chill / intense / mindfuck / casual / hardcore
// Подписи по-русски: владелец 11.11.2026 спросил «что за английские слова».
// Ключи (chill/intense/…) остаются латиницей — они живут в коде и данных.
export const MOODS = {
  chill: { key: "chill", icon: FiCoffee, label: "Спокойно", desc: "расслабляющая" },
  intense: { key: "intense", icon: FiZap, label: "Напряжённо", desc: "напряжённая" },
  mindfuck: { key: "mindfuck", icon: FiLayers, label: "Заморочно", desc: "сложная" },
  casual: { key: "casual", icon: FiTarget, label: "Казуально", desc: "казуальная" },
  hardcore: { key: "hardcore", icon: FaFire, label: "Хардкор", desc: "хардкорная" },
};

export function moodOf(game) {
  const cx = parseNum(game.complexity);
  const h = parseNum(game.hours);
  const text = `${game.genre} ${game.features}`.toLowerCase();
  if (cx >= 9) return MOODS.hardcore;
  if (cx >= 8 || h >= 100) return MOODS.mindfuck;
  if (/экшен|босс|шутер|bullet/.test(text) || cx >= 6) return MOODS.intense;
  if (/автобатлер|карточн|казуал|расслаб/.test(text) || cx <= 3) return MOODS.chill;
  if (cx <= 4) return MOODS.casual;
  return MOODS.chill;
}
