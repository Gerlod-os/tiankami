import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FiSearch,
  FiX,
  FiChevronDown,
  FiFilter,
  FiStar,
  FiCalendar,
  FiArrowDown,
  FiArrowUp,
  FiCheck,
  FiTag,
  FiGlobe,
  FiZap,
  FiPackage,
} from "react-icons/fi";
import { FaSkull } from "react-icons/fa";
import { useData } from "../components/DataProvider";
import { GameCard } from "../components/GameCard";
import { StatusHint } from "../components/StatusHint";
import { GameModal } from "../components/GameModal";
import { RarityEgg } from "../components/RarityEgg";
import { RARITY_RANK } from "../utils/rarity";
import { TagPicker } from "../components/TagPicker";
import { Highlight } from "../components/Highlight";
import {
  getGameMetadata,
  parseNum,
  hasMI,
  featureCounts,
  matchesFeatures,
} from "../utils/normalize";
import { parseRuDate } from "../utils/date";
import { ratingColor } from "../utils/statusMeta";
import { usePageMeta } from "../utils/usePageMeta";
import { MASCOTS } from "../config/mascots";
import { useAnchoredPanel } from "../utils/useAnchoredPanel";
import { visibleSlice, nextVisible } from "../utils/pagination";
import { pickClosest } from "../utils/closeMatches";

const PAGE = 24;

// Параметры для самого первого рендера: пока не прошла гидратация, каталог
// считается без фильтров — ровно так, как его отдаёт пререндер.
const EMPTY_PARAMS = new URLSearchParams();

const EMPTY_PHRASES = [
  "Ничего не найдено, даже крошки нет",
  "Рогалик сбежал из коробки...",
  "Пусто, как после забега в DBD",
  "Здесь мог быть твой рогалик",
  "Тиан ещё не добрался до этих игр",
];

const SORTS = {
  "played-desc": (a, b) =>
    (parseRuDate(b.playedDate)?.getTime() || 0) -
    (parseRuDate(a.playedDate)?.getTime() || 0),
  "hours-desc": (a, b) => parseNum(b.hours) - parseNum(a.hours),
  "release-desc": (a, b) =>
    (parseRuDate(b.releaseDate)?.getTime() || 0) -
    (parseRuDate(a.releaseDate)?.getTime() || 0),
  "progress-desc": (a, b) => parseNum(b.progress) - parseNum(a.progress),
  title: (a, b) => a.title.localeCompare(b.title, "ru"),
};

function Chip({ active, onClick, children, title, disabled, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={
        // В панели фильтров чипсы компактнее обычных: их десятки, и крупные
        // кнопки раздували панель до 476 px (замечание владельца 13.11.2026).
        // Текст — обычные 12 px: на 11 px читалось мелко (правка 13.11.2026).
        "chip border px-2.5 py-1.5 text-xs leading-tight transition duration-200 disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5 sm:py-1 " +
        className +
        " " +
        (active
          ? "border-transparent bg-gradient-to-r from-pastel-pink to-pastel-purple font-extrabold text-night-900 shadow-glow-pink"
          : "border-white/10 bg-white/5 text-ink-dim hover:border-pastel-purple/40 hover:text-ink")
      }
    >
      {children}
    </button>
  );
}

