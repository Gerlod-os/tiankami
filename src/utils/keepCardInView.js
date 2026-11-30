// Держит карточку игры в кадре. Панель быстрого просмотра меняет число
// колонок, сетка переставляется, и карточка уезжает — и при открытии, и при
// закрытии (слово владельца 30.11.2026: «пускай игра остаётся видима»).
export function keepCardInView(card) {
  if (!card) return;
  const box = card.getBoundingClientRect();
  const header = document.querySelector("header");
  const toolbar = document.querySelector("[data-catalog-toolbar]");
  // Верхняя граница — низ липкой полосы: под ней карточку не видно.
  const limit = Math.max(
    header ? header.getBoundingClientRect().bottom : 0,
    toolbar ? toolbar.getBoundingClientRect().bottom : 0,
  );
  const room = window.innerHeight - limit;
  let shift = 0;
  if (box.top < limit || box.height > room) {
    // Не влезла сверху или выше свободного места — выравниваем по верху.
    shift = box.top - limit - 12;
  } else if (box.bottom > window.innerHeight) {
    shift = box.bottom - window.innerHeight + 12;
  }
  if (!shift) return;
  window.scrollBy({ top: shift, behavior: "smooth" });
}
