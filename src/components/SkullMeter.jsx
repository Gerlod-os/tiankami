import { createPortal } from "react-dom";
import { FaSkull } from "react-icons/fa";
import { skullCount, skullHint, skullTier } from "../utils/skulls";
import { useAnchoredTip } from "../utils/useAnchoredTip";

// Три фиксированных слота: заполненные — цвет ступени, пустые — приглушены.
// Так сложность читается заполнением (1/3, 2/3, 3/3), а не пересчётом иконок.
export function SkullMeter({ complexity = 0, className = "" }) {
  const c = Number(complexity) || 0;
  const filled = skullCount(c);
  const tier = skullTier(c).key;
  const { anchorRef, open, pos, show, hide } = useAnchoredTip({
    width: 196,
    aboveAt: 90,
  });

  if (!filled) return null;

  return (
    <span
      ref={anchorRef}
      role="img"
      aria-label={skullHint(c)}
      className={"inline-flex items-center gap-0.5 " + className}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      {[0, 1, 2].map((i) => (
        <FaSkull
          key={i}
          aria-hidden="true"
          className={"skull " + (i < filled ? `skull-tone-${tier}` : "skull-empty")}
        />
      ))}
      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            role="tooltip"
            className="pointer-events-none fixed z-[80] rounded-btn border border-white/10 bg-night-900/95 p-2.5 text-center text-xs leading-snug text-ink shadow-card"
            style={{
              left: pos.x,
              top: pos.y,
              width: pos.width,
              transform: pos.above ? "translateY(-100%)" : "none",
            }}
          >
            {skullHint(c)}
          </span>,
          document.body,
        )}
    </span>
  );
}
