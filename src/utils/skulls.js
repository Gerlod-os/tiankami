// Черепы сложности: число и оформление ступени. Пороги не менялись.
// Четвёртая итерация: три фиксированных слота, цвет по ступени, без пульсации.
export function skullCount(c) {
  return c >= 8 ? 3 : c >= 5 ? 2 : c >= 1 ? 1 : 0;
}

export function skullTier(c) {
  if (c >= 8) return { key: "high", label: "Хардкор" };
  if (c >= 5) return { key: "mid", label: "Средне" };
  return { key: "low", label: "Лёгкие" };
}

export function skullHint(c) {
  return `Сложность: ${c}/10 — ${skullTier(c).label}`;
}
