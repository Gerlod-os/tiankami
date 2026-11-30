import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { FiX, FiArrowRight } from "react-icons/fi";
import { GameDetails } from "./GameDetails";

// Быстрый просмотр: панель справа, страница под ней остаётся живой.
// Окно больше не по центру с затемнением — каталог уезжает влево, прокрутка
// и клики по другим карточкам работают, следующая игра открывается в той же
// панели (слово владельца 30.11.2026).
export function GameModal({ game, onClose }) {
  const boxRef = useRef(null);
  const closeRef = useRef(null);
  // onClose у каталога — новая функция на каждый рендер. Держим её в ссылке,
  // иначе эффект перезапускался на каждой догрузке карточек и переводил фокус
  // на крестик, пока человек читает панель.
  const closeFn = useRef(onClose);
  useEffect(() => {
    closeFn.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!game) return undefined;
    const prev = document.activeElement;
    // Сдвиг страницы влево — одним классом на body: правило в index.css читает
    // ту же ширину --peek-w, что и панель, поэтому числа не расходятся.
    document.body.classList.add("peek-open");

    // Верх панели — низ полосы фильтров целиком: и строки поиска, и
    // раскрытой панели фильтров под ней. Пока полоса не упёрлась в шапку,
    // она едет со страницей, и панель живёт в координатах документа: так она
    // двигается без единого пересчёта на прокрутке. Прилипла — панель
    // переходит в fixed и стоит на месте, не наезжая на фильтры (слова
    // владельца 30.11.2026).
    const header = document.querySelector("header");
    const toolbar = document.querySelector("[data-catalog-toolbar]");
    const row = toolbar?.querySelector("[data-catalog-toolbar-row]");
    const above = toolbar?.previousElementSibling || null;
    let stuck = false;
    // Якорь — низ строки поиска. Раскрытые фильтры лежат ниже строки внутри
    // той же полосы: тогда якорем становится низ всей полосы, иначе панель
    // накрыла бы фильтры.
    const filtersOpen = () => !!toolbar?.querySelector("[data-filters-panel]");
    const setStuckTop = () => {
      if (!toolbar) return;
      const anchor = filtersOpen()
        ? toolbar.getBoundingClientRect().bottom
        : (row || toolbar).getBoundingClientRect().bottom;
      document.documentElement.style.setProperty(
        "--peek-stuck",
        `${Math.round(anchor)}px`,
      );
    };
    const pinTop = () => {
      if (!toolbar) {
        // Страницы без липкой полосы (подборка, игра, МИ): якорь — низ шапки,
        // и панель сразу fixed. Раньше здесь оставалась координата окна в
        // правиле для документа — на прокрученной странице панель уезжала
        // выше экрана и её не было видно (нашёл аудитор 30.11.2026).
        const bottom = header?.getBoundingClientRect().bottom ?? 0;
        document.documentElement.style.setProperty("--peek-stuck", `${bottom}px`);
        document.body.classList.add("peek-stuck");
        return;
      }
      const mt = parseFloat(getComputedStyle(toolbar).marginTop) || 0;
      const docTop = above
        ? above.getBoundingClientRect().bottom + window.scrollY + mt
        : toolbar.getBoundingClientRect().top + window.scrollY;
      const anchor = filtersOpen()
        ? docTop + toolbar.offsetHeight
        : docTop + (row?.offsetTop ?? 0) + (row?.offsetHeight ?? toolbar.offsetHeight);
      const limit = Math.max(0, window.innerHeight - 200);
      const top = Math.max(0, Math.min(anchor, limit));
      document.documentElement.style.setProperty("--peek-top", `${top}px`);
      // Раскрыли фильтры при прилипшей полосе — низ полосы уехал вниз,
      // панель едет за ним.
      if (stuck) setStuckTop();
    };
    pinTop();
    // Пересчёт только при смене раскладки, не на прокрутке.
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(pinTop) : null;
    [header, toolbar, row, above].forEach((el) => el && ro?.observe(el));
    // После поворота экрана полоса может отлипнуть — состояние перепроверяем.
    const onResize = () => {
      pinTop();
      syncStuck();
    };
    window.addEventListener("resize", onResize);

    // Липкая полоса: два состояния, между ними переключаемся один раз.
    // На прокрутке только читаем её положение, стили пишем лишь в момент
    // перехода — иначе панель дёргается, как было до 30.11.2026.
    const toolbarStickyTop = toolbar
      ? parseFloat(getComputedStyle(toolbar).top) || 0
      : 0;
    const syncStuck = () => {
      if (!toolbar) return;
      const isStuck =
        toolbar.getBoundingClientRect().top <= toolbarStickyTop + 1;
      if (isStuck === stuck) return;
      stuck = isStuck;
      document.body.classList.toggle("peek-stuck", stuck);
      if (stuck) setStuckTop();
    };
    syncStuck();
    window.addEventListener("scroll", syncStuck, { passive: true });

    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") closeFn.current();
    };
    // Клик по пустому месту закрывает панель. По ссылкам, кнопкам и полям —
    // нет: карточка сама переключит игру, поиск останется рабочим.
    const onDown = (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('[role="dialog"]')) return;
      if (t.closest("a, button, input, select, textarea, label")) return;
      closeFn.current();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", syncStuck);
      ro?.disconnect();
      document.body.classList.remove("peek-open", "peek-stuck");
      document.documentElement.style.removeProperty("--peek-top");
      document.documentElement.style.removeProperty("--peek-stuck");
      prev?.focus?.({ preventScroll: true });
    };
    // Перезапуск только при смене игры: перерисовка родителя не должна
    // трогать сдвиг страницы и фокус.
  }, [game?.slug]);

  if (!game || typeof document === "undefined") return null;

  // Прокрутку страницы НЕ запираем: иначе «дальше скролить» не работает.
  // Слой на весь экран прозрачен для мыши, ловит только сама панель.
  // Слой absolute, а не fixed: пока строка фильтров не прилипла, панель должна
  // ехать вместе с ней в координатах документа. Прилипла — панель сама
  // становится fixed (правило body.peek-stuck в index.css).
  return createPortal(
    <div className="pointer-events-none absolute inset-0 z-50">
      <div
        ref={boxRef}
        role="dialog"
        aria-label={game.title}
        className="peek-panel pointer-events-auto absolute right-0 flex w-full flex-col overflow-hidden rounded-l-card border border-white/10 bg-night-900 shadow-[-24px_0_48px_rgba(0,0,0,0.45)] sm:w-[var(--peek-w)]"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-night-800/70 px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-base font-black leading-tight text-ink">
              {game.title}
            </h2>
            <p className="truncate text-xs text-ink-dim">
              {game.genre}
              {game.setting ? ` · ${game.setting}` : ""}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-btn p-1.5 text-ink-dim transition hover:bg-white/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pastel-pink/70"
            title="Закрыть"
            aria-label="Закрыть"
          >
            <FiX />
          </button>
        </div>

        <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain px-4 pb-3 pt-3">
          <GameDetails game={game} compact onTagClick={onClose} />
        </div>

        {/* pb 46 px = прежние 16 + 30: панель на 30 px выше (слово владельца
            30.11.2026). */}
        <div className="shrink-0 px-4 pb-[46px] pt-1">
          <Link
            to={`/catalog/${game.slug}`}
            onClick={onClose}
            className="btn-primary w-full text-sm"
          >
            Страница игры <FiArrowRight />
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
