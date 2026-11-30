import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useAnchoredTip } from "../utils/useAnchoredTip";
import { statusDescription } from "../utils/statusDescriptions";

// Подсказка статуса: как у яйца и тега — портал в body, наведение мыши и тап.
// Для статуса без текста возвращаем обычный элемент без интерактивности.
export function StatusHint({
  status,
  className = "",
  children,
  stopClick = false,
  hoverOnly = false,
}) {
  const text = statusDescription(status);
  const { anchorRef, open, pos, show, hide } = useAnchoredTip({
    width: 224,
    aboveAt: 140,
  });
  const timer = useRef(0);
  const later = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(show, 100);
  };
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!text) return <span className={className}>{children}</span>;

  return (
    <>
      <span
        ref={anchorRef}
        className={className + " cursor-help"}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") later();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") {
            cancel();
            hide();
          }
        }}
        onClick={(e) => {
          if (hoverOnly) return;
          // Чипс статуса внутри ссылки карточки: тап должен открыть подсказку,
          // а не уводить на страницу игры.
          if (stopClick) {
            e.stopPropagation();
            e.preventDefault();
          }
          cancel();
          if (open) hide();
          else show();
        }}
      >
        {children}
      </span>
      {open && pos && typeof document !== "undefined" &&
        createPortal(
          <span
            role="tooltip"
            className="pointer-events-none fixed z-[80] rounded-btn border border-white/10 bg-night-900/95 p-2.5 text-xs leading-snug text-ink shadow-card"
            style={{
              left: pos.x,
              top: pos.y,
              width: pos.width,
              transform: pos.above ? "translateY(-100%)" : "none",
            }}
          >
            {text}
          </span>,
          document.body,
        )}
    </>
  );
}
