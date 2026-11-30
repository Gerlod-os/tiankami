// Описания тегов из заметки к колонке «Особенности» таблицы.
// В данных встречается другая регистрация («Сочетание Рас»), поэтому ключ
// сравниваем без учёта регистра.
import descriptions from "../data/tag-descriptions.json";

const byLowerKey = new Map(
  Object.entries(descriptions).map(([tag, text]) => [tag.trim().toLowerCase(), text])
);

export function tagDescription(tag) {
  const key = String(tag || "").trim().toLowerCase();
  return byLowerKey.get(key) || "";
}
