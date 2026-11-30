import { useId } from "react";
import { createPortal } from "react-dom";
import { RARITY_META } from "../utils/rarity";
import { eggHint } from "../utils/eggHints";
import { useEggHintMode } from "../utils/eggHintMode";
import { useAnchoredTip } from "../utils/useAnchoredTip";

export function RarityEgg({ rarity = "common", size = 22, className = "", rating = null }) {
  const uid = useId().replace(/:/g, "");
  const meta = RARITY_META[rarity] || RARITY_META.common;
  const c = meta.color;
  const hintMode = useEggHintMode();
  const hintText = eggHint(rarity, hintMode, rating);
  // Позиционирование подсказки общее с подсказкой тега (useAnchoredTip).
  const {
    anchorRef,
    open: tip,
    pos: tipPos,
    show: showTip,
    hide: hideTip,
  } = useAnchoredTip({ width: 224, aboveAt: 130 });

  const renderDefs = () => {
    switch (rarity) {
      case "broken":
        return (
          <radialGradient id={`eg${uid}`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#9e968d" stopOpacity="0.7" />
            <stop offset="45%" stopColor="#6d645c" />
            <stop offset="100%" stopColor="#3a352f" />
          </radialGradient>
        );
      case "common":
        return (
          <radialGradient id={`eg${uid}`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#b8b0a8" stopOpacity="0.8" />
            <stop offset="40%" stopColor="#8a8078" />
            <stop offset="100%" stopColor="#4a4540" />
          </radialGradient>
        );
      // Белое яйцо (оценка 5–6): светлая скорлупа без цветного оттенка.
      // Свечение тоже белое — на тёмном фоне оно читается как «норм»,
      // а не как выцветшее серое (слово владельца 12.11.2026).
      case "normal":
        return (
          <radialGradient id={`eg${uid}`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#e9e9f3" />
            <stop offset="100%" stopColor="#a6a6ba" />
          </radialGradient>
        );
      case "rare":
        return (
          <>
            <radialGradient id={`eg${uid}`} cx="35%" cy="30%" r="80%">
              <stop offset="0%" stopColor="#a0e8ff" stopOpacity="0.9" />
              <stop offset="30%" stopColor="#40b8d8" />
              <stop offset="100%" stopColor="#1a4a6a" />
            </radialGradient>
            <linearGradient id={`egR${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </>
        );
      case "epic":
        return (
          <>
            <radialGradient id={`eg${uid}`} cx="35%" cy="30%" r="80%">
              <stop offset="0%" stopColor="#d8a0ff" stopOpacity="0.85" />
              <stop offset="35%" stopColor="#8a30c0" />
              <stop offset="100%" stopColor="#2a0a50" />
            </radialGradient>
            <radialGradient id={`egG${uid}`} cx="30%" cy="25%" r="50%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </>
        );
      // perfect (10/10) выглядит как золотое: владелец 11.11.2026 попросил
      // «тоже золотой у 10/10», отдельная подпись — в RARITY_META.
      case "perfect":
      case "legendary":
        return (
          <>
            <radialGradient id={`eg${uid}`} cx="35%" cy="30%" r="80%">
              <stop offset="0%" stopColor="#ffe8a0" stopOpacity="0.95" />
              <stop offset="30%" stopColor="#d4a020" />
              <stop offset="100%" stopColor="#7a5a00" />
            </radialGradient>
            <linearGradient id={`egR${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </>
        );
      case "mythic":
        return (
          <>
            {/* Радужный перелив: шесть стопов разного оттенка по диагонали.
                Однотонный сине-фиолетовый читался как тёмное эпическое — проверено 18.10.2026 */}
            <linearGradient id={`eg${uid}`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#ff4fa3" />
              <stop offset="22%" stopColor="#a05cff" />
              <stop offset="44%" stopColor="#3f8cff" />
              <stop offset="62%" stopColor="#3fd8d0" />
              <stop offset="80%" stopColor="#5fe08a" />
              <stop offset="100%" stopColor="#ffd166" />
            </linearGradient>
            <radialGradient id={`egN${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff60a0" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#60a0ff" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#60ff90" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`egR${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.45" />
            </linearGradient>
          </>
        );
      default:
        return (
          <radialGradient id={`eg${uid}`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="25%" stopColor={c} />
            <stop offset="100%" stopColor="#1a1a2e" />
          </radialGradient>
        );
    }
  };

  // Мелкие детали (точки, «чешуйки», ромбы) убраны: на 22 px они читались как
  // грязь и артефакты, особенно на золотом яйце (замечание владельца 11.11.2026).
  // Остались чистый градиент, обводка и один мягкий блик.
  const renderBody = () => {
    const shell = `url(#eg${uid})`;
    const EGG = "M32 3 C 19 3 8 22 8 38 C 8 53 19 61 32 61 C 45 61 56 53 56 38 C 56 22 45 3 32 3 Z";
    switch (rarity) {
      case "broken":
        return (
          <>
            <path d={EGG} fill={shell} stroke="#5c5650" strokeWidth="1.5" />
            <path
              d="M22 12 L29 25 L23 33 L34 41 L28 55"
              fill="none"
              stroke="#2b2724"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M43 17 L54 22 L50 30 L42 24 Z" fill="#1a1a24" />
          </>
        );
      case "common":
        return <path d={EGG} fill={shell} stroke="#6a6058" strokeWidth="1.5" />;
      case "normal":
        return <path d={EGG} fill={shell} stroke="#ffffff" strokeWidth="1.5" />;
      case "rare":
        return (
          <>
            <path d={EGG} fill={shell} stroke="#2a7a9a" strokeWidth="1.5" />
            <path d={EGG} fill={`url(#egR${uid})`} />
          </>
        );
      case "epic":
        return (
          <>
            <path d={EGG} fill={shell} stroke="#6a10a0" strokeWidth="1.5" />
            <path d={EGG} fill={`url(#egG${uid})`} />
          </>
        );
      case "perfect":
      case "legendary":
        return (
          <>
            <path d={EGG} fill={shell} stroke="#b08010" strokeWidth="1.5" />
            <path d={EGG} fill={`url(#egR${uid})`} />
          </>
        );
      case "mythic":
        return (
          <>
            <path d={EGG} fill={shell} stroke="#8060ff" strokeWidth="1.5" />
            <path d={EGG} fill={`url(#egN${uid})`} />
            <path d={EGG} fill={`url(#egR${uid})`} />
          </>
        );
      default:
        return <path d={EGG} fill={c} stroke={c} strokeWidth="1.5" />;
    }
  };

  return (
    <span
      ref={anchorRef}
      className={
        "group/egg relative inline-flex transition-transform duration-200 hover:scale-110 " +
        className
      }
      style={{ width: size, height: size }}
      onMouseEnter={showTip}
      onMouseLeave={hideTip}
    >
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        aria-label={`Редкость: ${meta.ru}`}
        role="img"
        style={{
          filter:
            rarity === "common" || rarity === "broken"
              ? undefined
              : `drop-shadow(0 0 ${rarity === "mythic" ? 8 : 5}px ${c})`,
        }}
      >
        <defs>{renderDefs()}</defs>
        {renderBody()}
      </svg>
      {tip && tipPos &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            className="egg-tip pointer-events-none fixed z-[80] w-56 rounded-btn border border-white/10 bg-night-900/95 p-2 text-center shadow-card"
            style={{
              left: tipPos.x,
              top: tipPos.y,
              transform: tipPos.above ? "translateY(-100%)" : "none",
            }}
          >
            <span className="block font-display text-xs font-extrabold" style={{ color: c }}>
              {meta.ru}
            </span>
            <span className="mt-0.5 block whitespace-pre-line text-xs leading-snug text-ink-dim">
              {hintText}
            </span>
          </span>,
          document.body,
        )}
    </span>
  );
}