// Свой список вместо <select>: системный белый список не оформить (MDN <option> —
// оформление зависит от ОС), клавиатура — по паттерну listbox WAI-ARIA APG.
// tall — для верхней строки каталога: там все элементы одной высоты 48 px,
// и «Сначала недавние» не должна проседать рядом с поиском (слово владельца 13.11.2026).
function SelectMenu({
  label,
  value,
  options,
  onChange,
  icon: Icon,
  wrapClass = "",
  btnClass = "!w-auto",
  tall = false,
}) {
  const uid = useId().replace(/:/g, "");
  // Список рендерится порталом: панель фильтров прокручивается и обрезает
  // absolute-потомков (список годов из 18 пунктов терял последние).
  const { open, setOpen, pos, btnRef, panelRef } = useAnchoredPanel({ width: 224 });
  const [active, setActive] = useState(0);
  const current = options.find((o) => o.v === value) || options[0];

  // Фокус — на сам список (panelRef), чтобы работали стрелки и Enter.
  // Зависимость от pos обязательна: портал появляется только когда посчитана
  // позиция, и до этого panelRef.current ещё null (замер 13.11.2026).
  useEffect(() => {
    if (open && pos) panelRef.current?.focus();
  }, [open, pos, panelRef]);

  const choose = (v) => {
    onChange(v);
    setOpen(false);
    btnRef.current?.focus();
  };

  const onListKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(options[active].v);
    }
  };

  return (
    <span className={"relative inline-block shrink-0 " + wrapClass}>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => {
          setOpen((o) => !o);
          setActive(Math.max(0, options.findIndex((o) => o.v === value)));
        }}
        className={
          // В верхней строке шрифт как у «Фильтров» (14 px): «Сначала недавние»
          // не должна выглядеть мельче соседей (слово владельца 13.11.2026).
          "input flex items-center gap-2 pl-3 pr-8 font-semibold " +
          (tall ? "!h-12 !py-2 text-sm " : "!h-11 !py-1.5 text-xs sm:!h-10 ") +
          btnClass
        }
      >
        {Icon && <Icon className="shrink-0 text-pastel-purple" />}
        <span className="min-w-0 truncate">
          {/* На телефоне длинная подпись не влезает рядом с «Фильтрами»:
              «Сначала недавние» обрезалось до «Сначала недавн…». Короткий
              вариант — только для узкого экрана, в списке текст полный. */}
          {current?.short ? (
            <>
              <span className="sm:hidden">{current.short}</span>
              <span className="hidden sm:inline">{current.l}</span>
            </>
          ) : (
            current?.l
          )}
        </span>
        <FiChevronDown
          className={
            "pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-pastel-purple transition " +
            (open ? "rotate-180" : "")
          }
        />
      </button>
      {open &&
        pos &&
        createPortal(
          <ul
            ref={panelRef}
            role="listbox"
            aria-label={label}
            tabIndex={-1}
            aria-activedescendant={`${uid}-opt-${active}`}
            onKeyDown={onListKey}
            data-filter-popup
            style={{
              left: pos.left,
              width: pos.width,
              top: pos.top,
              bottom: pos.bottom,
              maxHeight: pos.maxHeight,
            }}
            className="fixed z-[60] overflow-y-auto rounded-btn border border-white/10 bg-night-700 p-1 shadow-card focus:outline-none"
          >
            {options.map((o, i) => (
              <li
                key={o.v}
                id={`${uid}-opt-${i}`}
                role="option"
                aria-selected={o.v === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o.v)}
                className={
                  "flex cursor-pointer items-center justify-between gap-2 rounded-btn px-3 py-2 " +
                  (tall ? "text-sm" : "text-xs") +
                  " " +
                  (i === active ? "bg-white/10 text-ink" : "text-ink-dim")
                }
              >
                <span>{o.l}</span>
                {o.v === value && <FiCheck className="shrink-0 text-pastel-pink" />}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </span>
  );
}

export function CatalogPage() {
  const { games, collections, bySlug } = useData();
  // Адрес — единственный источник правды: фильтр, поиск, сортировка и страница
  // живут в ?query. Перезагрузка, «назад» и ссылка в чат дают одно и то же.
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Пререндер отдаёт каталог БЕЗ фильтров. Если открыть адрес вида
  // /catalog/?genre=Шутер, клиент на первом рендере отфильтровал бы список и
  // React ругался на расхождение разметки (ошибка #418, ловилась в консоли
  // 11.11.2026). Поэтому первый рендер считается по пустым параметрам — ровно
  // как в статике, — а настоящие подставляются в layout-эффекте: он срабатывает
  // до отрисовки, так что мигания «весь каталог → отфильтрованный» не видно.
  const [hydrated, setHydrated] = useState(false);
  useLayoutEffect(() => setHydrated(true), []);
  const sp = hydrated ? searchParams : EMPTY_PARAMS;

  const q = sp.get("q") || "";
  const genresSel = useMemo(() => new Set(sp.getAll("genre")), [sp]);
  const tagsSel = useMemo(() => new Set(sp.getAll("tag")), [sp]);
  const status = sp.get("status") || "any";
  const year = sp.get("year") || "any";
  const ratingMin = Number(sp.get("rating")) || 0;
  const complexity = sp.get("complexity") || "any";
  const hours = sp.get("hours") || "any";
  const miOnly = sp.get("mi") === "1";
  const sort = sp.get("sort") || "played-desc";
  // Направление: у дат и чисел по умолчанию «сначала новые/большие», у алфавита — прямой.
  // ?dir= не задан — работает прежнее поведение, старые ссылки не ломаются.
  const dirDefault = sort === "title" ? "asc" : "desc";
  const dirParam = sp.get("dir");
  const dir = dirParam === "asc" || dirParam === "desc" ? dirParam : dirDefault;
  const flip = dir === dirDefault ? 1 : -1;
  const collectionParam = sp.get("collection");

  // Поле поиска держит своё значение, чтобы ввод не ждал навигации;
  // из адреса оно подтягивается при сбросе и кнопке «назад».
  const [qInput, setQInput] = useState(q);
  useEffect(() => setQInput(q), [q]);

  const [dropOpen, setDropOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [modal, setModal] = useState(null);
  // Закрытие панели ничего не скроллит: на экране остаются те игры, которые
  // были видны до закрытия, а не игра из панели (слово владельца 30.11.2026).
  const closePeek = useCallback(() => setModal(null), []);
  const [emptyPhrase, setEmptyPhrase] = useState(EMPTY_PHRASES[0]);
  const searchRef = useRef(null);
  const filtersRef = useRef(null);
  // Таймер закрытия подсказок по blur: без ссылки старый таймер мог закрыть
  // список, открытый уже после повторного фокуса (18.11.2026).
  const blurTimer = useRef(0);
  const MAX_GENRES = 2;
  // Тегов у игры в среднем 2,25 (медиана 2). Фильтр работает по «И», поэтому
  // пять тегов — это уже очень узкая выборка; больше и не нужно.
  const MAX_TAGS = 5;

  // Липкая строка фильтров встаёт под шапку сайта. Высоту шапки меряю, а не
  // угадываю: на телефоне и десктопе она разная, и от неё зависит, не наедет
  // ли строка на меню (11.11.2026).
  const [headerH, setHeaderH] = useState(0);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return undefined;
    const measure = () =>
      setHeaderH(Math.round(header.getBoundingClientRect().height));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  usePageMeta({
    title: "Каталог рогаликов — Tiankami",
    description:
      "Все рогалики стримера Tiankami: мгновенный поиск, фильтры-чипсы по жанру, статусу, оценке, сложности, часам и году.",
  });

  // Собрать новый адрес: ключ со значением null удаляется, пустое и «any» тоже.
  const searchWith = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch)) {
        next.delete(key);
        if (value == null) continue;
        if (Array.isArray(value)) value.forEach((v) => next.append(key, String(v)));
        else if (value !== "" && value !== "any" && value !== 0 && value !== false)
          next.set(key, String(value));
      }
      return next.toString();
    },
    [searchParams],
  );

  const apply = useCallback(
    (patch, replace = false) => {
      const search = searchWith(patch);
      if (search === searchParams.toString()) return;
      setSearchParams(new URLSearchParams(search), { replace });
    },
    [searchWith, searchParams, setSearchParams],
  );

  // «/» — фокус на поиск
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (
        e.key === "/" &&
        tag !== "INPUT" &&
        tag !== "TEXTAREA" &&
        tag !== "SELECT"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Дропдаун поиска закрывается при любом скролле страницы
  useEffect(() => {
    if (!dropOpen) return undefined;
    const on = () => setDropOpen(false);
    window.addEventListener("scroll", on, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", on, true);
  }, [dropOpen]);

  // Сворачивание фильтров: Escape, клик вне (НО НЕ при скролле — фильтр остаётся)
  useEffect(() => {
    if (!filtersOpen) return undefined;
    // Escape сначала закрывает выпадающий список (год, теги), и только
    // следующим нажатием — саму панель. Иначе один Escape схлопывал всё.
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (document.querySelector("[data-filter-popup]")) return;
      setFiltersOpen(false);
    };
    // Закрываем на click, а не на mousedown: панель схлопывается на 310 px, и если
    // это случится до отпускания кнопки, click уйдёт общему предку — карточка
    // не откроется (проверено 18.10.2026). После click переход уже начался.
    const onOutside = (e) => {
      if (filtersRef.current && filtersRef.current.contains(e.target)) return;
      // Панель фильтров теперь отдельная карточка под строкой поиска: без этой
      // проверки клик по чипсу считался «вне» и схлопывал панель.
      if (e.target.closest && e.target.closest("[data-filters-panel]")) return;
      // Выпадающие списки (год, теги) живут порталом в body — они тоже «внутри»
      // фильтров, иначе клик по пункту схлопывал всю панель (замер 13.11.2026).
      if (e.target.closest && e.target.closest("[data-filter-popup]")) return;
      setFiltersOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onOutside);
    };
  }, [filtersOpen]);

  // рандомная фраза пустого состояния — только в браузере (SSR детерминирован)
  useEffect(() => {
    setEmptyPhrase(EMPTY_PHRASES[(Math.random() * EMPTY_PHRASES.length) | 0]);
  }, []);

  const meta = useMemo(() => getGameMetadata(games), [games]);
  const statuses = useMemo(
    () =>
      [...new Set(games.map((g) => g.status).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, "ru"),
      ),
    [games],
  );
  const genreCounts = useMemo(() => {
    const m = new Map();
    games.forEach((g) =>
      String(g.genre)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((x) => m.set(x, (m.get(x) || 0) + 1)),
    );
    return m;
  }, [games]);

  // Теги со счётчиками: 257 штук, редкие — в конце списка.
  const tagItems = useMemo(() => featureCounts(games), [games]);

  const collection = useMemo(() => {
    if (!collectionParam) return null;
    return (
      collections.find(
        (c) => c.name === collectionParam || c.slug === collectionParam,
      ) || null
    );
  }, [collectionParam, collections]);
  const collectionTitles = useMemo(
    () =>
      collection
        ? new Set(collection.games.map((g) => String(g.name).toLowerCase()))
        : null,
    [collection],
  );

  // Один предикат для обычной фильтрации и для подбора «почти подходящих».
  // except — ключ фильтра, который на время проверки пропускаем.
  const matchesGame = useCallback(
    (g, except = "") => {
      if (
        except !== "collection" &&
        collectionTitles &&
        !collectionTitles.has(String(g.title).toLowerCase())
      )
        return false;
      const query = q.trim().toLowerCase();
      if (except !== "q" && query) {
        const hay =
          `${g.title} ${g.genre} ${g.setting} ${g.features} ${g.notes}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (except !== "genre" && genresSel.size) {
        const gset = String(g.genre)
          .split(",")
          .map((s) => s.trim());
        // Жанры — по «И»: игра должна быть в каждом выбранном жанре
        // (слово владельца 13.11.2026, раньше давало объединение).
        if (![...genresSel].every((x) => gset.includes(x))) return false;
      }
      // Теги — по «И»: нужны все выбранные.
      if (!matchesFeatures(g, except === "tag" ? new Set() : tagsSel)) return false;
      if (except !== "status" && status !== "any" && g.status !== status)
        return false;
      if (
        except !== "year" &&
        year !== "any" &&
        !String(g.releaseDate).includes(year)
      )
        return false;
      if (except !== "rating" && parseNum(g.rating) < ratingMin) return false;
      const cx = parseNum(g.complexity);
      if (except !== "complexity" && complexity === "low" && !(cx >= 1 && cx <= 4)) return false;
      if (except !== "complexity" && complexity === "mid" && !(cx >= 5 && cx <= 7)) return false;
      if (except !== "complexity" && complexity === "high" && !(cx >= 8 && cx <= 10)) return false;
      const h = parseNum(g.hours);
      if (except !== "hours" && hours === "lt10" && !(h > 0 && h < 10)) return false;
      if (except !== "hours" && hours === "10-49" && !(h >= 10 && h < 50)) return false;
      if (except !== "hours" && hours === "50-99" && !(h >= 50 && h < 100)) return false;
      if (except !== "hours" && hours === "100+" && !(h >= 100)) return false;
      if (except !== "mi" && miOnly && !hasMI(g)) return false;
      return true;
    },
    [
      collectionTitles,
      q,
      genresSel,
      tagsSel,
      status,
      year,
      ratingMin,
      complexity,
      hours,
      miOnly,
    ],
  );

  const filtered = useMemo(() => {
    const cmp =
      sort === "rating-desc"
        ? (a, b) =>
            (RARITY_RANK[bySlug?.[b.slug]] || 0) -
              (RARITY_RANK[bySlug?.[a.slug]] || 0) ||
            parseNum(b.rating) - parseNum(a.rating) ||
            String(a.slug).localeCompare(String(b.slug))
        : SORTS[sort] || SORTS.title;
    return games.filter((g) => matchesGame(g)).sort((a, b) => flip * cmp(a, b));
  }, [games, matchesGame, sort, flip, bySlug]);

  // Когда фильтры дают ноль, не снимаем их: показываем игры, которые ближе
  // всех подошли под условия. Считается по каждой игре — сколько условий она
  // выполнила (см. utils/closeMatches.js). Прежний выбор «один фильтр долой,
  // три лучших по оценке» всегда выдавал одни и те же мифики.
  const closeMatches = useMemo(() => {
    if (filtered.length) return [];
    const checks = [];
    if (collectionTitles)
      checks.push((g) => collectionTitles.has(String(g.title).toLowerCase()));
    const query = q.trim().toLowerCase();
    if (query)
      checks.push((g) =>
        `${g.title} ${g.genre} ${g.setting} ${g.features} ${g.notes}`
          .toLowerCase()
          .includes(query),
      );
    if (genresSel.size)
      checks.push((g) => {
        const gset = String(g.genre)
          .split(",")
          .map((s) => s.trim());
        return [...genresSel].every((x) => gset.includes(x));
      });
    if (tagsSel.size) checks.push((g) => matchesFeatures(g, tagsSel));
    if (status !== "any") checks.push((g) => g.status === status);
    if (year !== "any")
      checks.push((g) => String(g.releaseDate).includes(year));
    if (ratingMin > 0) checks.push((g) => parseNum(g.rating) >= ratingMin);
    if (complexity !== "any")
      checks.push((g) => {
        const cx = parseNum(g.complexity);
        if (complexity === "low") return cx >= 1 && cx <= 4;
        if (complexity === "mid") return cx >= 5 && cx <= 7;
        return cx >= 8 && cx <= 10;
      });
    if (hours !== "any")
      checks.push((g) => {
        const h = parseNum(g.hours);
        if (hours === "lt10") return h > 0 && h < 10;
        if (hours === "10-49") return h >= 10 && h < 50;
        if (hours === "50-99") return h >= 50 && h < 100;
        return h >= 100;
      });
    if (miOnly) checks.push((g) => hasMI(g));
    return pickClosest(games, checks);
  }, [
    filtered.length,
    games,
    collectionTitles,
    q,
    genresSel,
    tagsSel,
    status,
    year,
    ratingMin,
    complexity,
    hours,
    miOnly,
  ]);

  // Сплошная прокрутка вместо страниц: первые 24 карточки, дальше догрузка
  // по 24 при приближении к низу. Ключ адреса хранится вместе со счётчиком:
  // при смене поиска/фильтра возврат к 24 происходит в том же рендере, без
  // лишнего кадра со всеми 466 карточками (замер 30.11.2026 — ~600 мс).
  const searchKey = searchParams.toString();
  const [revision, setRevision] = useState(0);
  const visibleKey = `${revision}|${searchKey}`;
  const [visible, setVisible] = useState({ key: visibleKey, count: PAGE });
  // Каждый новый адрес — новая версия: RETURN к тому же запросу тоже
  // начинается с 24 карточек, даже если до этого список был догружен.
  useEffect(() => setRevision((r) => r + 1), [searchKey]);
  const visibleCount = visible.key === visibleKey ? visible.count : PAGE;
  const sentinelRef = useRef(null);
  const visibleItems = useMemo(
    () => visibleSlice(filtered, visibleCount),
    [filtered, visibleCount]
  );

  useEffect(() => {
    if (visibleCount >= filtered.length) return undefined;
    const load = () =>
      setVisible({
        key: visibleKey,
        count: nextVisible(visibleCount, filtered.length, PAGE),
      });
    const el = sentinelRef.current;
    if (el && typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) load();
        },
        { rootMargin: "600px 0px" }
      );
      io.observe(el);
      return () => io.disconnect();
    }
    // Запасной путь для браузеров без IntersectionObserver: тоже только прокрутка.
    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 600)
        load();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [visibleCount, filtered.length, visibleKey]);

  const sugg = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (query.length < 2) return null;
    const g = games
      .filter((x) => x.title.toLowerCase().includes(query))
      .slice(0, 5);
    const genres = meta.genres
      .filter((x) => x.toLowerCase().includes(query))
      .slice(0, 4);
    const settings = [...new Set(games.map((x) => x.setting).filter(Boolean))]
      .filter((x) => x.toLowerCase().includes(query))
      .slice(0, 3);
    const features = [
      ...new Set(
        games.flatMap((x) =>
          String(x.features)
            .split(",")
            .map((s) => s.trim()),
        ),
      ),
    ]
      .filter((x) => x && x.toLowerCase().includes(query))
      .slice(0, 3);
    if (!g.length && !genres.length && !settings.length && !features.length)
      return null;
    return { g, genres, settings, features };
  }, [q, games, meta]);

  const hasFilters =
    q ||
    genresSel.size ||
    tagsSel.size ||
    status !== "any" ||
    year !== "any" ||
    ratingMin > 0 ||
    complexity !== "any" ||
    hours !== "any" ||
    miOnly ||
    collectionParam;

  // Сброс чистит и состояние, и адрес: иначе ?collection= остаётся и фильтр живёт.
  const reset = () => {
    setQInput("");
    apply({
      q: null,
      genre: null,
      tag: null,
      status: null,
      year: null,
      rating: null,
      complexity: null,
      hours: null,
      mi: null,
      collection: null,
      dir: null,
    });
  };

  const toggleGenre = (x) => {
    const next = new Set(genresSel);
    if (next.has(x)) next.delete(x);
    else if (next.size < MAX_GENRES) next.add(x);
    apply({ genre: [...next] });
  };

  const toggleTag = (x) => {
    const next = new Set(tagsSel);
    if (next.has(x)) next.delete(x);
    else if (next.size < MAX_TAGS) next.add(x);
    apply({ tag: [...next] });
  };

  // Активные фильтры видимой строкой: панель свёрнута, а состояние видно.
  // Каждую плашку можно снять по одной, не открывая панель (11.11.2026).
  const HOURS_LABELS = {
    lt10: "до 10 ч",
    "10-49": "10–50 ч",
    "50-99": "50–100 ч",
    "100+": "100+ ч",
  };
  const COMPLEXITY_LABELS = { low: "лёгкие", mid: "средние", high: "хардкор" };
  const activeChips = useMemo(() => {
    const list = [];
    for (const g of genresSel) {
      list.push({ key: `genre-${g}`, label: g, clear: () => toggleGenre(g) });
    }
    // Тег подписан «#», чтобы плашку нельзя было спутать с жанром.
    for (const t of tagsSel) {
      list.push({ key: `tag-${t}`, label: `#${t}`, clear: () => toggleTag(t) });
    }
    if (status !== "any") {
      list.push({
        key: "status",
        label: status,
        clear: () => apply({ status: null }),
      });
    }
    if (year !== "any") {
      list.push({
        key: "year",
        label: `${year} год`,
        clear: () => apply({ year: null }),
      });
    }
    if (ratingMin > 0) {
      list.push({
        key: "rating",
        label: `оценка ${ratingMin}+`,
        clear: () => apply({ rating: null }),
      });
    }
    if (complexity !== "any") {
      list.push({
        key: "complexity",
        label: COMPLEXITY_LABELS[complexity] || complexity,
        clear: () => apply({ complexity: null }),
      });
    }
    if (hours !== "any") {
      list.push({
        key: "hours",
        label: HOURS_LABELS[hours] || hours,
        clear: () => apply({ hours: null }),
      });
    }
    if (miOnly) {
      list.push({
        key: "mi",
        label: "только МИ",
        clear: () => apply({ mi: null }),
      });
    }
    if (collectionParam) {
      list.push({
        key: "collection",
        label: "подборка",
        clear: () => apply({ collection: null }),
      });
    }
    return list;
    // toggleGenre и apply пересоздаются вместе с searchParams — этого достаточно.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genresSel, tagsSel, status, year, ratingMin, complexity, hours, miOnly, collectionParam, searchParams]);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="t-h1">
          <span className="h-marker">Каталог</span>{" "}
          <span className="section-accent">рогаликов</span>
        </h1>
        <p className="mt-2 text-base text-ink-dim">
          <span className="text-ink-dim">Всего:</span>{" "}
          <b className="text-pastel-pink text-lg">{games.length}</b>{" "}
          <span className="text-ink-dim">· по фильтрам:</span>{" "}
          <b className="text-pastel-pink text-lg">{filtered.length}</b>
        </p>
      </div>

      {/* Поиск, сортировка и активные фильтры — одна липкая полоса под шапкой:
          панель фильтров больше не занимает экран, а состояние видно всегда
          (11.11.2026). Ширина та же, что у панели под ней. */}
      <div
        className="sticky z-30 -mx-4 border-b border-white/5 bg-night-800/95 px-4 py-2 backdrop-blur md:-mx-6 md:px-6"
        style={{ top: headerH }}
        data-catalog-toolbar
      >
        <div
          className="flex flex-wrap items-stretch gap-2"
          ref={filtersRef}
          data-catalog-toolbar-row
        >
        <div className="relative w-full min-w-0 sm:flex-1">
        <FiSearch className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" />
        <input
          ref={searchRef}
          className="input !h-12 !rounded-card !border-white/10 !bg-night-600/80 !pl-12 !pr-28 !text-base transition focus:!border-pastel-pink/60 focus:shadow-glow-pink"
          placeholder="Введите название, жанр, сеттинг…"
          value={qInput}
          onChange={(e) => {
            setQInput(e.target.value);
            setDropOpen(true);
            apply({ q: e.target.value || null }, true);
          }}
          onFocus={() => setDropOpen(true)}
          onBlur={() => {
            clearTimeout(blurTimer.current);
            blurTimer.current = setTimeout(() => setDropOpen(false), 150);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setDropOpen(false);
            // Enter набирает первую подсказку: раньше он не делал ничего и
            // оставлял в адресе недопечатанный запрос (18.11.2026).
            if (e.key === "Enter" && dropOpen && sugg?.g?.length) {
              e.preventDefault();
              setDropOpen(false);
              navigate(`/catalog/${sugg.g[0].slug}`);
            }
          }}
          aria-label="Живой поиск по каталогу"
        />
        {/* Единственная кнопка сброса на странице. Раньше их было три: в панели
            фильтров, в баннере подборки и здесь; владелец просил одну — в поле
            поиска. Показываем при любом активном фильтре, в том числе при введённом
            запросе (раньше кнопка в этом случае исчезала). */}
        {hasFilters && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            <button
              type="button"
              onClick={reset}
              className="btn-ghost !px-2 !py-1 text-xs"
              aria-label="Сбросить фильтры и поиск"
              title="Сбросить фильтры и поиск"
            >
              <FiX /> Сбросить
            </button>
          </span>
        )}
        {dropOpen && sugg && (
          /* Непрозрачная панель и один список без заголовков и отступов между
             группами: на просвечивающем фоне подсказки не читались, а четыре
             блока с заголовками дробили список (решение владельца 18.10.2026). */
          <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-card border border-white/15 bg-night-700 p-1.5 text-left shadow-card">
            {sugg.g.map((g) => (
              <button
                key={g.slug}
                type="button"
                className="flex w-full items-center gap-2 rounded-btn px-2 py-1.5 text-left text-sm text-ink transition hover:bg-white/10"
                // preventDefault на mousedown гасит blur поля (иначе список
                // закрывался до клика), а действие висит на onClick — его же
                // шлёт Enter с клавиатуры. Было только onMouseDown: с Tab
                // и Enter подсказка не выбиралась (18.11.2026).
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => navigate(`/catalog/${g.slug}`)}
              >
                <RarityEgg rarity={bySlug?.[g.slug] || "common"} rating={g.rating} size={16} />
                <span className="min-w-0 flex-1 truncate">
                  <Highlight text={g.title} q={q} />
                </span>
                {parseNum(g.rating) > 0 && (
                  <span
                    className={
                      "flex shrink-0 items-center gap-1 text-xs " +
                      ratingColor(g.rating)
                    }
                  >
                    <FiStar /> {parseNum(g.rating)}/10
                  </span>
                )}
              </button>
            ))}
            {sugg.genres.map((x) => (
              <button
                key={`genre-${x}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQInput("");
                  apply({
                    q: null,
                    genre: [...new Set([...genresSel, x])].slice(0, MAX_GENRES),
                  });
                }}
                className="flex w-full items-center gap-2 rounded-btn px-2 py-1.5 text-left text-sm text-ink-dim transition hover:bg-white/10 hover:text-ink"
              >
                <FiTag aria-hidden="true" className="shrink-0 text-pastel-purple" />
                <span className="min-w-0 flex-1 truncate">
                  <Highlight text={x} q={q} />
                </span>
                <span className="shrink-0 text-xs text-ink-faint">
                  {genreCounts.get(x) || 0}
                </span>
              </button>
            ))}
            {sugg.settings.map((x) => (
              <button
                key={`setting-${x}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQInput(x);
                  apply({ q: x }, true);
                }}
                className="flex w-full items-center gap-2 rounded-btn px-2 py-1.5 text-left text-sm text-ink-dim transition hover:bg-white/10 hover:text-ink"
              >
                <FiGlobe aria-hidden="true" className="shrink-0 text-pastel-blue" />
                <span className="min-w-0 flex-1 truncate">
                  <Highlight text={x} q={q} />
                </span>
              </button>
            ))}
            {sugg.features.map((x) => (
              <button
                key={`feature-${x}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQInput(x);
                  apply({ q: x }, true);
                }}
                className="flex w-full items-center gap-2 rounded-btn px-2 py-1.5 text-left text-sm text-ink-dim transition hover:bg-white/10 hover:text-ink"
              >
                <FiZap aria-hidden="true" className="shrink-0 text-pastel-amber" />
                <span className="min-w-0 flex-1 truncate">
                  <Highlight text={x} q={q} />
                </span>
              </button>
            ))}
          </div>
        )}
        </div>

        <button
          type="button"
          className={
            "btn-ghost h-12 shrink-0 text-sm " +
            (filtersOpen ? "!border-pastel-purple/50 !text-ink" : "")
          }
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
        >
          <FiFilter /> Фильтры
          {activeChips.length > 0 && (
            <span className="ml-0.5 rounded-full bg-pastel-purple/30 px-1.5 text-xs font-bold text-ink">
              {activeChips.length}
            </span>
          )}
          <FiChevronDown
            className={filtersOpen ? "rotate-180 transition" : "transition"}
          />
        </button>

        {/* Сортировка и направление — одна группа: на телефоне они делят
            вторую строку с «Фильтрами» и не уезжают на третью (11.11.2026). */}
        <div className="flex min-w-0 flex-1 items-stretch gap-2 sm:flex-none">
          <SelectMenu
            label="Сортировка"
            value={sort}
            tall
            wrapClass="min-w-0 flex-1 sm:flex-none"
            btnClass="!w-full sm:!w-auto"
            onChange={(v) =>
              apply({
                sort: v === "played-desc" ? null : v,
                dir: null,
              })
            }
            options={[
              { v: "played-desc", l: "Сначала недавние", short: "Недавние" },
              { v: "rating-desc", l: "По оценке Тиана" },
              { v: "hours-desc", l: "По часам" },
              { v: "release-desc", l: "По дате выхода" },
              { v: "progress-desc", l: "По прогрессу" },
              { v: "title", l: "По алфавиту" },
            ]}
          />

          <button
            type="button"
            onClick={() => apply({ dir: dir === "asc" ? "desc" : "asc" })}
            aria-label={
              dir === "asc"
                ? "Направление сортировки: по возрастанию. Переключить на убывание"
                : "Направление сортировки: по убыванию. Переключить на возрастание"
            }
            title={dir === "asc" ? "По возрастанию" : "По убыванию"}
            className="input flex !h-12 !w-auto shrink-0 items-center justify-center !px-2.5 !py-2 text-ink-dim hover:border-pastel-purple/40 hover:text-ink"
          >
            {dir === "asc" ? (
              <FiArrowUp className="text-pastel-mint" />
            ) : (
              <FiArrowDown className="text-pastel-mint" />
            )}
          </button>
        </div>
        </div>

        {/* Активные фильтры — плашками под строкой: видно, что включено,
            и каждую можно снять одной кнопкой. */}
        {activeChips.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {activeChips.map((c) => {
              const chip = (
                <button
                  type="button"
                  onClick={c.clear}
                  className="chip inline-flex items-center gap-1 border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-pastel-pink/50 hover:text-pastel-pink"
                  title={
                    c.key === "status"
                      ? undefined
                      : `Убрать фильтр: ${c.label}`
                  }
                  aria-label={`Убрать фильтр: ${c.label}`}
                >
                  {c.label}
                  <FiX className="shrink-0" aria-hidden="true" />
                </button>
              );
              return c.key === "status" ? (
                <StatusHint
                  key={c.key}
                  status={c.label}
                  className="inline-flex"
                  hoverOnly
                >
                  {chip}
                </StatusHint>
              ) : (
                <span key={c.key} className="inline-flex">
                  {chip}
                </span>
              );
            })}
          </div>
        )}

        {/* Панель фильтров — в потоке под липкой строкой: раскрытие сдвигает
            сетку вниз, а не накрывает первый ряд карточек «хвостами».
            Высота ограничена, прокрутка внутри — на телефоне панель не занимает
            весь экран. */}
        {filtersOpen && (
          <div
            className="relative z-40 pt-2"
            data-filters-panel
          >
            {/* Фон непрозрачный: обычный .card полупрозрачный, и сквозь панель
                читались карточки каталога. */}
            {/* pb-16 на телефоне: внизу справа висит круглая кнопка-маскот
                (fixed), и без запаса она накрывала «100ч+» и теги. */}
            <div className="card relative max-h-[70dvh] overflow-y-auto !bg-night-800 p-3 md:p-4">
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {/* Жанры — две колонки из шести: 14 чипсов в узкой колонке
                    растягивали панель втрое (замер 13.11.2026: 476 px). */}
                <div className="min-w-0 sm:col-span-2">
                  <div className="label">Жанр</div>
                  <div className="flex flex-wrap gap-1.5">
                    {meta.genres.slice(0, 14).map((x) => (
                      <Chip
                        key={x}
                        active={genresSel.has(x)}
                        onClick={() => toggleGenre(x)}
                        disabled={!genresSel.has(x) && genresSel.size >= MAX_GENRES}
                      >
                        {x}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="label">Статус</div>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip
                      active={status === "any"}
                      onClick={() => apply({ status: null })}
                    >
                      Любой
                    </Chip>
                    {statuses.map((s) => (
                      <StatusHint
                        key={s}
                        status={s}
                        className="inline-flex"
                        hoverOnly
                      >
                        <Chip
                          active={status === s}
                          onClick={() => apply({ status: status === s ? null : s })}
                        >
                          {s}
                        </Chip>
                      </StatusHint>
                    ))}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="label">Оценка</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 6, 8, 9, 10].map((r) => (
                      <Chip
                        key={r}
                        active={ratingMin === r}
                        onClick={() => apply({ rating: ratingMin === r ? null : r })}
                      >
                        {r === 0 ? (
                          "Любая"
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <FiStar aria-hidden="true" />
                            {r}+
                          </span>
                        )}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="label">Сложность</div>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip
                      active={complexity === "any"}
                      onClick={() => apply({ complexity: null })}
                    >
                      Любая
                    </Chip>
                    <Chip
                      active={complexity === "low"}
                      onClick={() =>
                        apply({ complexity: complexity === "low" ? null : "low" })
                      }
                    >
                      <FaSkull className="inline text-[#a89f96]" aria-hidden="true" /> Лёгкие
                    </Chip>
                    <Chip
                      active={complexity === "mid"}
                      onClick={() =>
                        apply({ complexity: complexity === "mid" ? null : "mid" })
                      }
                    >
                      <FaSkull className="inline text-[#f0a95c]" aria-hidden="true" /><FaSkull className="inline text-[#f0a95c]" aria-hidden="true" /> Средне
                    </Chip>
                    <Chip
                      active={complexity === "high"}
                      onClick={() =>
                        apply({ complexity: complexity === "high" ? null : "high" })
                      }
                    >
                      <FaSkull className="inline text-[#e85d5d]" aria-hidden="true" /><FaSkull className="inline text-[#e85d5d]" aria-hidden="true" /><FaSkull className="inline text-[#e85d5d]" aria-hidden="true" /> Хардкор
                    </Chip>
                  </div>
                </div>
                <div className="min-w-0">
                  {/* Подпись вернулась: без неё селект выглядел ещё одним жанром
                      и прилипал к чипсам (замечание владельца 13.11.2026). */}
                  <div className="label">Год</div>
                  <SelectMenu
                    label="Год выхода"
                    value={year}
                    icon={FiCalendar}
                    onChange={(v) => apply({ year: v })}
                    options={[
                      { v: "any", l: "Любой год" },
                      ...meta.years.map((y) => ({ v: String(y), l: String(y) })),
                    ]}
                  />
                </div>
                <div className="min-w-0 xl:col-span-2">
                  <div className="label">Часы</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ["any", "Любые"],
                      ["lt10", "<10ч"],
                      ["10-49", "10–50ч"],
                      ["50-99", "50–100ч"],
                      ["100+", "100ч+"],
                    ].map(([v, l]) => (
                      <Chip
                        key={v}
                        active={hours === v}
                        onClick={() => apply({ hours: hours === v ? null : v })}
                      >
                        {l}
                      </Chip>
                    ))}
                  </div>
                </div>

                {/* Теги — седьмая колонка: одна кнопка вместо сотни чипсов.
                    До пяти, внутри выпадающего списка есть поиск
                    (слово владельца 13.11.2026). */}
                <div className="min-w-0 sm:col-span-2">
                  <div className="label">Теги</div>
                  <TagPicker
                    items={tagItems}
                    selected={tagsSel}
                    onToggle={toggleTag}
                    onClear={() => apply({ tag: null })}
                    max={MAX_TAGS}
                  />
                </div>

                {/* Тумблер «Только МИ» — в правом краю строки на каждой
                    ширине: col-start ставит его в последнюю колонку сетки
                    (слово владельца 30.11.2026). */}
                <div className="min-w-0 sm:col-start-2 lg:col-start-3 xl:col-span-2 xl:col-start-5">
                  <div className="label">Кубок МИ</div>
                  <label
                    className="flex items-center gap-2 text-xs font-semibold text-ink-dim"
                    title="Показывать только игры, где Тиан участвовал в «Мастере Игорей»"
                  >
                    <span className="switch">
                      <input
                        type="checkbox"
                        checked={miOnly}
                        onChange={(e) => apply({ mi: e.target.checked ? "1" : null })}
                        aria-label="Только игры с кубком МИ"
                      />
                      <span className="knob" />
                    </span>
                    Только МИ
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {collection && (
        <div className="card flex flex-wrap items-center gap-3 border-pastel-purple/30 p-4">
          <FiPackage className="shrink-0 text-2xl text-pastel-purple" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="font-display font-extrabold text-ink">
              Подборка: {collection.name}
            </div>
            {collection.description && (
              <div className="text-xs text-ink-dim">
                {collection.description}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Список уезжает влево, когда справа открыт быстрый просмотр:
          заголовок и строка фильтров выше остаются во всю ширину
          (слово владельца 30.11.2026). */}
      <div data-peek-shift>
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-8 py-16 text-center">
          <img
            src={MASCOTS.sad}
            alt="Грустный кроассан"
            width={700}
            height={700}
            className="w-56 drop-shadow-[0_14px_28px_rgba(0,0,0,.45)]"
            loading="lazy"
          />
          <p className="font-display text-2xl font-extrabold text-ink">
            {emptyPhrase}
          </p>
          {closeMatches.length > 0 && (
            <div className="grid w-full max-w-3xl gap-x-6 gap-y-8 sm:grid-cols-3">
              {closeMatches.map((g, i) => (
                <div
                  key={g.slug}
                  className="opacity-50 transition duration-300 hover:opacity-100 hover:scale-105"
                >
                  <GameCard
                    game={g}
                    rarity={bySlug?.[g.slug] || "common"}
                    delay={i}
                  />
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-ink-faint">
            Сбросить всё — кнопкой в строке поиска.
          </p>
        </div>
      ) : (
        <>
          <div className="catalog-grid grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-6 lg:grid-cols-3 xl:grid-cols-4">
            {visibleItems.map((g, i) => (
              <GameCard
                key={g.slug}
                game={g}
                onQuickView={setModal}
                openSlug={modal?.slug || ""}
                highlight={q}
                rarity={bySlug?.[g.slug] || "common"}
                delay={i < PAGE ? i % PAGE : -1}
              />
            ))}
          </div>
          {visibleCount < filtered.length && (
            <div ref={sentinelRef} className="h-12" aria-hidden="true" />
          )}
        </>
      )}
      </div>

      <GameModal game={modal} onClose={closePeek} />
    </div>
  );
}
