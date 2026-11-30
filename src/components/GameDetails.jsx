import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  FiClock,
  FiTag,
  FiCalendar,
  FiGlobe,
  FiYoutube,
  FiPlay,
  FiMessageCircle,
  FiStar,
  FiFlag,
} from "react-icons/fi";
import { FaSteam } from "react-icons/fa";
import { LuTrophy } from "react-icons/lu";
import { parseNum, isUrl, hasMI } from "../utils/normalize";
import { parseYouTubeUrl, posterVideoId } from "../utils/youtube";
import { useAnchoredTip } from "../utils/useAnchoredTip";
import { SkullMeter } from "./SkullMeter";
import { TagHint } from "./TagHint";
import { tagDescription } from "../utils/tagDescriptions";

// Иконки шкал: один шрифт на всех устройствах, цвет из палитры. Эмодзи (💫💀🌳)
// рисовала система, и на iPhone, и на Windows это были разные значки.
const ratingIcon = () => FiStar;
const progIcon = () => FiFlag;

// Цвета шкал: у каждой свой, чтобы оценка, сложность и прогресс читались
// с одного взгляда (замечание владельца 11.11.2026 — всё было одним оранжевым).
const BAR_TONES = {
  gold: { from: "#FFD9A0", to: "#F0913A", glow: "rgba(255,217,160,0.45)" },
  pink: { from: "#FFB6C1", to: "#E05A7A", glow: "rgba(255,143,163,0.45)" },
  mint: { from: "#9FE2B9", to: "#3FAE7A", glow: "rgba(159,226,185,0.45)" },
};

// Текст владельца 30.11.2026 о значении прогресса. Висит на шкале как подсказка.
const PROGRESS_HINT =
  "100% - хотя бы один победный забег (за некоторыми исключениями), в т.ч. если в игре есть чёткое отображение разных локаций, с которых и начинается забег.\n" +
  "Процент выше 100% значит, что проходились возвышения, разные персонажи и/или DLC, истинные концовки и т.д.\n" +
  "Если в игре есть процентный индикатор прогресса, процент выставляется по нему.\n" +
  "200% - полное закрытие игры по моему мнению или получение платины по ачивкам.";

function Bar({ label, icon: Icon, skullValue = 0, extra = 0, value, max, suffix, tone = "gold" }) {
  const v = parseNum(value);
  const c = BAR_TONES[tone] || BAR_TONES.gold;
  const over = Math.min(100, Math.max(0, (extra / max) * 100));
  // Прогресс выше 100 показываем как 100%+50%, а не 150%+50%
  const shown = v > max && suffix === "%" ? max : v;
  // Подсказка на бейдже превышения: текст владельца о том, что значит >100%.
  const {
    anchorRef: overRef,
    open: overOpen,
    pos: overPos,
    show: showOver,
    hide: hideOver,
  } = useAnchoredTip({ width: 320, aboveAt: 120 });
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="t-micro flex items-center gap-1.5">
          {skullValue > 0 ? (
            <SkullMeter complexity={skullValue} />
          ) : (
            Icon && (
              <Icon
                className="shrink-0"
                aria-hidden="true"
                style={{ color: c.from, filter: `drop-shadow(0 0 5px ${c.glow})` }}
              />
            )
          )}{" "}
          {label}
        </span>
        <span
          className="font-display text-base font-black tabular-nums"
          style={{ color: c.from, textShadow: `0 0 12px ${c.glow}` }}
        >
          {v > 0 ? `${shown}${suffix || `/${max}`}` : "—"}
          {v > max && suffix === "%" && (
            <span
              ref={overRef}
              onMouseEnter={showOver}
              onMouseLeave={hideOver}
              onFocus={showOver}
              onBlur={hideOver}
              tabIndex={0}
              className="ml-1.5 inline-block cursor-help rounded-btn px-1.5 py-0.5 align-middle text-[10px] font-bold"
              style={{ background: "rgba(240,169,92,0.16)", color: "#F0A95C" }}
            >
              +{Math.round(v - max)}%
            </span>
          )}
        </span>
      </div>
      <div className="bar-track bar-shine relative">
        <div
          className="bar-fill"
          style={{
            width: `${Math.min(100, (v / max) * 100)}%`,
            backgroundImage: `linear-gradient(90deg, ${c.from}, ${c.to})`,
            boxShadow: `0 0 12px ${c.glow}`,
          }}
        />
        {over > 0 && (
          <div
            className="bar-over"
            style={{ width: `${over}%` }}
          />
        )}
      </div>
      {overOpen &&
        overPos &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            role="tooltip"
            className="pointer-events-none fixed z-[80] whitespace-pre-line rounded-btn border border-white/10 bg-night-900/95 p-3 text-left text-xs leading-snug text-ink-dim shadow-card"
            style={{
              left: overPos.x,
              top: overPos.y,
              width: overPos.width,
              transform: overPos.above ? "translateY(-100%)" : "none",
            }}
          >
            {PROGRESS_HINT}
          </span>,
          document.body,
        )}
    </div>
  );
}

