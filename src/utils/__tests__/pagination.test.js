import { describe, test, expect } from "vitest";
import { visibleSlice, nextVisible } from "../pagination.js";

const LIST = Array.from({ length: 466 }, (_, i) => i);

describe("догрузка каталога", () => {
  test("первая порция — первые 24 карточки", () => {
    expect(visibleSlice(LIST, 24)).toHaveLength(24);
    expect(visibleSlice(LIST, 24)[0]).toBe(0);
  });

  test("следующая порция продолжает список, а не начинает заново", () => {
    const first = visibleSlice(LIST, 24);
    const second = visibleSlice(LIST, nextVisible(24, LIST.length, 24));
    expect(second).toHaveLength(48);
    expect(second[24]).toBe(24);
    expect(second.slice(0, 24)).toEqual(first);
  });

  test("дублей нет до конца списка", () => {
    const all = visibleSlice(LIST, 466);
    expect(all).toHaveLength(466);
    expect(new Set(all).size).toBe(466);
  });

  test("шаг не выходит за пределы отфильтрованного списка", () => {
    expect(nextVisible(460, 466, 24)).toBe(466);
    expect(visibleSlice(LIST.slice(0, 5), 24)).toHaveLength(5);
  });

  test("сброс после смены фильтра возвращает к первым 24", () => {
    expect(visibleSlice(LIST, 24)).toEqual(LIST.slice(0, 24));
  });
});
