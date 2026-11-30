// Догрузка каталога без страниц: видимая порция карточек и шаг прокрутки.
// Чистые функции, чтобы проверить отсутствие дублей тестом без браузера.

export function visibleSlice(list, count) {
  const items = Array.isArray(list) ? list : [];
  const n = Number(count);
  const safe = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  return items.slice(0, safe);
}

export function nextVisible(count, total, step = 24) {
  const t = Math.max(0, Number(total) || 0);
  const s = Math.max(1, Number(step) || 24);
  const c = Math.max(0, Number(count) || 0);
  return Math.min(t, c + s);
}
