import { useCallback, useLayoutEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiStar, FiPackage } from "react-icons/fi";
import { useData } from "../components/DataProvider";
import { CollectionIcon } from "../components/CollectionIcon";
import { RarityEgg } from "../components/RarityEgg";
import { GameModal } from "../components/GameModal";
import { rankMedal, ratingColor } from "../utils/statusMeta";
import { parseNum } from "../utils/normalize";
import { usePageMeta } from "../utils/usePageMeta";

export function CollectionPage() {
  const { slug } = useParams();
  const { collections, games, bySlug } = useData();
  const [modal, setModal] = useState(null);
  const collection = (collections || []).find((c) => c.slug === slug);
  const golden = /золотой/i.test(collection?.name || "");

  // «Везде» (слово владельца 11.11.2026): клик по строке открывает быстрый
  // просмотр, Ctrl/Cmd/Shift — обычный переход на страницу игры.
  // Второй клик по игре, окно которой уже открыто, ведёт на её страницу:
  // так же, как в каталоге и в «похожих» (слово владельца 12.11.2026).
  // Раньше каждый клик перехватывался, поэтому двойной клик не открывал игру.
  const quickOpen = useCallback(
    (e, game) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (modal?.slug === game.slug) return;
      e.preventDefault();
      setModal(game);
    },
    [modal],
  );

  // Золотой список — без мест: все 10/10, порядок ничего не значит. Поэтому
  // перемешиваем при каждом заходе. Только после гидратации: порядок в статике
  // и в браузере обязан совпасть, иначе React #418 (грабля из описания проекта).
  const [order, setOrder] = useState(null);
  useLayoutEffect(() => {
    if (!collection) return;
    if (!golden) {
      setOrder(null);
      return;
    }
    const idx = collection.games.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    setOrder(idx);
  }, [collection, golden]);

  const rows = order
    ? order.map((i) => collection?.games[i]).filter(Boolean)
    : collection?.games || [];

  usePageMeta({
    title: collection
      ? `${collection.name} — подборка от Тиана | Tiankami`
      : "Подборка не найдена — Tiankami",
    description: collection?.description || "Подборка рогаликов от стримера Tiankami.",
  });

  if (!collection) {
    return (
      <div className="card mx-auto max-w-md p-10 text-center">
        <FiPackage className="mx-auto text-5xl text-ink-faint" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
          Коробка пустая!
        </h1>
        <p className="mt-2 text-sm text-ink-dim">Такой подборки нет или её ещё не собрали.</p>
        <Link to="/collections" className="btn-primary mt-6">
          <FiArrowLeft /> Ко всем подборкам
        </Link>
      </div>
    );
  }

  // Ключ — название игры (title), а не name: у игры из каталога поля name нет,
  // и раньше карта схлопывалась в один ключ «undefined» — все строки подборки
  // оставались без ссылки, обложки и оценки (найдено 18.10.2026).
  const byTitle = new Map(games.map((g) => [String(g.title).toLowerCase(), g]));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/collections" className="btn-ghost !px-3 !py-1.5 text-xs">
        <FiArrowLeft /> Все подборки
      </Link>

      {/* Заголовок подборки */}
      <div className={"card relative overflow-hidden p-6 md:p-8 " + (golden ? "gold-card" : "")}>
        <div className="flex items-center gap-4">
          {/* Вместо яйца — иконка подборки: яйца в заголовке путали с редкостью
              конкретной игры (11.11.2026). */}
          <CollectionIcon name={collection.name} size={44} />
          <div>
            <h1 className={`t-h1 ${golden ? "text-pastel-amber" : ""}`}
              style={golden ? {
                textShadow: "0 0 30px rgba(255,217,160,0.5)",
              } : {}}>
              {collection.name}
            </h1>
            {collection.description && (
              <p className="mt-2 text-lg text-ink-dim">{collection.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* Список игр */}
      <ol className="space-y-3">
        {rows.map((g, i) => {
          const match = byTitle.get(String(g.name).toLowerCase());
          const pos = g.rank ? parseInt(g.rank, 10) : i + 1;
          return (
            <li key={`${g.name}-${i}`}>
              {match ? (
                <Link
                  to={`/catalog/${match.slug}`}
                  onClick={(e) => quickOpen(e, match)}
                  className="card card-hover flex items-center gap-4 p-4 transition duration-300 hover:scale-[1.02] hover:shadow-card"
                >
                  {/* Мини-обложка */}
                  {match.image && (
                    <img
                      src={match.image}
                      alt={match.title}
                      width={64}
                      height={64}
                      className="h-16 w-16 shrink-0 rounded-card object-cover border border-white/10"
                      loading="lazy"
                    />
                  )}
                  {/* Номер: в золотом списке его нет — мест там не раздают,
                      все 10/10, а порядок перемешивается (слово владельца 13.11.2026). */}
                  {!golden && (
                    <span className="w-10 shrink-0 text-center font-display text-2xl font-black text-pastel-purple">
                      {rankMedal(g.rank) || `#${pos}`}
                    </span>
                  )}
                  {/* Яйцо — слева от названия, как в каталоге (решение владельца 18.10.2026) */}
                  <RarityEgg
                    rarity={bySlug?.[match.slug] || "common"}
                    rating={match.rating}
                    size={24}
                    className="shrink-0"
                  />
                  {/* Название */}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-lg font-extrabold text-ink"
                      style={golden ? {
                        background: "linear-gradient(90deg, #ffd880, #ffb6c1)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      } : {}}>
                      {g.name}
                    </span>
                    <span className="block truncate text-xs text-ink-dim">
                      {match.genre || "Рогалик"}
                    </span>
                  </span>
                  {/* Рейтинг: в золотом списке его нет — там «они все легенды», 10/10 ничего не решает */}
                  {!golden && parseNum(match.rating) > 0 && (
                    <span className="chip border border-white/10 bg-night-900/70 text-base">
                      <FiStar className={ratingColor(match.rating)} />
                      <span className={ratingColor(match.rating) + " font-display font-extrabold"}>
                        {parseNum(match.rating)}/10
                      </span>
                    </span>
                  )}
                </Link>
              ) : (
                <div className="card flex items-center gap-4 p-4 opacity-70">
                  {!golden && (
                    <span className="w-10 shrink-0 text-center font-display text-xl font-black text-ink-faint">
                      {rankMedal(g.rank) || `#${pos}`}
                    </span>
                  )}
                  <span className="truncate font-display font-bold text-ink-dim">{g.name}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <GameModal game={modal} onClose={() => setModal(null)} />
    </div>
  );
}
