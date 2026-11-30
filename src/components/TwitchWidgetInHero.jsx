import { useEffect, useLayoutEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaTwitch } from "react-icons/fa";
import { FiCalendar } from "react-icons/fi";
import { BRAND } from "../config/branding";
import { MASCOTS } from "../config/mascots";
import { formatUptime } from "../utils/date";
import {
  LIVE_TTL,
  liveStatus,
  refreshLive,
  subscribeLive,
} from "../utils/twitchLive";

export function TwitchWidgetInHero() {
  const [status, setStatus] = useState(null);

  // Общий источник с шапкой (utils/twitchLive.js): ответ уже в пути из
  // index.html. Раньше здесь был свой запрос и он ждал события load — из-за
  // этого плашка «В эфире» на главной появлялась с задержкой (слово
  // владельца 30.11.2026).
  useLayoutEffect(() => {
    const s = liveStatus();
    if (s) setStatus(s);
    return subscribeLive(setStatus);
  }, []);

  useEffect(() => {
    let alive = true;
    refreshLive().then((s) => {
      if (alive && s) setStatus(s);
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

  const live = status?.live;
  return (
    <div className="card flex items-center gap-4 p-4">
      <img
        src={MASCOTS.tianAvatar}
        alt="Аватар канала Tiankami"
        width={300}
        height={300}
        className="h-14 w-14 rounded-full border-2 border-pastel-pink object-cover shadow-glow-pink"
        fetchPriority="high"
        loading="eager"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-display text-lg font-extrabold text-ink">
            {BRAND.name}
          </span>
          <span
            className={
              "chip " +
              (live
                ? "bg-red-400/15 text-red-300 border border-red-400/30"
                : "bg-white/10 text-ink-dim border border-white/15")
            }
          >
            {status == null
              ? "…"
              : live
                ? `В эфире${status.text ? ` · ${formatUptime(status.text)}` : ""}`
                : "не в эфире"}
          </span>
        </div>
        <p className="mt-0.5 truncate text-sm text-ink-dim">
          {live ? "Идём умирать в рогалики — залетай!" : "Стримы каждый день · по субботам — Мастер Игорей"}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <a
          className="btn-primary !px-3 !py-1.5 text-sm"
          href={BRAND.links.twitch}
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaTwitch /> Смотреть
        </a>
        <Link className="btn-ghost !px-3 !py-1.5 text-sm" to="/schedule">
          <FiCalendar /> Расписание
        </Link>
      </div>
    </div>
  );
}
