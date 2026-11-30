import { parseNum } from "./normalize";

/**
 * Игры, которые ближе всех подходят под фильтры, когда точных совпадений нет.
 *
 * Счёт игры — сколько условий она выполнила. Раньше выбирался один фильтр,
 * который «мешает больше всех», и из всего его списка брались три игры с
 * лучшей оценкой: в каталоге это всегда были одни и те же три мифика, даже
 * если запрос был про другое (замер 30.11.2026). Теперь наоборот: смотрим на
 * каждую игру и показываем те, что совпали по большему числу условий.
 *
 * Игра без единого совпадения не показывается: «ближайшая» из ничего — это
 * не подсказка, а обман.
 *
 * @param {Array<object>} games   все игры каталога
 * @param {Array<(g: object) => boolean>} checks  активные условия фильтра
 * @param {number} limit          сколько игр показывать
 */
export function pickClosest(games, checks, limit = 3) {
  if (!checks.length) return [];
  const scored = [];
  for (const g of games) {
    let n = 0;
    for (const ok of checks) if (ok(g)) n += 1;
    if (n > 0) scored.push({ g, n });
  }
  scored.sort(
    (a, b) =>
      b.n - a.n ||
      parseNum(b.g.rating) - parseNum(a.g.rating) ||
      parseNum(b.g.hours) - parseNum(a.g.hours),
  );
  return scored.slice(0, limit).map((x) => x.g);
}
