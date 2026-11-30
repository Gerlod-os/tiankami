import { useCallback, useEffect, useRef, useState } from "react";

// Позиционирование портальной подсказки. Общее для подсказки тега и яйца:
// карточки и панели обрезают обычный absolutely-элемент, поэтому подсказка
// живёт в body, а координаты считаются от якоря и пересчитываются при скролле.
const GAP = 8;

export function useAnchoredTip({ width = 176, aboveAt = 130, side = "auto", anchorRef: externalRef } = {}) {
  const ownRef = useRef(null);
  const anchorRef = externalRef || ownRef;
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);

  const place = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (side === "right") {
      // На узком экране справа места нет — кладём подсказку над/под списком,
      // но не поверх него.
      if (window.innerWidth < 720) {
        const w = window.innerWidth - GAP * 2;
        const above = r.top > 220;
        setPos({
          x: GAP,
          width: w,
          y: above ? r.top - GAP : r.bottom + GAP,
          above,
        });
        return;
      }
      // Подсказка стоит справа от всего списка тегов. Если места мало,
      // сохраняем читаемую ширину и прижимаем к краю окна.
      const w = Math.min(width, Math.max(180, window.innerWidth - r.right - GAP * 2));
      const x = Math.max(GAP, Math.min(r.right + GAP, window.innerWidth - w - GAP));
      const y = Math.max(GAP, Math.min(r.top - 4, window.innerHeight - 160));
      setPos({ x, width: w, y, above: false });
      return;
    }
    const w = Math.min(width, window.innerWidth - GAP * 2);
    const x = Math.max(
      GAP,
      Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - GAP)
    );
    const above = r.top > aboveAt;
    setPos({ x, width: w, y: above ? r.top - GAP : r.bottom + GAP, above });
  }, [width, aboveAt, side]);

  const show = useCallback(() => {
    place();
    setOpen(true);
  }, [place]);
  const hide = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!anchorRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onMove = () => place();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onMove, { passive: true, capture: true });
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onMove, { capture: true });
      window.removeEventListener("resize", onMove);
    };
  }, [open, place]);

  return { anchorRef, open, pos, show, hide, setOpen };
}