// Одна строка «подпись → значение». Линия под строкой начинается у подписи
// и тает к значению: так видно, к чему относится цвет (11.11.2026).
// tone — цвет пары, у жанра, сеттинга, часов и дат свой.
function MetaCell({ icon: Icon, label, children, onGo, className = "" }) {
  if (!children) return null;
  const Comp = onGo ? "button" : "span";
  return (
    <div className={`meta-row text-sm ${className}`}>
      <span className="t-micro flex shrink-0 items-center gap-1.5">
        <Icon className="shrink-0 text-ink-faint" aria-hidden="true" /> {label}
      </span>
      <Comp
        {...(onGo ? { type: "button", onClick: onGo } : {})}
        className={
          // Подпись слева, значение справа, линия под всей строкой — так блок
          // читается таблицей, как «Подробности» в Steam. Значение остаётся
          // нейтральным (text-ink): красятся только линия и иконка
          // (слово владельца 30.11.2026). py-0.5 поднимает высоту
          // нажимаемого значения до 24 px (WCAG 2.5.8): было 20 px,
          // аудит 11.11.2026 считал это мелкой целью.
          "min-w-0 truncate text-right font-semibold text-ink " +
          (onGo ? "tap min-h-6 min-w-6 py-0.5 hover:text-pastel-blue hover:underline" : "")
        }
      >
        {children}
      </Comp>
    </div>
  );
}

