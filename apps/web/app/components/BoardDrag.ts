/**
 * Dragging a card to another column (owner, 29 Nov 2026: "i want to be able to drag cards from one section to
 * another"). Cards carry data-drag="<item id>", drop targets data-drop="<column key>" (the columns, the Sections look's
 * groups, and on a phone the row of column links, since the other columns are off-screen).
 *
 * A mouse picks a card up once it moves 6px. A finger picks it up after a 300ms hold without moving; moving first is a
 * scroll, as it always was (the page, or the board sideways). While a card is held: a copy follows the pointer, the
 * card itself is dimmed in place (nothing on the page moves), the column under the pointer is marked, and the board
 * scrolls sideways near its edges. No animation flies the card anywhere, so Reduce Motion has nothing to stop.
 */
import { useEffect, useRef, useState } from "react";

const HOLD_MS = 300;
const SLOP = 8;
const EDGE = 48;

export function useBoardDrag(
  root: React.RefObject<HTMLElement | null>,
  { enabled, onDrop }: { enabled: boolean; onDrop: (itemId: string, column: string) => void },
) {
  const [dragging, setDragging] = useState<string | null>(null);
  const drop = useRef(onDrop);
  drop.current = onDrop;
  useEffect(() => {
    if (!enabled) return;
    // The board as it is now: React may have replaced the element since this ran, so it is looked up on each press.
    let el = root.current as HTMLElement;
    let start: { x: number; y: number; id: string; card: HTMLElement; pointer: number; touch: boolean } | null = null;
    let held = false;
    let timer = 0;
    let ghost: HTMLElement | null = null;
    let over: HTMLElement | null = null;
    let at = { x: 0, y: 0 };
    let offset = { x: 0, y: 0 };
    let raf = 0;
    let swallowClick = false;

    const targetAt = (x: number, y: number) => {
      const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop]");
      if (hit && el.contains(hit)) return hit;
      // A column is as tall as its cards: below a short one's last card still counts as that column.
      for (const col of el.querySelectorAll<HTMLElement>(".ix-column[data-drop]")) {
        const r = col.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top) return col;
      }
      return null;
    };
    const mark = (t: HTMLElement | null) => {
      if (t === over) return;
      over?.classList.remove("is-drop-over");
      over = t;
      over?.classList.add("is-drop-over");
    };
    const pickUp = () => {
      if (!start) return;
      held = true;
      const box = start.card.getBoundingClientRect();
      // Under a mouse the copy is held where it was picked up; under a finger it rides above the fingertip, so the
      // column (or the column's link) it is over stays in sight.
      offset = start.touch ? { x: at.x - box.left, y: Math.min(box.height, 120) + 28 } : { x: at.x - box.left, y: at.y - box.top };
      ghost = start.card.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("id");
      ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      ghost.classList.add("ix-ghost");
      ghost.setAttribute("aria-hidden", "true");
      ghost.style.width = `${box.width}px`;
      // Inside the board (fixed, so its scrolling doesn't clip it), where the look's card styles still apply.
      el.appendChild(ghost);
      move();
      start.card.classList.add("is-lifted");
      el.classList.add("is-dragging");
      setDragging(start.id);
      if (start.touch) navigator.vibrate?.(10);
      raf = requestAnimationFrame(edgeScroll);
    };
    const move = () => {
      if (ghost) ghost.style.transform = `translate(${at.x - offset.x}px, ${at.y - offset.y}px)`;
      mark(targetAt(at.x, at.y));
    };
    // Near the board's sideways edges, the board scrolls; near the window's top or bottom, the page does.
    const edgeScroll = () => {
      if (!held) return;
      const strip = el.querySelector<HTMLElement>(".ix-columns");
      if (strip) {
        const r = strip.getBoundingClientRect();
        if (at.y > r.top && at.y < r.bottom) {
          if (at.x < r.left + EDGE) strip.scrollLeft -= 14;
          else if (at.x > r.right - EDGE) strip.scrollLeft += 14;
        }
      }
      if (at.y < EDGE) window.scrollBy(0, -12);
      else if (at.y > window.innerHeight - EDGE) window.scrollBy(0, 12);
      mark(targetAt(at.x, at.y));
      raf = requestAnimationFrame(edgeScroll);
    };
    const end = (commit: boolean) => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      if (held && start) {
        const t = commit ? targetAt(at.x, at.y) : null;
        swallowClick = true;
        setTimeout(() => (swallowClick = false), 400);
        if (t?.dataset.drop) drop.current(start.id, t.dataset.drop);
      }
      ghost?.remove();
      ghost = null;
      mark(null);
      start?.card.classList.remove("is-lifted");
      el.classList.remove("is-dragging");
      held = false;
      start = null;
      setDragging(null);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || start) return;
      const board = root.current;
      const card = (e.target as HTMLElement).closest<HTMLElement>("[data-drag]");
      if (!board || !card || !board.contains(card)) return;
      el = board;
      // A tick box or a menu inside a row is its own control.
      if ((e.target as HTMLElement).closest("button, input, summary, [role=menu]")) return;
      at = { x: e.clientX, y: e.clientY };
      start = { x: e.clientX, y: e.clientY, id: card.dataset.drag!, card, pointer: e.pointerId, touch: e.pointerType !== "mouse" };
      if (start.touch) timer = window.setTimeout(pickUp, HOLD_MS);
    };
    const onMove = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.pointer) return;
      at = { x: e.clientX, y: e.clientY };
      if (held) {
        e.preventDefault();
        move();
        return;
      }
      const far = Math.hypot(e.clientX - start.x, e.clientY - start.y) > (start.touch ? SLOP : 6);
      if (!far) return;
      // A finger that moves before the hold is a scroll; a mouse that moves is a drag.
      if (start.touch) end(false);
      else pickUp();
    };
    const onUp = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.pointer) return;
      at = { x: e.clientX, y: e.clientY };
      end(true);
    };
    const onCancel = () => end(false);
    // Once a card is held, a finger moving must not scroll the page under it (iOS needs this on touchmove itself).
    const onTouchMove = (e: TouchEvent) => {
      if (held) e.preventDefault();
    };
    // The click that ends a drag doesn't open the card.
    const onClick = (e: MouseEvent) => {
      if (swallowClick) {
        e.preventDefault();
        e.stopPropagation();
        swallowClick = false;
      }
    };
    // The long press doesn't bring up the link's own menu.
    const onContext = (e: Event) => {
      if (start?.touch) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && held) end(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("click", onClick, true);
    document.addEventListener("contextmenu", onContext);
    window.addEventListener("keydown", onKey);
    const readyEl = root.current;
    readyEl?.setAttribute("data-drag-ready", "1");
    return () => {
      readyEl?.removeAttribute("data-drag-ready");
      end(false);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("contextmenu", onContext);
      window.removeEventListener("keydown", onKey);
    };
  }, [root, enabled]);
  return dragging;
}
