import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

const KEY_ATTRIBUTE = 'data-virtual-key';

type UseVirtualizedListOptions<T> = {
  items: T[];
  /** Row heights are remembered by key, so they survive filtering and reordering. */
  getKey: (item: T) => string;
  /** Height used for rows that haven't been rendered (and measured) yet. */
  estimateHeight: number;
  /** Rows rendered beyond each edge of the viewport, so fast scrolling doesn't flash blank space. */
  overscan?: number;
};

export type VirtualRow<T> = { item: T; key: string; index: number };

/** Index of the last row whose top is at or above `offset`. `tops` is sorted ascending. */
function findRowAt(tops: number[], offset: number) {
  let low = 0;
  let high = tops.length - 2;

  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((tops[middle] ?? 0) <= offset) low = middle;
    else high = middle - 1;
  }

  return low;
}

/**
 * Renders only the rows in and near the viewport of a scrolling container. Rows may have any
 * height: each rendered row is measured, and unmeasured rows count as `estimateHeight`.
 *
 * Put `containerRef` on the scrolling element, a `topSpacer` and `bottomSpacer` tall element
 * before and after the rows, and spread `rowProps(key)` on each row.
 */
export function useVirtualizedList<T>({
  items,
  getKey,
  estimateHeight,
  overscan = 3,
}: UseVirtualizedListOptions<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(() => new Map());

  const keys = useMemo(() => items.map(getKey), [items, getKey]);

  // tops[i] is where row i starts; the last entry is the total height.
  const tops = useMemo(() => {
    let top = 0;
    const result = [top];
    for (const key of keys) {
      top += heights.get(key) ?? estimateHeight;
      result.push(top);
    }
    return result;
  }, [keys, heights, estimateHeight]);

  const rowTop = (index: number) => tops[index] ?? 0;
  const totalHeight = rowTop(keys.length);
  // The stored scrollTop goes stale when the list shrinks (e.g. a new search while scrolled
  // down) until the browser fires its own scroll event, and could point past the last row.
  const offset = Math.min(scrollTop, Math.max(0, totalHeight - containerHeight));

  let startIndex = 0;
  let endIndex = 0;
  if (keys.length > 0) {
    startIndex = Math.max(0, findRowAt(tops, offset) - overscan);
    endIndex = Math.min(keys.length, findRowAt(tops, offset + containerHeight) + 1 + overscan);
  }

  const rows: VirtualRow<T>[] = items
    .slice(startIndex, endIndex)
    .map((item, i) => ({ item, key: getKey(item), index: startIndex + i }));

  // The ResizeObserver callbacks run outside render, so they read the latest layout from refs.
  const heightsRef = useRef(heights);
  const layoutRef = useRef({ keys, tops });
  const containerElementRef = useRef<HTMLElement | null>(null);
  const rowObserverRef = useRef<ResizeObserver | null>(null);

  useLayoutEffect(() => {
    layoutRef.current = { keys, tops };
  }, [keys, tops]);

  const measureRows = useCallback(
    (entries: ResizeObserverEntry[]) => {
      const { keys: currentKeys, tops: currentTops } = layoutRef.current;
      const container = containerElementRef.current;
      let next: Map<string, number> | null = null;
      let shiftAboveViewport = 0;

      for (const entry of entries) {
        const key = entry.target.getAttribute(KEY_ATTRIBUTE);
        const height = entry.borderBoxSize[0]?.blockSize;
        if (key === null || height === undefined) continue;

        const previous = heightsRef.current.get(key) ?? estimateHeight;
        if (height === previous && heightsRef.current.has(key)) continue;

        next ??= new Map(heightsRef.current);
        next.set(key, height);

        // A row above the viewport changing height pushes everything in view up or down. Shift the
        // scroll position by the same amount so what the user is looking at stays put.
        const index = currentKeys.indexOf(key);
        if (container && index !== -1 && (currentTops[index] ?? 0) < container.scrollTop) {
          shiftAboveViewport += height - previous;
        }
      }

      if (!next) return;
      heightsRef.current = next;
      setHeights(next);
      if (container && shiftAboveViewport !== 0) container.scrollTop += shiftAboveViewport;
    },
    [estimateHeight]
  );

  const rowRef = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      rowObserverRef.current ??= new ResizeObserver(measureRows);
      const observer = rowObserverRef.current;
      observer.observe(element);
      return () => observer.unobserve(element);
    },
    [measureRows]
  );

  useEffect(() => () => rowObserverRef.current?.disconnect(), []);

  const containerRef = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    containerElementRef.current = element;
    // The hook corrects the scroll position itself; the browser's own scroll anchoring would
    // apply the same correction a second time.
    element.style.overflowAnchor = 'none';
    setScrollTop(element.scrollTop);
    setContainerHeight(element.clientHeight);

    const handleScroll = () => setScrollTop(element.scrollTop);
    const resizeObserver = new ResizeObserver(() => setContainerHeight(element.clientHeight));
    element.addEventListener('scroll', handleScroll, { passive: true });
    resizeObserver.observe(element);

    return () => {
      element.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      if (containerElementRef.current === element) containerElementRef.current = null;
    };
  }, []);

  const rowProps = useCallback((key: string) => ({ ref: rowRef, [KEY_ATTRIBUTE]: key }), [rowRef]);

  return {
    containerRef,
    rowProps,
    rows,
    topSpacer: rowTop(startIndex),
    bottomSpacer: totalHeight - rowTop(endIndex),
  };
}
