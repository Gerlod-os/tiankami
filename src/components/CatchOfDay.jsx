import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { useData } from "./DataProvider";
import { MASCOTS } from "../config/mascots";
import { safeGet, safeSet } from "../utils/storage";
import { plural } from "../utils/pluralize";

// Улов дня. Один заброс в сутки на браузер: ключ tiankami_catch_YYYY-MM-DD.
// Дата местная, не UTC: иначе после 21:00 по МСК сутки менялись бы не вовремя.
const todayKey = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `tiankami_catch_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// Поплавок на короткой леске: линия от верха рамки, floats при подсечке
// уходит вниз. Длинную дугу до удочки рисует RodLine рядом.
function Bobber({ dip }) {
  return (
    <svg
      viewBox="0 0 120 160"
      className={"h-40 w-24 transition-transform duration-700 ease-out " + (dip ? "translate-y-6" : "")}
      aria-hidden="true"
    >
      <line x1="60" y1="0" x2="60" y2="92" stroke="#B9B4CF" strokeWidth="2" strokeDasharray="4 4" />
      <ellipse cx="60" cy="104" rx="16" ry="18" fill="#FF2D2D" />
      <ellipse cx="60" cy="104" rx="16" ry="18" fill="url(#bob-shine)" />
      <ellipse cx="60" cy="122" rx="9" ry="7" fill="#FFFFFF" opacity="0.9" />
      <defs>
        <linearGradient id="bob-shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Дуга лески от удочки рыбака к поплавку: раньше пунктир падал вертикально
// из пустоты и ни с чем не стыкался (замечание владельца 30.11.2026).
// overflow visible + выход за viewBox: начало дуги — над удочкой рыбака
// (слева за рамкой), конец — ровно над леской поплавка (леска стоит по
// центру его 96-px рамки, это 112 px от левого края дуги = x 140 при
// масштабе 0.8). Разрыва между дугой и леской больше нет.
function RodLine() {
  return (
    <svg
      viewBox="0 0 80 160"
      className="h-40 w-16 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d="M-40 32 C -8 4, 70 -2, 140 4"
        fill="none"
        stroke="#B9B4CF"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
    </svg>
  );
}

export function CatchOfDay() {
  const { games } = useData();
  const [caught, setCaught] = useState(null);
  const [phase, setPhase] = useState("idle"); // idle | casting | caught
  const [locked, setLocked] = useState(false);
  const [drops, setDrops] = useState([]);
  const [day, setDay] = useState(null);
  const dropId = useRef(0);
  const calm =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // День — отдельным состоянием: иначе после полуночи эффект не перезапускался
  // (он висел на [games]) и кнопка навсегда оставалась «Придти завтра»
  // (замер 18.11.2026: заброс в 23:59:40, через полночь кнопка та же).
  useEffect(() => {
    const sync = () => setDay(todayKey());
    sync();
    const t = setInterval(sync, 60_000);
    return () => clearInterval(t);
  }, []);

  // Улов за сегодня — из хранилища. Только после mount: сервер рисует пустое
  // состояние, иначе разъедется разметка (React #418).
  // Ключа за новый день нет — состояние сбрасываем, заброс снова доступен.
  useEffect(() => {
    if (!day) return;
    const saved = safeGet(day);
    const game = saved?.slug ? games.find((g) => g.slug === saved.slug) : null;
    if (game) {
      setCaught(game);
      setPhase("caught");
      setLocked(true);
      return;
    }
    setCaught(null);
    setPhase("idle");
    setLocked(false);
  }, [day, games]);

  const cast = () => {
    if (phase === "casting" || locked || !games.length) return;
    const finish = () => {
      const game = games[(Math.random() * games.length) | 0];
      setCaught(game);
      setPhase("caught");
      setLocked(true);
      safeSet(todayKey(), { slug: game.slug });
      if (calm) return;
      const burst = Array.from({ length: 18 }, () => ({
        id: dropId.current++,
        x: 50 + (Math.random() - 0.5) * 40,
        y: 46 + Math.random() * 8,
        dx: (Math.random() - 0.5) * 220,
        dy: -60 - Math.random() * 130,
      }));
      setDrops(burst);
      setTimeout(() => setDrops([]), 950);
    };
    if (calm) {
      finish();
      return;
    }
    setPhase("casting");
    setTimeout(finish, 450);
  };

  // Число рогаликов со склонением: «из 471 рогалика», «из 5 рогаликов».
  // Кол-во растёт вместе с каталогом, поэтому форма считается на каждый рендер.
  const rodWord = plural(games.length, "рогалика", "рогаликов", "рогаликов");

  return (
    <section
      className="card relative overflow-hidden border-white/10"
      aria-label="Улов дня"
    >
      {/* Под волнами всегда лежит заливка того же цвета: если на каком-то кадре
          край волны уйдёт выше, снизу не останется голого фона карточки. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-[rgba(36,54,78,0.45)]"
        aria-hidden="true"
      />
      {/* Три слоя волн — тёмно-сланцевые, полупрозрачные: вода читается
          ночной, но не вырывается из тёплой гаммы сайта ярким синим
          (слово владельца 30.11.2026). Блок уходит на 12 px ниже карточки:
          при подъёме (waveBob до -10 px) нижний край всё равно остаётся
          за краем, и фон карточки не выглядывает полоской. */}
      <div
        className="wave-bob pointer-events-none absolute inset-x-0 bottom-[-12px] h-40"
        aria-hidden="true"
      >
        <svg className="wave-l1" viewBox="0 0 1800 100" preserveAspectRatio="none">
          <path d="M0 55 Q150 15 300 55 T600 55 T900 55 T1200 55 T1500 55 T1800 55 V100 H0Z" fill="rgba(36,54,78,0.45)" />
        </svg>
        <svg className="wave-l2" viewBox="0 0 1800 100" preserveAspectRatio="none">
          <path d="M0 65 Q150 35 300 65 T600 65 T900 65 T1200 65 T1500 65 T1800 65 V100 H0Z" fill="rgba(48,72,102,0.35)" />
        </svg>
        <svg className="wave-l3" viewBox="0 0 1800 100" preserveAspectRatio="none">
          {/* Три периода по 600 единиц на ширине 300 %: сдвиг на треть ширины —
              ровно один период, половины кадра совпадают, а края слоя всегда
              за пределами карточки. Прежний путь (300 + 600 + 300) давал разные
              половины — раз в 8 с волна прыгала. */}
          <path d="M0 75 Q150 50 300 75 T600 75 T900 75 T1200 75 T1500 75 T1800 75 V100 H0Z" fill="rgba(48,72,102,0.22)" />
        </svg>
      </div>

      {/* Две зоны: слева текст и кнопка на чистом тёмном фоне, справа — маскот
          на плоту и поплавок. Высота ужата: p-10 → py-8, волны 176 → 160 px,
          правой зоне 220 → 190 px (слово владельца 30.11.2026). */}
      <div className="relative grid items-center gap-6 p-6 md:px-10 md:py-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <h2 className="section-title">
            Улов <span className="section-accent">дня</span>
          </h2>
          <p className="mt-2 text-sm text-ink-dim">
            Не знаешь, во что зайти? Закинь удочку в каталог из {games.length}{" "}
            {rodWord} — вдруг клюнет легенда. Заброс один в день: следующий —
            завтра.
          </p>
          <div className="mt-5">
            {/* Неактивное состояние — приглушённая тёмная кнопка со светло-серым
                текстом: тусклая охра с тёмным текстом читалась тяжело
                (слово владельца 30.11.2026). «Придти» → «Прийти» тоже правка. */}
            {locked ? (
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-btn border border-white/10 bg-night-800/60 px-6 py-3 text-base text-ink-dim"
              >
                Следующий заброс завтра
              </button>
            ) : (
              <button
                type="button"
                onClick={cast}
                disabled={phase === "casting"}
                className="btn-primary !px-6 !py-3 text-base disabled:cursor-not-allowed disabled:opacity-60"
              >
                {phase === "casting" ? "Подсечка!.." : "Поймать случайную игру"}
              </button>
            )}
          </div>
        </div>

        <div
          className="relative flex min-h-[190px] items-end justify-end pb-1"
          aria-live="polite"
        >
          {drops.map((d) => (
            <span
              key={d.id}
              className="splash-drop absolute h-2 w-2 rounded-full bg-pastel-blue"
              style={{
                left: `${d.x}%`,
                top: `${d.y}%`,
                ["--dx"]: `${d.dx}px`,
                ["--dy"]: `${d.dy}px`,
              }}
            />
          ))}

          {/* Пока не поймано — рыбак, дуга лески к поплавку. Всё вместе
              мягко покачивается: леска не отрывается от поплавка.
              При подсечке рыбак качается, поплавок уходит вниз. */}
          {phase !== "caught" && (
            <div className={calm ? "flex items-end" : "animate-floaty flex items-end"}>
              <div
                className={
                  "shrink-0 " +
                  (phase === "casting" && !calm ? "fisher-rock" : "")
                }
              >
                <img
                  src={MASCOTS.fisher}
                  alt="Сайтама-рыбак с удочкой"
                  width={700}
                  height={700}
                  className="w-28 drop-shadow-[0_6px_16px_rgba(0,0,0,.5)]"
                  loading="lazy"
                />
              </div>
              <RodLine />
              <Bobber dip={phase === "casting"} />
            </div>
          )}

          {/* Пойманная игра — единая кликабельная карточка: обложка и подпись
              «Что это за игра?» ведут на страницу игры с одного клика
              (слово владельца 30.11.2026). Прижата к правому краю с отступом
              снизу — на месте поплавка, без пустой полосы справа. */}
          {phase === "caught" && caught && (
            <Link
              to={`/catalog/${caught.slug}`}
              aria-label={`${caught.title} — открыть страницу игры`}
              className="catch-spring card card-hover group flex min-w-0 w-full max-w-sm items-stretch overflow-hidden border-pastel-blue/40 shadow-glow-blue"
            >
              <div className="aspect-[2/1] w-2/3 shrink-0 bg-night-900">
                {caught.image && (
                  <img
                    src={caught.image}
                    alt={`Обложка ${caught.title}`}
                    className="pointer-events-none h-full w-full object-cover"
                  />
                )}
              </div>
              <span className="flex min-w-0 flex-1 items-center justify-center gap-1.5 p-3 text-sm text-pastel-blue transition group-hover:text-ink">
                Что это за игра?
                <FiArrowRight aria-hidden="true" className="shrink-0 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
