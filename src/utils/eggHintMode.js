// Режим подсказки яиц. По умолчанию — подписи Тиана (`RARITY_META.desc`),
// клик по логотипу переключает на шкалу оценок владельца (`RATING_LINES`).
// Хранится в браузере, но первая отрисовка на сервере и в браузере одинаковая —
// иначе статическая сборка расходится с браузером при гидратации (React #418).
// Ключ с суффиксом _v2: старый сохранённый выбор от testing больше не подменяет
// default у владельца и зрителей (слово владельца 30.11.2026).

import { useEffect, useSyncExternalStore } from "react";
import { EGG_HINT_MODES } from "./eggHints.js";

const KEY = "tiankami_egg_hint_mode_v2";
const listeners = new Set();
let mode = EGG_HINT_MODES.current;
let loaded = false;

function emit() {
  for (const listener of listeners) listener();
}

function readStored() {
  if (typeof window === "undefined") return EGG_HINT_MODES.current;
  try {
    const saved = window.localStorage.getItem(KEY);
    return saved === EGG_HINT_MODES.rating
      ? EGG_HINT_MODES.rating
      : EGG_HINT_MODES.current;
  } catch {
    return EGG_HINT_MODES.current;
  }
}

export function setEggHintMode(next) {
  const value =
    next === EGG_HINT_MODES.rating
      ? EGG_HINT_MODES.rating
      : EGG_HINT_MODES.current;
  if (value === mode) return;
  mode = value;
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // Приватный режим: выбор живёт до перезагрузки страницы.
  }
  emit();
}

export function toggleEggHintMode() {
  setEggHintMode(
    mode === EGG_HINT_MODES.rating
      ? EGG_HINT_MODES.current
      : EGG_HINT_MODES.rating,
  );
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => mode;
const getServerSnapshot = () => EGG_HINT_MODES.current;

/** Возвращает текущий режим; после монтирования подтягивает сохранённый выбор. */
export function useEggHintMode() {
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    const saved = readStored();
    if (saved !== mode) {
      mode = saved;
      emit();
    }
  }, []);
  return value;
}
