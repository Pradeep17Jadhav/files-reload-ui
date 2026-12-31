import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { announce } from "uireload";
import { moveItem, moveItems } from "../lib/lists";
import { T } from "../text/en";
import { isMainPress } from "./pointer";

interface Props<Item> {
  items: readonly Item[];
  keyOf(item: Item): string | number;
  nameOf(item: Item): string;
  /** The items in their new order. Without it, nothing can be moved. */
  onOrder?: ((items: Item[]) => void) | undefined;
  /** Items that move along when one of them is grabbed. */
  together?: (item: Item) => boolean;
  children(item: Item, index: number): ReactNode;
  className: string;
  label?: string;
  listRef?: Ref<HTMLUListElement>;
}

/** Fingers have to rest this long before they grab, so that they can still scroll. */
const HOLD = 260;
const NEAR_EDGE = 56;

interface Drag {
  x: number;
  y: number;
  index: number;
  timer: ReturnType<typeof setTimeout> | undefined;
  ghost: HTMLElement | null;
  /** Where the pointer holds the picture that follows it. */
  offset: { x: number; y: number };
  to: number;
  frame: number;
  stop: AbortController;
}

const scrolls = (from: HTMLElement): HTMLElement => {
  for (let at: HTMLElement | null = from; at; at = at.parentElement) {
    const { overflowY, overflowX } = getComputedStyle(at);
    if ((/auto|scroll/.test(overflowY) && at.scrollHeight > at.clientHeight) || (/auto|scroll/.test(overflowX) && at.scrollWidth > at.clientWidth)) return at;
  }
  return document.documentElement;
};

