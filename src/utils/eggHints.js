// Два режима подсказки яйца: подписи Тиана (`current`, по умолчанию) и шкала
// оценок владельца (`rating`, после клика по логотипу в шапке — слово владельца
// 30.11.2026: «по умолчанию был от тиана, а при переключении мой»).

import { RARITY_META } from "./rarity.js";

export const EGG_HINT_MODES = {
  current: "current",
  rating: "rating",
};

// Текст владельца построчно: 3 и ниже, 4, 5, 6, 7, 8, 9, 10.
// В подсказке конкретной игры показывается только её строка — без соседних
// баллов и без общей оговорки (правка владельца 30.11.2026 18:17).
const LOW = "3 и ниже — Плохо по ряду причин.";

export const RATING_LINES = {
  1: LOW,
  2: LOW,
  3: LOW,
  4: "4 — Обычно просто скучные и не хочется переигрывать.",
  5: "5 — Всё ещё хорошая оценка. Костяк игры рабочий, больших минусов не замечено. Возможно есть сильные недочёты в некоторых аспектах или не хватает реиграбельности.",
  6: "6 — Крепкий середнячок. Игра может понравиться, а может не зайти.",
  7: "7 — Хорошая игра. Рекомендуется к покупке.",
  8: "8 — Отличная игра в своём поджанре. Покупать и не думать.",
  9: "9 — Близка к идеалу, но есть свои небольшие минусы или я не наиграл достаточно времени для готовности поставить десять баллов.",
  10: "10 — Одна из лучших игр в своём поджанре. Легенда рогаликов.",
};

// Запасной текст, когда у яйца нет конкретной оценки (например, легенда
// фильтра): диапазон уровня, как в исходном тексте владельца.
export const RATING_EGG_DESCRIPTIONS = {
  broken: LOW,
  common: RATING_LINES[4],
  normal: `${RATING_LINES[5]}\n${RATING_LINES[6]}`,
  rare: `${RATING_LINES[7]}\n${RATING_LINES[8]}`,
  epic: RATING_LINES[9],
  perfect: RATING_LINES[10],
  legendary: RATING_LINES[10],
  mythic: RATING_LINES[10],
};

/** Строка шкалы для конкретной оценки; пустая строка, если оценки нет. */
export function ratingHint(rating) {
  const n = Math.round(Number(rating));
  if (!Number.isFinite(n) || n < 1) return "";
  return RATING_LINES[Math.min(10, n)] || "";
}

/** Подпись для подсказки яйца в выбранном режиме. */
export function eggHint(rarity, mode = EGG_HINT_MODES.current, rating = null) {
  const key = RARITY_META[rarity] ? rarity : "common";
  if (mode === EGG_HINT_MODES.rating) {
    // У игры есть своя оценка — только она. Нет оценки (легенда фильтра) —
    // диапазон уровня, чтобы подсказка не оставалась пустой.
    const exact = ratingHint(rating);
    return exact || RATING_EGG_DESCRIPTIONS[key];
  }
  return RARITY_META[key].desc;
}