export function GameDetails({ game, compact = false, onTagClick }) {
  const navigate = useNavigate();
  // Авторство проверено на сборке (sync-data.js → youtubeOwners.js):
  // youtubeOwn === false — ролик чужой, плеер не показываем. Не проверено
  // (undefined) — показываем: молча спрятать рабочий плеер хуже.
  const yt = parseYouTubeUrl(game.youtube);
  const showPlayer = Boolean(yt?.embedUrl) && game.youtubeOwn !== false;
  // Плеер грузится по клику: автозагрузка тянула ~1,2 МБ (замер 18.10.2026 —
  // 726 КБ без плеера, 1926 КБ с ним) на 172 страницах, а смотрят его единицы.
  const [playing, setPlaying] = useState(false);
  const autoplayUrl = yt?.embedUrl
    ? yt.embedUrl + (yt.embedUrl.includes("?") ? "&" : "?") + "autoplay=1"
    : "";
  // Превью ролика: maxresdefault 1280×720 (16:9), запасной mqdefault 320×180.
  // hqdefault не годится — 480×360 с чёрными полосами у 16:9 (замер 18.10.2026).
  // У плейлиста своего кадра нет, поэтому ID первого ролика берём из карты
  // youtube-posters.json (собрана scripts/yt-posters.mjs): владелец 11.11.2026
  // попросил показывать кадр видео, а не обложку игры. Обложка игры — последний запас.
  const posterId = posterVideoId(game.youtube);
  const poster = posterId
    ? `https://i.ytimg.com/vi/${posterId}/maxresdefault.jpg`
    : game.image || "";
  const posterFallback = posterId
    ? `https://i.ytimg.com/vi/${posterId}/mqdefault.jpg`
    : game.image || "";

  return (
    <div className="space-y-3">
      {/* Обложки здесь нет: в шапке страницы она уже стоит дважды (фон + видимая).
          Третья копия на том же экране — дубль (план, Б17). */}

      {/* YouTube: сначала постер, плеер — по клику. В модалке плеера нет,
          чтобы не раздувать панель; смотреть — на странице игры. */}
      {/* Кнопки — только в модалке. Заливка как на странице игры и один
          размер на всех: flex-1 делит ряд поровну при любом числе кнопок
          (замечание владельца 11.11.2026). */}
      {compact && (
      <div className="flex gap-2">
        {isUrl(game.steamUrl) && (
          <a
            className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-btn border border-pastel-blue/30 bg-night-700/70 px-2 py-2.5 text-xs font-display font-extrabold text-pastel-blue transition duration-300 hover:scale-[1.02] hover:border-pastel-blue/60"
            href={game.steamUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaSteam className="shrink-0 text-base" /> В Steam
          </a>
        )}
        {isUrl(game.youtube) && (
          <a
            className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-btn border border-red-400/30 bg-night-700/70 px-2 py-2.5 text-xs font-display font-extrabold text-red-300 transition duration-300 hover:scale-[1.02] hover:border-red-400/60"
            href={game.youtube}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FiYoutube className="shrink-0 text-base" /> YouTube
          </a>
        )}
        {hasMI(game) && isUrl(game.miVideo) && (
          <a
            className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-btn px-2 py-2.5 text-xs font-display font-extrabold text-[#2A1B08] transition duration-300 hover:scale-[1.02]"
            style={{
              backgroundImage: "linear-gradient(135deg,#FFD9A0 0%,#E8A33D 100%)",
              boxShadow: "0 8px 20px rgba(255,217,160,0.22)",
            }}
            href={game.miVideo}
            target="_blank"
            rel="noopener noreferrer"
          >
            <LuTrophy className="shrink-0 text-base" /> Выпуск МИ
          </a>
        )}
      </div>
      )}

      {/* Теги: в панели не нужны — статус и оценка уже в шапке и шкалах,
          а место нужно, чтобы модалка влезла целиком (11.11.2026). */}
      {/* Впечатления в окне — до трёх строк, но крупным и светлым текстом:
          раньше это была самая бледная строка в панели, владелец её не видел
          (30.11.2026). На странице игры они живут отдельной вкладкой внизу. */}
      {game.notes && compact && (
        <div className="relative overflow-hidden rounded-btn border border-pastel-mint/25 bg-pastel-mint/[0.07] py-3 pl-4 pr-3">
          <span
            className="absolute inset-y-0 left-0 w-1 bg-pastel-mint/70"
            aria-hidden="true"
          />
          <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-extrabold uppercase tracking-wider text-pastel-mint">
            <FiMessageCircle className="shrink-0" aria-hidden="true" />
            Впечатления Тиана
          </div>
          <p className="line-clamp-3 text-sm leading-relaxed text-ink">
            {game.notes}
          </p>
        </div>
      )}

      {/* Бары и мета — рядом. В панели две колонки всегда: иначе восемь
          строк не влезают в уменьшенную высоту (11.11.2026).
          На странице игры сетка 2×2: сверху шкалы и метаданные, снизу ссылки
          и «Впечатления». Так кнопки стоят в одной полосе с заметками —
          верхняя начинается там же, где заметки, нижняя кончается там же
          (слово владельца 12.11.2026). */}
      <div
        className={
          compact
            ? "grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2"
            : "grid gap-4 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-4"
        }
      >
      {/* Бары. На странице игры оценка стоит бейджем на обложке — шкала
          остаётся только в окне, чтобы число не повторялось (11.11.2026). */}
      <div className={"space-y-3" + (compact ? "" : " lg:col-start-1 lg:row-start-1")}>
        {compact && (
          <Bar
            label="Оценка"
            icon={ratingIcon(parseNum(game.rating))}
            value={game.rating}
            max={10}
            tone="gold"
          />
        )}
        <Bar
          label="Сложность"
          skullValue={parseNum(game.complexity)}
          value={game.complexity}
          max={10}
          tone="pink"
        />
        <Bar
          label="Прогресс"
          icon={progIcon(parseNum(game.progress))}
          value={game.progress}
          max={100}
          suffix="%"
          tone="mint"
          extra={Math.max(0, parseNum(game.progress) - 100)}
        />

        {/* Теги переехали в шапку, справа от обложки: под шкалами они терялись
            (слово владельца 12.11.2026). В окне остаются отдельной строкой. */}

      </div>

      {/* Ссылки — отдельная полоса сетки, напротив «Впечатлений»: верхняя
          кнопка начинается там же, где заметки, нижняя кончается там же
          (слово владельца 12.11.2026). Ширина та же, что у шкал, — колонка
          читается одним блоком. */}
      {!compact && (isUrl(game.steamUrl) || isUrl(game.youtube)) && (
        <div className="flex flex-col gap-2 lg:col-start-1 lg:row-start-2 lg:justify-between">
          {isUrl(game.steamUrl) && (
            <a
              className="mt-3 inline-flex items-center justify-center gap-2 rounded-btn border border-pastel-blue/30 bg-night-700/70 px-4 py-2.5 text-sm font-display font-extrabold text-pastel-blue transition duration-300 hover:scale-[1.02] hover:border-pastel-blue/60"
              href={game.steamUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaSteam className="text-lg" /> В Steam
            </a>
          )}
          {isUrl(game.youtube) && (
            <a
              className="inline-flex items-center justify-center gap-2 rounded-btn border border-red-400/30 bg-night-700/70 px-4 py-2.5 text-sm font-display font-extrabold text-red-300 transition duration-300 hover:scale-[1.02] hover:border-red-400/60"
              href={game.youtube}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FiYoutube className="text-lg" />{" "}
              {/list=/.test(game.youtube) ? "YouTube плейлист" : "YouTube"}
            </a>
          )}
        </div>
      )}

      {/* Мета на странице игры: слева жанр/сеттинг/наиграно, справа играл/выход.
          Явные позиции в сетке нужны, чтобы порядок не зависел от количества
          заполненных полей; на узком экране остаётся обычный последовательный
          порядок (слово владельца 30.11.2026). Позиции — ТОЛЬКО на странице
          игры: в панели быстрого просмотра мета-блок одноколоночный, и
          sm:col-start-2 создавал там скрытую вторую колонку — строки наезжали
          друг на друга (поломка панели, 30.11.2026). */}
      <div className={(compact ? "grid grid-cols-1 gap-y-2" : "grid grid-cols-1 gap-x-10 gap-y-1 sm:grid-cols-2") + (compact ? "" : " lg:col-start-2 lg:row-start-1")}>
        <MetaCell
          className={compact ? "meta-genre" : "meta-genre sm:col-start-1 sm:row-start-1"}
          icon={FiTag}
          label="Жанр"
          onGo={() =>
            navigate(
              `/catalog?genre=${encodeURIComponent(String(game.genre).split(",")[0]?.trim() || "")}`,
            )
          }
        >
          {game.genre}
        </MetaCell>
        <MetaCell
          className={compact ? "meta-setting" : "meta-setting sm:col-start-1 sm:row-start-2"}
          icon={FiGlobe}
          label="Сеттинг"
          onGo={() =>
            navigate(`/catalog?q=${encodeURIComponent(game.setting || "")}`)
          }
        >
          {game.setting}
        </MetaCell>
        <MetaCell
          className={compact ? "meta-hours" : "meta-hours sm:col-start-1 sm:row-start-3"}
          icon={FiClock}
          label="Наиграно"
          onGo={() => navigate("/catalog?sort=hours-desc")}
        >
          {parseNum(game.hours) ? `${parseNum(game.hours)} ч.` : ""}
        </MetaCell>
        <MetaCell
          className={compact ? "meta-played" : "meta-played sm:col-start-2 sm:row-start-1"}
          icon={FiCalendar}
          label="Играл"
          onGo={() => navigate("/catalog?sort=played-desc")}
        >
          {game.playedDate}
        </MetaCell>
        <MetaCell
          className={compact ? "meta-release" : "meta-release sm:col-start-2 sm:row-start-2"}
          icon={FiCalendar}
          label="Дата выхода"
          onGo={() =>
            navigate(
              `/catalog?year=${encodeURIComponent(String(game.releaseDate).slice(-4))}`,
            )
          }
        >
          {game.releaseDate}
        </MetaCell>
      </div>

      {/* Впечатления — под метаданными, во второй полосе сетки: напротив них
          стоят ссылки, поэтому кнопки и заметки занимают одну высоту по верху
          и по низу (слово владельца 12.11.2026). В окне они остаются двумя
          строками выше. */}
      {game.notes && !compact && (
        <div className="rounded-card border border-pastel-mint/25 bg-pastel-mint/[0.07] p-4 shadow-card lg:col-start-2 lg:row-start-2">
          <div className="mb-2 flex items-center gap-2 font-display text-sm font-extrabold text-pastel-mint">
            <FiMessageCircle aria-hidden="true" />
            Впечатления Тиана
          </div>
          <p className="text-base leading-relaxed text-ink">{game.notes}</p>
        </div>
      )}
      </div>

      {/* Теги в окне остаются отдельной строкой; на странице игры они уже
          стоят в левой колонке, под шкалами. */}
      {game.features && compact && (
        <div className="flex max-w-full flex-wrap gap-1.5">
          {String(game.features)
            .split(",")
            .map((f) => f.trim())
            .filter(Boolean)
            .map((f) => {
              const cls =
                "chip border border-pastel-purple/25 bg-pastel-purple/10 text-pastel-purple";
              const desc = tagDescription(f);
              return (
                <TagHint
                  key={f}
                  tag={f}
                  text={desc || ""}
                  onNavigate={onTagClick}
                  className={cls}
                >
                  {f}
                </TagHint>
              );
            })}
        </div>
      )}

      {/* Плеер — в самом низу страницы: текстовые данные игры выше, видео
          последним (слово владельца 12.11.2026). Постер, iframe по клику. */}
      {showPlayer && !compact && (
        <div className="w-full overflow-hidden rounded-card border border-white/10 shadow-card">
          {playing ? (
            <iframe
              className="aspect-video w-full"
              src={autoplayUrl}
              title={`Прохождение ${game.title} на YouTube`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Смотреть прохождение ${game.title} на YouTube`}
              className="group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-night-800"
            >
              {poster && (
                <img
                  src={poster}
                  alt=""
                  aria-hidden="true"
                  width={1280}
                  height={720}
                  className="absolute inset-0 h-full w-full object-cover opacity-95 transition duration-300 group-hover:scale-[1.02]"
                  onError={(e) => {
                    if (posterFallback && e.currentTarget.src !== posterFallback)
                      e.currentTarget.src = posterFallback;
                  }}
                />
              )}
              {/* Контурная иконка из линий: ни залитого круга, ни текста,
                  ни затемнения — обложка видео остаётся видна (11.11.2026). */}
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/90 bg-night-900/20 text-white backdrop-blur-sm transition group-hover:scale-110">
                <FiPlay className="ml-0.5 text-lg" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