/** A list whose items can be grabbed and put anywhere: with a mouse, a finger held still, or Shift and the arrow keys. */
export function Sortable<Item>({ items, keyOf, nameOf, onOrder, together, children, className, label, listRef }: Props<Item>) {
  const drag = useRef<Drag | null>(null);
  const latest = useRef({ items, together, onOrder });
  latest.current = { items, together, onOrder };
  /** The click that follows a drag must not choose the page. */
  const swallow = useRef(false);

  const end = (list: HTMLElement | null, drop: boolean) => {
    const now = drag.current;
    if (!now) return;
    drag.current = null;
    clearTimeout(now.timer);
    cancelAnimationFrame(now.frame);
    now.stop.abort();
    if (!now.ghost) return;
    now.ghost.remove();
    list?.removeAttribute("data-dragging");
    for (const child of list?.children ?? []) for (const name of ["data-dragged", "data-drop"]) child.removeAttribute(name);
    if (!drop) return;
    const { items: all, together: group, onOrder: save } = latest.current;
    const grabbed = all[now.index];
    if (grabbed === undefined) return;
    const next = moveItems(all, (item) => item === grabbed || (!!group?.(grabbed) && group(item)), now.to);
    if (next.some((item, i) => item !== all[i])) {
      save?.(next);
      announce(T.pages.movedTo(nameOf(grabbed), next.indexOf(grabbed) + 1, next.length));
    }
  };
  useEffect(() => () => end(null, false), []); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = (list: HTMLUListElement) => {
    const now = drag.current!;
    const { items: all, together: group } = latest.current;
    const grabbed = all[now.index]!;
    const element = list.children[now.index] as HTMLElement;
    const rect = element.getBoundingClientRect();
    const many = group?.(grabbed) ? all.filter(group).length : 1;
    const ghost = element.cloneNode(true) as HTMLElement;
    const holder = document.createElement("div");
    holder.className = "drag-ghost";
    holder.setAttribute("aria-hidden", "true");
    holder.inert = true;
    holder.style.width = `${rect.width}px`;
    if (many > 1) holder.dataset["count"] = String(many);
    holder.append(...ghost.childNodes);
    document.body.append(holder);
    now.ghost = holder;
    now.offset = { x: now.x - rect.left, y: now.y - rect.top };
    list.setAttribute("data-dragging", "");
    [...list.children].forEach((child, i) => {
      if (i === now.index || (many > 1 && group!(all[i]!))) child.setAttribute("data-dragged", "");
    });
    getSelection()?.removeAllRanges();
    const box = scrolls(list);
    const follow = () => {
      if (drag.current !== now) return;
      holder.style.transform = `translate(${now.x - now.offset.x}px, ${now.y - now.offset.y}px)`;
      const page = box === document.documentElement;
      const edge = page ? { top: 0, left: 0, bottom: innerHeight, right: innerWidth } : box.getBoundingClientRect();
      const pull = (at: number, low: number, high: number) => (at < low + NEAR_EDGE ? at - low - NEAR_EDGE : at > high - NEAR_EDGE ? at - high + NEAR_EDGE : 0) / 5;
      box.scrollBy(pull(now.x, edge.left, edge.right), pull(now.y, edge.top, edge.bottom));
      mark(list, now);
      now.frame = requestAnimationFrame(follow);
    };
    follow();
  };

  const mark = (list: HTMLUListElement, now: Drag) => {
    const boxes = [...list.children].map((child) => child.getBoundingClientRect());
    const inLine = boxes.length > 1 && boxes[0]!.left === boxes[1]!.left;
    // The nearest item, where a row counts before the place in it.
    let best = 0;
    let least = Infinity;
    boxes.forEach((box, i) => {
      const dx = Math.max(box.left - now.x, 0, now.x - box.right);
      const dy = Math.max(box.top - now.y, 0, now.y - box.bottom);
      const far = inLine ? dy : dy * 10 + dx;
      if (far < least) [best, least] = [i, far];
    });
    const box = boxes[best]!;
    const after = inLine ? now.y > box.top + box.height / 2 : now.x > box.left + box.width / 2;
    now.to = best + (after ? 1 : 0);
    [...list.children].forEach((child, i) => {
      if (i === best) child.setAttribute("data-drop", `${inLine ? "row" : "column"}-${after ? "after" : "before"}`);
      else child.removeAttribute("data-drop");
    });
  };

  const down = (event: PointerEvent<HTMLUListElement>) => {
    const list = event.currentTarget;
    const item = (event.target as HTMLElement).closest("li");
    if (!onOrder || items.length < 2 || !isMainPress(event) || !item || item.parentElement !== list) return;
    if ((event.target as HTMLElement).closest("[data-no-drag]")) return;
    end(list, false);
    swallow.current = false;
    const finger = event.pointerType === "touch";
    const stop = new AbortController();
    const { signal } = stop;
    const now: Drag = {
      x: event.clientX, y: event.clientY, index: [...list.children].indexOf(item), timer: undefined, ghost: null, offset: { x: 0, y: 0 }, to: 0, frame: 0, stop,
    };
    drag.current = now;
    if (finger) now.timer = setTimeout(() => begin(list), HOLD);
    const start = { x: now.x, y: now.y };
    const { pointerId } = event;
    addEventListener("pointermove", (move) => {
      if (move.pointerId !== pointerId) return;
      now.x = move.clientX;
      now.y = move.clientY;
      if (now.ghost) return;
      const far = Math.hypot(now.x - start.x, now.y - start.y);
      if (finger ? far > 10 : far > 5) {
        if (finger) end(list, false);
        else begin(list);
      }
    }, { signal });
    addEventListener("pointerup", (up) => {
      if (up.pointerId !== pointerId) return;
      swallow.current = now.ghost !== null;
      // The click comes right after this, if it comes at all.
      setTimeout(() => { swallow.current = false; });
      end(list, true);
    }, { signal });
    addEventListener("pointercancel", () => end(list, false), { signal });
    addEventListener("keydown", (key) => {
      if (key.key !== "Escape" || !now.ghost) return;
      key.preventDefault();
      key.stopPropagation();
      end(list, false);
    }, { signal, capture: true });
    // Once a page hangs on the finger, the finger no longer scrolls and no menu opens.
    addEventListener("touchmove", (touch) => { if (now.ghost && touch.cancelable) touch.preventDefault(); }, { signal, passive: false });
    addEventListener("contextmenu", (menu) => { if (finger) menu.preventDefault(); }, { signal });
  };

  const click = (event: MouseEvent) => {
    if (!swallow.current) return;
    swallow.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const key = (event: KeyboardEvent<HTMLUListElement>) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    const item = (event.target as HTMLElement).closest("li");
    if (!by || !onOrder || !event.shiftKey || !item || item.parentElement !== event.currentTarget) return;
    const index = [...event.currentTarget.children].indexOf(item);
    const to = index + by;
    if (to < 0 || to >= items.length) return;
    event.preventDefault();
    onOrder(moveItem(items, index, to));
    announce(T.pages.movedTo(nameOf(items[index]!), to + 1, items.length));
  };

  return (
    <ul ref={listRef} className={className} aria-label={label} data-sortable={(!!onOrder && items.length > 1) || undefined}
      onPointerDown={down} onClickCapture={click} onKeyDown={key} onDragStart={(event) => event.preventDefault()}>
      {items.map((item, index) => <li key={keyOf(item)}>{children(item, index)}</li>)}
    </ul>
  );
}
