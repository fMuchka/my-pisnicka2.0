import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';

type Row = { top: number; height: number };

/** `shift` is how far the rows between `from` and `to` step aside: the dragged row's height. */
type Drag = { from: number; to: number; offset: number; shift: number };

type DragSession = { from: number; startY: number; rows: Row[]; dragged: Row; maxOffset: number };

const center = (row: Row) => row.top + row.height / 2;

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
    setDrag({ from, to, offset, shift: dragged.height });
  });

  const end = useEffectEvent((commit: boolean) => {
    if (commit && drag && drag.from !== drag.to) onMove(drag.from, drag.to);
    session.current = null;
    setDrag(null);
  });

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (event: PointerEvent) => moveTo(event.clientY);
    const handleUp = () => end(true);
    const handleCancel = () => end(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [isDragging]);

  const startDrag = (index: number) => (event: ReactPointerEvent) => {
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
      from: index,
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
