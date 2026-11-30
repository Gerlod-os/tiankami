import { memo, useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { FiClock, FiEye, FiStar } from "react-icons/fi";
import { parseNum, hasMI } from "../utils/normalize";
import { statusMeta, ratingColor } from "../utils/statusMeta";
import { RARITY_GLOW } from "../utils/rarity";
import { RarityEgg } from "./RarityEgg";
import { SkullMeter } from "./SkullMeter";
import { StatusHint } from "./StatusHint";
import { MITrophy } from "./MITrophy";
import { Highlight } from "./Highlight";
import { keepCardInView } from "../utils/keepCardInView";

// Единая карточка v4: яйцо редкости — всегда слева от названия, как в каталоге
// (решение владельца 18.10.2026: один вид на всех страницах). Кубок МИ живёт
// под обложкой, над кнопкой «Обзор», а не на обложке.
export const GameCard = memo(function GameCard({
  game,
  onQuickView,
  openSlug = "",
  highlight = "",
  rarity = "common",
  delay = 0,
}) {
  const [broken, setBroken] = useState(false);
  const meta = statusMeta(game.status);
  const rating = parseNum(game.rating);
  const cx = parseNum(game.complexity);

  // Клик по карточке открывает быстрый просмотр, но ссылка остаётся ссылкой:
  // в HTML живёт href (гейт внутренних ссылок и поисковики), а клик перехватываем.
  // Ctrl/Cmd/Shift/средняя кнопка — обычное открытие страницы в новой вкладке.
  // Второй клик по игре, окно которой уже открыто, ведёт на её страницу:
  // окно не перехватывает — действие повторяется, но уже с полным переходом
  // (слово владельца 12.11.2026).
  const quickOpen = useCallback(
    (e) => {
      if (!onQuickView) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (openSlug && openSlug === game.slug) return;
      e.preventDefault();
      onQuickView(game);
      // Панель забирает справа ширину, сетка переставляется с 4 колонок на 3 —
      // карточка уезжает на другое место и может выйти за экран.
      const card = e.currentTarget.closest("article");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => keepCardInView(card));
      });
    },
    [onQuickView, game, openSlug]
  );

  return (
    <article
      // data-slug — чтобы найти карточку после перестановки сетки при
      // открытии быстрого просмотра (utils/keepCardInView.js).
      data-slug={game.slug}
      // delay < 0 — карточка догружена прокруткой, а не пришла с первым
      // экраном: анимацию появления ей не даём, иначе при скролле видно,
      // как она проступает (слово владельца 30.11.2026).
      className={
        "card card-hover group relative flex flex-col" +
        (delay < 0 ? "" : " animate-fadeUp")
      }
      style={{
        animationDelay: `${Math.min(delay, 6) * 0.04}s`,
        ["--glow"]: RARITY_GLOW[rarity] || RARITY_GLOW.common,
      }}
    >
      {/* Подсказки при наведении нет: браузерная плашка «… — быстрый
          просмотр» закрывала обложку и ничего не объясняла (слово владельца
          30.11.2026). Название для скринридера остаётся в aria-label. */}
      <Link
        to={`/catalog/${game.slug}`}
        onClick={quickOpen}
        className="relative block aspect-[2/1] overflow-hidden rounded-t-card bg-night-900"
        aria-label={game.title}
      >
        {!broken && game.image ? (
          <img
            src={game.image}
            alt={`Обложка ${game.title}`}
            width={460}
            height={215}
            loading={delay < 8 ? "eager" : "lazy"}
            fetchPriority={delay < 4 ? "high" : undefined}
            onError={() => setBroken(true)}
            className={"h-full w-full object-cover "}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-night-700 via-night-600 to-night-700 p-3 text-center">
            <svg
              viewBox="0 0 24 24"
              className="h-16 w-16 opacity-30"
              fill="none"
              stroke="#B9B4CF"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M6 9h12a4 4 0 0 1 4 4v3a3 3 0 0 1-3 3h-2l-2-2H9l-2 2H5a3 3 0 0 1-3-3v-3a4 4 0 0 1 4-4Z" />
              <circle cx="7.5" cy="13" r="1" fill="#B9B4CF" />
              <circle cx="16.5" cy="12" r="1" fill="#B9B4CF" />
              <circle cx="18" cy="14" r="1" fill="#B9B4CF" />
            </svg>
            <span className="text-xs text-ink-faint">Нет обложки</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-night-900/90 to-transparent" />
        {rating > 0 && (
          <span className="chip absolute right-2 top-2 border border-white/10 bg-night-900/90">
            <FiStar className={ratingColor(rating)} />
            <span className={ratingColor(rating)}>{rating}/10</span>
          </span>
        )}
        <StatusHint status={game.status} stopClick className={"chip chip-on-art absolute bottom-2 left-2 " + meta.cls}>
          {meta.icon && <meta.icon className="shrink-0" aria-hidden="true" />} {game.status || "—"}
        </StatusHint>
      </Link>

      {/* Граница между обложкой и информацией: тонкая линия плюс мягкое
          свечение вверх, чтобы блоки не сливались (11.11.2026). */}
      <div className="flex flex-1 flex-col gap-1 rounded-b-card border-t border-pastel-pink/25 bg-night-600/60 p-3 shadow-[0_-10px_22px_-14px_rgba(255,182,193,0.8)] sm:p-4">
        <div className="flex min-h-8 items-center gap-2">
          <Link
            to={`/catalog/${game.slug}`}
            onClick={quickOpen}
            className="flex min-h-8 min-w-0 flex-1 items-center gap-2 font-display text-sm font-extrabold text-ink transition hover:text-pastel-pink sm:text-base"
          >
            <RarityEgg rarity={rarity} size={18} rating={game.rating} className="shrink-0" />
            <span className="line-clamp-1">
              <Highlight text={game.title} q={highlight} />
            </span>
          </Link>
          {/* Кубок МИ — справа от названия, у правого края карточки. Раньше он
              стоял отдельной строкой внизу и растягивал карточку (владелец 11.11.2026). */}
          {/* Кубок — вариант 2 (заливной, с бликом), выбран владельцем
              11.11.2026. Кликабельный: ведёт на страницу МИ, подсказка как
              у яйца редкости. */}
          {hasMI(game) && (
            <Link
              to="/mi"
              className="shrink-0 transition duration-200 hover:scale-110"
              aria-label="Участник «Мастер Игорей»"
            >
              <MITrophy size="md" />
            </Link>
          )}
        </div>
        <div className="line-clamp-1 text-xs text-ink-dim">
          <Highlight text={game.genre || "Рогалик"} q={highlight} />
          {game.setting ? ` · ${game.setting}` : ""}
        </div>
        {/* Низ карточки переносится, а не вылезает за край: на телефоне в
            двух колонках часы, черепа и «Обзор» вместе шире карточки — раньше
            кнопку срезало справа (замечено 11.11.2026). */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-1">
          <span className="flex min-w-0 items-center gap-2 text-xs text-ink-faint">
            <span className="flex items-center gap-1 whitespace-nowrap">
              <FiClock /> {parseNum(game.hours) || "—"} ч.
            </span>
            {cx > 0 && <SkullMeter complexity={cx} className="text-sm" />}
          </span>
          {/* «Обзор» ведёт на страницу игры — владелец 11.11.2026 развёл два
              действия: клик по карточке — быстрый просмотр, «Обзор» — страница.
              На телефоне остаётся только иконка: с подписью кнопка не влезает
              в строку и падала на вторую (11.11.2026). */}
          <Link
            to={`/catalog/${game.slug}`}
            className="btn-ghost ml-auto !min-h-8 shrink-0 !px-2.5 !py-1 text-xs"
            title={`Открыть страницу ${game.title}`}
            aria-label={`Открыть страницу ${game.title}`}
          >
            <FiEye /> <span className="hidden sm:inline">Подробнее</span>
          </Link>
        </div>
      </div>
    </article>
  );
});
