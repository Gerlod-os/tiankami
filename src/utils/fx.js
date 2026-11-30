import { useEffect, useState } from "react";
import { safeGet, safeSet } from "./storage";

// Общее состояние фоновых частиц: канвас живёт в FxPanel, переключатель —
// в подвале. Один модуль на оба, чтобы не тащить контекст через всё дерево.
const KEY = "tiankami_fx_enabled";
let enabled = true;
let loaded = false;
const listeners = new Set();

function readStored() {
  if (!loaded) {
    loaded = true;
    if (safeGet(KEY) === false) enabled = false;
  }
  return enabled;
}

export function getFxEnabled() {
  return readStored();
}

export function setFxEnabled(next) {
  enabled = Boolean(next);
  loaded = true;
  safeSet(KEY, enabled);
  listeners.forEach((fn) => fn());
}

export function useFxEnabled() {
  const [value, setValue] = useState(true);
  useEffect(() => {
    setValue(readStored());
    const fn = () => setValue(getFxEnabled());
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  return [value, setFxEnabled];
}
