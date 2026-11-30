// Русские формы числительных: 1 игра, 2 игры, 5 игр.
// Одна функция на весь сайт, чтобы «1 игр» и «23 игр» больше не появлялись.

export function plural(n, one, few, many) {
  const abs = Math.abs(Math.trunc(Number(n) || 0));
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function gamesWord(n) {
  const v = Math.trunc(Number(n) || 0);
  return `${v} ${plural(v, "игра", "игры", "игр")}`;
}

// «23 игры прошло», «1 игра прошла».
export function gamesPassed(n) {
  const v = Math.trunc(Number(n) || 0);
  const verb = v % 10 === 1 && v % 100 !== 11 ? "прошла" : "прошло";
  return `${gamesWord(v)} ${verb}`;
}
