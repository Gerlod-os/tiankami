import { useEffect, useLayoutEffect, useState } from "react";
import { FaTwitch } from "react-icons/fa";
import { BRAND } from "../config/branding";
import { formatUptime } from "../utils/date";
import {
  LIVE_TTL,
  liveStatus,
  refreshLive,
  subscribeLive,
} from "../utils/twitchLive";

// Стримерская LIVE-плашка: появляется, когда Тиан в эфире. Проверка общая
// с шапкой (utils/twitchLive.js) — раз в 5 минут, ответ переживает переходы.
export function LiveBanner() {
  const [live, setLive] = useState(null);

  useLayoutEffect(() => {
    const s = liveStatus();
    if (s?.live) setLive(s);
    return subscribeLive((next) => setLive(next?.live ? next : null));
  }, []);

  useEffect(() => {
    let alive = true;
    // Сразу, не откладывая до загрузки: плашка нужна в первом экране.
    refreshLive().then((s) => {
      if (alive && s?.live) setLive(s);
    });
    const timer = setInterval(refreshLive, LIVE_TTL);
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshLive();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!live) return null;
  return (
    <a
      href={BRAND.links.twitch}
      target="_blank"
      rel="noopener noreferrer"
      className="card flex animate-fadeUp items-center gap-3 border-red-400/40 p-3 transition hover:shadow-[0_0_30px_rgba(248,113,113,0.35)]"
      style={{ borderColor: "rgba(248,113,113,0.4)" }}
    >
      <span className="relative flex h-3 w-3">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
        <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
      </span>
      <span className="min-w-0 flex-1 truncate font-display font-extrabold text-ink">
        Тиан В ЭФИРЕ {live.text ? `уже ${formatUptime(live.text)}` : ""} — идём умирать в рогалики!
      </span>
      <span className="btn-primary !px-3 !py-1.5 text-xs">
        <FaTwitch /> Смотреть
      </span>
    </a>
  );
}
