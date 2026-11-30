import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAnchoredTip } from "../utils/useAnchoredTip";

// Подсказка тега: наведение мыши и клик/касание.
// Если передан tag — клик ведёт в каталог с фильтром по этому тегу.
export function TagHint({ text, tag = "", className = "", children, ariaLabel, side = "auto", delay = 0, anchorRef: externalRef, onNavigate }) {
  const navigate = useNavigate();
  const { anchorRef, open, pos, show, hide } = useAnchoredTip({
    width: 224,
    aboveAt: 140,
    side,
    anchorRef: externalRef,
  });
  const ownButtonRef = useRef(null);
  const timer = useRef(0);
  const showLater = () => {
    window.clearTimeout(timer.current);
    if (delay > 0) timer.current = window.setTimeout(show, delay);
    else show();
  };
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const goToTag = () => {
    cancel();
    hide();
    onNavigate?.();
    navigate(`/catalog?tag=${encodeURIComponent(tag)}`);
  };

  return (
    <>
      {/* На тач-устройстве тап даёт focus. Если открывать по фокусу везде,
          следующий клик сразу закроет подсказку, поэтому фокус — только
          для клавиатуры на устройстве с наведением. */}
      <button
        ref={externalRef ? ownButtonRef : anchorRef}
        type="button"
        aria-label={ariaLabel || (tag ? `Фильтр по тегу ${tag}` : undefined)}
        aria-expanded={tag ? undefined : open}
        className={"cursor-pointer " + className}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") showLater();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") {
            cancel();
            hide();
          }
        }}
        onFocus={() => {
          if (window.matchMedia?.("(hover: hover)").matches) showLater();
        }}
        onBlur={() => {
          cancel();
          hide();
        }}
        onClick={() => {
          if (tag) {
            goToTag();
            return;
          }
          cancel();
          if (open) hide();
          else show();
        }}
      >
        {children}
      </button>
      {open && pos && text && typeof document !== "undefined" &&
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
