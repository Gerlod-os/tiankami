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

export function TwitchHeaderWidget() {
  const [status, setStatus] = useState(null);

  // Известный ответ подставляем до отрисовки: при переходе между страницами
  // плашка не мигает «Twitch → LIVE».
  useLayoutEffect(() => {
    const s = liveStatus();
    if (s) setStatus(s);
    return subscribeLive(setStatus);
  }, []);

  useEffect(() => {
    let alive = true;
    // Проверяем сразу, а не после загрузки страницы: плашка «LIVE» нужна
    // в первом экране, ради неё и терпели задержку в 12 секунд
    // (замечание владельца 30.11.2026). Запрос один на оба виджета —
    // второй берёт готовый ответ (utils/twitchLive.js).
    refreshLive().then((s) => {
      if (alive && s) setStatus(s);
    });
    // Дальше — раз в пять минут, плюс сразу при возврате на вкладку:
    // в фоновой вкладке таймеры браузер душит.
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

  const live = status?.live;
  return (
    <a
      href={BRAND.links.twitch}
      target="_blank"
      rel="noopener noreferrer"
      className="chip min-h-8 border border-white/10 bg-white/5 transition hover:border-pastel-purple/50 hover:shadow-glow-purple"
      title={live ? `В эфире: ${formatUptime(status?.text || "")}` : "Канал на Twitch"}
    >
      <FaTwitch className="text-pastel-purple" />
      <span
        className={
          "h-2 w-2 rounded-full " +
          (live ? "bg-red-400 animate-pulseSoft" : "bg-ink-faint")
        }
      />
      <span className={live ? "text-red-300" : "text-ink-dim"}>
        {status == null ? "Twitch" : live ? "LIVE" : "offline"}
      </span>
    </a>
  );
}
