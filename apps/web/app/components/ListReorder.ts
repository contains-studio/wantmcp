/**
 * Shared vertical drag-to-reorder hook for Agenda sections and flat lists (Checklist, List, Sheet).
 *
 * Groups carry `data-reorder-group="<groupKey>"`, draggable items carry `data-reorder-item="<itemId>"`,
 * and drag handles carry `data-reorder-handle`.
 *
 * - Mouse: 6px slop on `[data-reorder-handle]`, or anywhere non-interactive on the item when `rowDrag` is true.
 * - Touch on `[data-reorder-handle]`: instant drag after 4px slop (no 300ms delay; handle has `touch-action: none`).
 * - Touch on non-interactive row areas when `rowDrag` is true: 300ms long-press (moving >= 8px cancels so scrolling works).
 * - Keyboard: `ArrowUp` / `ArrowDown` when focus is inside `[data-reorder-handle]` moves the item 1 slot and keeps focus.
 * - Zero flying animations (respects `prefers-reduced-motion`).
 */
import { useEffect, useRef, useState } from "react";
import { moveItemInList } from "~/lib/reorder";

const HOLD_MS = 300;
const TOUCH_ROW_SLOP = 8;
const TOUCH_HANDLE_SLOP = 4;
const MOUSE_SLOP = 6;
const EDGE = 48;
const INTERACTIVE = "button, input, a.check-toggle, summary, [role=menu], select, textarea, [data-reorder-skip]";

export interface ReorderMeta {
  movedId: string;
  toIndex: number;
  total: number;
}

