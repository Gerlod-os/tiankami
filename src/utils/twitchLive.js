// Один источник правды про эфир: его читают и виджет в шапке, и плашка на
// «Расписании». Проверка не чаще раза в 5 минут, ответ переживает переходы
// между страницами — поэтому плашка не пропадает и не мигает при каждом
// переходе (слово владельца 30.11.2026).
import { BRAND } from "../config/branding";
import { safeGet, safeSet } from "./storage";

// v2: сменился источник и формат аптайма (ivr.fi, createdAt). Старый ключ
// держал «0 minutes» и перекрывал свежий ответ до пяти минут.
const KEY = "tiankami_twitch_status_v2";
export const LIVE_TTL = 5 * 60 * 1000; // 5 минут

let known = null; // последний ответ за эту сессию
let inflight = null; // запрос уже в пути — второй не начинаем
const listeners = new Set();

function fromCache() {
  const cached = safeGet(KEY);
  return cached && Date.now() - cached.ts < LIVE_TTL ? cached : null;
}

/** Разбор ответа api.ivr.fi: stream есть — эфир, null — нет. */
function parseIvr(json) {
  const user = Array.isArray(json) ? json[0] : null;
  const stream = user && user.stream;
  if (!stream) return { live: false, text: "" };
  // ivr.fi кладёт начало эфира в createdAt (поля startedAt в ответе нет).
  const started = stream.createdAt ? Date.parse(stream.createdAt) : 0;
  const mins = started ? Math.max(0, Math.round((Date.now() - started) / 60000)) : 0;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  // Тот же вид строки, что у decapi: formatUptime() ждёт «N hours, M minutes».
  return { live: true, text: h ? `${h} hours, ${m} minutes` : `${m} minutes` };
}

// Встроенный запрос берём ровно один раз и только пока он свежий: иначе
// каждое «обновление» возвращало бы тот же снимок с новым временем, и статус
// замирал бы до перезагрузки (нашёл аудитор 30.11.2026).
let prefetchTaken = false;

function prefetchFresh() {
  if (typeof window === "undefined") return false;
  const at = window.__tkLiveAt;
  return !!at && Date.now() - at < LIVE_TTL;
}

function takePrefetch() {
  if (prefetchTaken || typeof window === "undefined") return null;
  const p = window.__tkLive;
  if (!p) return null;
  prefetchTaken = true;
  return p;
}

/** Ответ встроенного в index.html запроса, если он уже пришёл и свежий. */
function fromPrefetch() {
  const data = typeof window === "undefined" ? undefined : window.__tkLiveData;
  if (!data || !prefetchFresh()) return null;
  return { ts: window.__tkLiveAt, ...parseIvr(data) };
}

/** Что известно сейчас, без сети. На сервере и до первого ответа — null. */
export function liveStatus() {
  // Свежий ответ встроенного запроса важнее кеша: кеш может быть из прошлой
  // версии формата (было «0 minutes» при шести часах эфира).
  if (!known) known = fromPrefetch() || fromCache();
  return known;
}

function publish(next) {
  known = next;
  listeners.forEach((fn) => fn(next));
}

function request() {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      // В index.html запрос стартует вместе с разметкой. Берём его ответ
      // один раз; дальше — обычный запрос, иначе статус не обновится.
      const pre = takePrefetch();
      const data = pre ? await pre : null;
      let next = data ? parseIvr(data) : null;
      if (!next) {
        // ivr.fi не ответил — старый источник, он медленнее.
        const res = await fetch(
          `https://decapi.me/twitch/uptime/${BRAND.twitchLogin}`,
        );
        const text = (await res.text()).trim();
        // Пустой 200 — не эфир (проверка 18.11.2026).
        next = {
          live: text.length > 0 && !/offline|unknown|error/i.test(text),
          text,
        };
      }
      next = { ...next, ts: Date.now() };
      safeSet(KEY, next);
      publish(next);
      return next;
    } catch {
      // Сеть упала — держим прошлый ответ: гасить плашку из-за обрыва нельзя.
      return known;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Проверить, если ответ старше 5 минут. Свежий — не дёргаем сеть. */
export function refreshLive() {
  const current = known || fromCache();
  if (current && Date.now() - current.ts < LIVE_TTL) return Promise.resolve(current);
  return request();
}

export function subscribeLive(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
