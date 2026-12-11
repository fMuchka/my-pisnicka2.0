import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';

type Row = { top: number; height: number };

/** `shift` is how far the rows between `from` and `to` step aside: the dragged row's height. */
type Drag = { from: number; to: number; offset: number; shift: number };

/** `to` is kept here as well as in state, so a drop right after a move uses it before React renders it. */
type DragSession = {
  pointerId: number;
  from: number;
  to: number;
  startY: number;
  rows: Row[];
  dragged: Row;
  maxOffset: number;
};

const center = (row: Row) => row.top + row.height / 2;

/** How close to the list's top or bottom edge the pointer scrolls it, and how fast at most. */
const SCROLL_EDGE = 48;
const MAX_SCROLL_PER_FRAME = 12;

/** Pixels to scroll the list this frame: up near its top, down near its bottom, faster closer in. */
const getScrollStep = (list: HTMLElement, clientY: number) => {
  const { top, bottom } = list.getBoundingClientRect();
  // At most half the list each, so on a short list the top and bottom zones don't overlap.
  const edge = Math.min(SCROLL_EDGE, (bottom - top) / 2);
  if (edge <= 0) return 0;
  const speed = (depth: number) => Math.ceil((Math.min(depth, edge) / edge) * MAX_SCROLL_PER_FRAME);

  if (clientY < top + edge) return -speed(top + edge - clientY);
  if (clientY > bottom - edge) return speed(clientY - bottom + edge);
  return 0;
};

/** Where the dragged row lands: past every other row whose middle it has reached. */
const getDropIndex = (rows: Row[], from: number, draggedCenter: number) => {
  // Reaching, not passing: the drag is clamped to the list, so with rows of one height the dragged
  // row's middle can only just meet the first or last row's.
  return rows.filter((row, index) =>
    index < from ? center(row) < draggedCenter : index > from && center(row) <= draggedCenter
  ).length;
};

/** Drags list rows by a handle, shifting the other rows out of the way, and reports the move on drop. */
export function useDragReorder<T extends HTMLElement>(onMove: (from: number, to: number) => void) {
  const listRef = useRef<T>(null);
  const session = useRef<DragSession | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const isDragging = drag !== null;

  const moveTo = useEffectEvent((clientY: number) => {
    const list = listRef.current;
    const current = session.current;
    if (!list || !current) return;

    const { from, rows, dragged, maxOffset } = current;
    const offset = Math.min(
      Math.max(clientY + list.scrollTop - current.startY, -dragged.top),
      maxOffset
    );
    const to = getDropIndex(rows, from, center(dragged) + offset);
    current.to = to;
    setDrag({ from, to, offset, shift: dragged.height });
  });

  const end = useEffectEvent((commit: boolean) => {
    const current = session.current;
    if (commit && current && current.from !== current.to) onMove(current.from, current.to);
    session.current = null;
    setDrag(null);
  });

  useEffect(() => {
    if (!isDragging) return;

    let clientY: number | null = null;
    // Runs every frame, not on pointermove: a pointer held still at the edge has to keep scrolling.
    const scrollNearEdge = () => {
      const list = listRef.current;
      if (list && clientY !== null) {
        const before = list.scrollTop;
        list.scrollTop += getScrollStep(list, clientY);
        if (list.scrollTop !== before) moveTo(clientY);
      }
      frame = requestAnimationFrame(scrollNearEdge);
    };
    let frame = requestAnimationFrame(scrollNearEdge);

    // Only the pointer that started the drag moves or drops it: a second finger is ignored.
    const isDragPointer = (event: PointerEvent) => event.pointerId === session.current?.pointerId;
    const handleMove = (event: PointerEvent) => {
      if (!isDragPointer(event)) return;
      clientY = event.clientY;
      moveTo(clientY);
    };
    const handleUp = (event: PointerEvent) => {
      if (isDragPointer(event)) end(true);
    };
    const handleCancel = (event: PointerEvent) => {
      if (isDragPointer(event)) end(false);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [isDragging]);

  const startDrag = (index: number) => (event: ReactPointerEvent) => {
    // A second finger on another handle must not take over the drag already under way.
    if (session.current) {
      event.stopPropagation();
      return;
    }
    const list = listRef.current;
    if (!list || event.button !== 0) return;

    const rows = Array.from(list.children as HTMLCollectionOf<HTMLElement>, (row) => ({
      top: row.offsetTop,
      height: row.offsetHeight,
    }));
    const dragged = rows[index];
    const last = rows.at(-1);
    if (!dragged || !last) return;

    // Keeps the drawer from taking the drag as a swipe to close, and the mouse from selecting text.
    event.stopPropagation();
    event.preventDefault();

    session.current = {
      pointerId: event.pointerId,
      from: index,
      to: index,
      startY: event.clientY + list.scrollTop,
      rows,
      dragged,
      maxOffset: last.top + last.height - dragged.top - dragged.height,
    };
    setDrag({ from: index, to: index, offset: 0, shift: dragged.height });
  };

  /** Where the row would be if the drag dropped now. */
  const getPreviewIndex = (index: number) => {
    if (!drag) return index;
    const { from, to } = drag;
    if (index === from) return to;
    if (from < to && index > from && index <= to) return index - 1;
    if (to < from && index >= to && index < from) return index + 1;
    return index;
  };

  const getRowStyle = (index: number): CSSProperties | undefined => {
    if (!drag) return undefined;
    const shift = index === drag.from ? drag.offset : (getPreviewIndex(index) - index) * drag.shift;
    return shift ? { transform: `translateY(${shift}px)` } : undefined;
  };

  return { listRef, draggedIndex: drag?.from ?? null, startDrag, getRowStyle, getPreviewIndex };
}