export function useListReorder(
  root: React.RefObject<HTMLElement | null>,
  {
    enabled,
    rowDrag = false,
    onReorder,
  }: {
    enabled: boolean;
    rowDrag?: boolean;
    onReorder: (groupKey: string, itemIds: string[], meta: ReorderMeta) => void;
  },
) {
  const [dragging, setDragging] = useState<string | null>(null);
  const reorderRef = useRef(onReorder);
  reorderRef.current = onReorder;

  useEffect(() => {
    if (!enabled) return;

    let el = root.current;
    const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
    const latestByGroup = new Map<string, { domIds: string[]; nextIds: string[]; at: number }>();
    const observer = el ? new MutationObserver(() => latestByGroup.clear()) : null;
    observer?.observe(el!, { childList: true, subtree: true });
    let start: {
      x: number;
      y: number;
      id: string;
      item: HTMLElement;
      group: HTMLElement;
      groupKey: string;
      pointer: number;
      touch: boolean;
      fromHandle: boolean;
    } | null = null;
    let held = false;
    let timer = 0;
    let ghost: HTMLElement | null = null;
    let dropMark: { el: HTMLElement; cls: "is-drop-before" | "is-drop-after" } | null = null;
    let pendingTargetIndex: number | null = null;
    let at = { x: 0, y: 0 };
    let offset = { x: 0, y: 0 };
    let raf = 0;
    let swallowClick = false;

    const groupItemsOf = (group: HTMLElement): HTMLElement[] =>
      Array.from(group.querySelectorAll<HTMLElement>("[data-reorder-item]")).filter(
        (node) => !node.classList.contains("reorder-ghost") && node.closest("[data-reorder-group]") === group,
      );

    const clearDropMark = () => {
      if (dropMark) {
        dropMark.el.classList.remove(dropMark.cls);
        dropMark = null;
      }
      pendingTargetIndex = null;
    };

    const setDropMark = (target: HTMLElement, cls: "is-drop-before" | "is-drop-after") => {
      if (dropMark && dropMark.el === target && dropMark.cls === cls) return;
      if (dropMark) dropMark.el.classList.remove(dropMark.cls);
      dropMark = { el: target, cls };
      target.classList.add(cls);
    };

    const updateDropIndicator = () => {
      if (!start) return;
      const items = groupItemsOf(start.group);
      const ids = items.map((n) => n.dataset.reorderItem!).filter(Boolean);
      const fromIndex = ids.indexOf(start.id);
      if (fromIndex === -1 || items.length <= 1) {
        clearDropMark();
        return;
      }

      let insertAt = items.length;
      for (let i = 0; i < items.length; i++) {
        const r = items[i]!.getBoundingClientRect();
        if (at.y < r.top + r.height / 2) {
          insertAt = i;
          break;
        }
      }

      if (insertAt === fromIndex || insertAt === fromIndex + 1) {
        clearDropMark();
        return;
      }

      pendingTargetIndex = insertAt > fromIndex ? insertAt - 1 : insertAt;
      if (insertAt < items.length) {
        setDropMark(items[insertAt]!, "is-drop-before");
      } else {
        setDropMark(items[items.length - 1]!, "is-drop-after");
      }
    };

    const move = () => {
      if (ghost) ghost.style.transform = `translate(${at.x - offset.x}px, ${at.y - offset.y}px)`;
      updateDropIndicator();
    };

    const edgeScroll = () => {
      if (!held) return;
      if (at.y < EDGE) window.scrollBy(0, -12);
      else if (at.y > window.innerHeight - EDGE) window.scrollBy(0, 12);
      updateDropIndicator();
      raf = requestAnimationFrame(edgeScroll);
    };

    const pickUp = () => {
      if (!start || !el) return;
      held = true;
      const box = start.item.getBoundingClientRect();
      offset = start.touch && !start.fromHandle
        ? { x: at.x - box.left, y: Math.min(box.height, 96) + 20 }
        : { x: at.x - box.left, y: at.y - box.top };

      ghost = start.item.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("id");
      ghost.removeAttribute("data-reorder-item");
      ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      ghost.querySelectorAll("[data-reorder-item]").forEach((n) => n.removeAttribute("data-reorder-item"));
      ghost.classList.add("reorder-ghost");
      ghost.setAttribute("aria-hidden", "true");
      ghost.style.width = `${box.width}px`;
      el.appendChild(ghost);

      move();
      start.item.classList.add("is-lifted");
      el.classList.add("is-reordering");
      setDragging(start.id);
      if (start.touch) navigator.vibrate?.(10);
      raf = requestAnimationFrame(edgeScroll);
    };

    const end = (commit: boolean) => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      if (held && start) {
        if (commit) updateDropIndicator();
        const targetIndex = commit ? pendingTargetIndex : null;
        const group = start.group;
        const groupKey = start.groupKey;
        const movedId = start.id;
        swallowClick = true;
        setTimeout(() => (swallowClick = false), 400);

        if (targetIndex !== null) {
          latestByGroup.delete(groupKey);
          const ids = groupItemsOf(group).map((n) => n.dataset.reorderItem!).filter(Boolean);
          const nextIds = moveItemInList(ids, movedId, targetIndex);
          if (nextIds.some((id, i) => id !== ids[i])) {
            reorderRef.current(groupKey, nextIds, { movedId, toIndex: targetIndex, total: ids.length });
          }
        }
      }
      ghost?.remove();
      ghost = null;
      clearDropMark();
      start?.item.classList.remove("is-lifted");
      el?.classList.remove("is-reordering");
      held = false;
      start = null;
      setDragging(null);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || start) return;
      const container = root.current;
      if (!container) return;
      const target = e.target as HTMLElement | null;
      if (!target || !container.contains(target)) return;

      const handle = target.closest<HTMLElement>("[data-reorder-handle]");
      const fromHandle = !!handle && container.contains(handle);
      if (!fromHandle) {
        if (!rowDrag) return;
        if (target.closest(INTERACTIVE)) return;
      }

      const item = target.closest<HTMLElement>("[data-reorder-item]");
      const group = item?.closest<HTMLElement>("[data-reorder-group]");
      if (!item || !group || !container.contains(group)) return;
      const id = item.dataset.reorderItem;
      const groupKey = group.dataset.reorderGroup;
      if (!id || !groupKey) return;
      if (groupItemsOf(group).length <= 1) return;

      el = container;
      const touch = e.pointerType !== "mouse";
      at = { x: e.clientX, y: e.clientY };
      start = { x: e.clientX, y: e.clientY, id, item, group, groupKey, pointer: e.pointerId, touch, fromHandle };

      if (touch && !fromHandle) {
        timer = window.setTimeout(pickUp, HOLD_MS);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.pointer) return;
      at = { x: e.clientX, y: e.clientY };
      if (held) {
        e.preventDefault();
        move();
        return;
      }
      const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      const slop = start.touch ? (start.fromHandle ? TOUCH_HANDLE_SLOP : TOUCH_ROW_SLOP) : MOUSE_SLOP;
      if (dist < slop) return;

      if (start.touch && !start.fromHandle) {
        // Finger moved before 300ms hold completed -> cancel so normal scrolling works.
        end(false);
      } else {
        // Mouse drag or instant touch drag on [data-reorder-handle].
        e.preventDefault();
        pickUp();
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.pointer) return;
      at = { x: e.clientX, y: e.clientY };
      end(true);
    };

    const onCancel = () => end(false);

    const onTouchMove = (e: TouchEvent) => {
      if (held || (start?.touch && start.fromHandle)) e.preventDefault();
    };

    const onClick = (e: MouseEvent) => {
      if (swallowClick) {
        e.preventDefault();
        e.stopPropagation();
        swallowClick = false;
      }
    };

    const onContext = (e: Event) => {
      if (start?.touch) e.preventDefault();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && held) {
        e.preventDefault();
        end(false);
        return;
      }
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      const container = root.current;
      if (!container) return;
      const target = e.target as HTMLElement | null;
      const handle = target?.closest<HTMLElement>("[data-reorder-handle]");
      if (!handle || !container.contains(handle)) return;
      const item = handle.closest<HTMLElement>("[data-reorder-item]");
      const group = item?.closest<HTMLElement>("[data-reorder-group]");
      if (!item || !group || !container.contains(group)) return;
      const movedId = item.dataset.reorderItem;
      const groupKey = group.dataset.reorderGroup;
      if (!movedId || !groupKey) return;

      const items = groupItemsOf(group);
      const domIds = items.map((n) => n.dataset.reorderItem!).filter(Boolean);
      const cached = latestByGroup.get(groupKey);
      const now = performance.now();
      const useCached = cached && now - cached.at < 500 && sameIds(cached.domIds, domIds);
      if (cached && !useCached) latestByGroup.delete(groupKey);
      const ids = useCached ? cached.nextIds : domIds;
      const fromIndex = ids.indexOf(movedId);
      if (fromIndex === -1 || ids.length <= 1) return;

      const toIndex = fromIndex + (e.key === "ArrowUp" ? -1 : 1);
      if (toIndex < 0 || toIndex >= ids.length) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      if (e.repeat) return;
      const nextIds = moveItemInList(ids, movedId, toIndex);
      latestByGroup.set(groupKey, { domIds, nextIds, at: now });
      reorderRef.current(groupKey, nextIds, { movedId, toIndex, total: ids.length });
      requestAnimationFrame(() => {
        const selector = `[data-reorder-item="${CSS.escape(movedId)}"] [data-reorder-handle]`;
        root.current?.querySelector<HTMLElement>(selector)?.focus();
      });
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
    readyEl?.setAttribute("data-reorder-ready", "1");

    return () => {
      observer?.disconnect();
      latestByGroup.clear();
      readyEl?.removeAttribute("data-reorder-ready");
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
  }, [root, enabled, rowDrag]);

  return dragging;
}
