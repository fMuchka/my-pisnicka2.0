import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useVirtualizedList } from '../useVirtualizedList';

const ESTIMATE = 40;
const CONTAINER_HEIGHT = 400;

type Item = { id: string };

// jsdom has no layout, so the tests play the browser: they report sizes through this fake.
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly targets = new Set<Element>();

  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.add(target);
  }

  unobserve(target: Element) {
    this.targets.delete(target);
  }

  disconnect() {
    this.targets.clear();
  }

  report(target: Element, height: number) {
    const entry = { target, borderBoxSize: [{ blockSize: height, inlineSize: 300 }] };
    this.callback([entry as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
}

const makeItems = (count: number): Item[] =>
  Array.from({ length: count }, (_, index) => ({ id: `item-${index}` }));

const getKey = (item: Item) => item.id;

const makeContainer = () => {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientHeight', { configurable: true, value: CONTAINER_HEIGHT });
  return container;
};

const renderList = (initialItems: Item[], overscan = 0) => {
  const view = renderHook(
    ({ items }) => useVirtualizedList({ items, getKey, estimateHeight: ESTIMATE, overscan }),
    { initialProps: { items: initialItems } }
  );
  const container = makeContainer();
  act(() => {
    view.result.current.containerRef(container);
  });

  const scrollTo = (scrollTop: number) =>
    act(() => {
      container.scrollTop = scrollTop;
      container.dispatchEvent(new Event('scroll'));
    });

  const observerOf = (target: Element) =>
    FakeResizeObserver.instances.find((observer) => observer.targets.has(target))!;

  const resizeContainer = (height: number) =>
    act(() => {
      Object.defineProperty(container, 'clientHeight', { configurable: true, value: height });
      observerOf(container).report(container, height);
    });

  // Attaches the rendered rows like React would, then reports their heights.
  const measure = (heightOf: (key: string) => number) =>
    act(() => {
      for (const { key } of view.result.current.rows) {
        const row = document.createElement('li');
        const { ref, ...attributes } = view.result.current.rowProps(key);
        for (const [name, value] of Object.entries(attributes)) row.setAttribute(name, value);
        ref(row);
        observerOf(row).report(row, heightOf(key));
      }
    });

  return {
    result: view.result,
    rerender: view.rerender,
    container,
    scrollTo,
    resizeContainer,
    measure,
  };
};

const keys = (rows: { key: string }[]) => rows.map((row) => row.key);
const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => `item-${from + index}`);

describe('useVirtualizedList', () => {
  beforeEach(() => {
    FakeResizeObserver.instances = [];
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the rows that fill the container at the top', () => {
    const { result } = renderList(makeItems(100));

    expect(keys(result.current.rows)).toEqual(range(0, 11));
    expect(result.current.topSpacer).toBe(0);
    expect(result.current.bottomSpacer).toBe(89 * ESTIMATE);
  });

  it('includes the row peeking in at the bottom when scrolled by part of a row', () => {
    const { result, scrollTo } = renderList(makeItems(100));

    scrollTo(20);

    const lastRow = result.current.rows.at(-1)!;
    expect((lastRow.index + 1) * ESTIMATE).toBeGreaterThanOrEqual(20 + CONTAINER_HEIGHT);
  });

  it('moves the rows and spacers with the scroll position', () => {
    const { result, scrollTo } = renderList(makeItems(100));

    scrollTo(400);

    expect(result.current.rows[0]?.key).toBe('item-10');
    expect(result.current.topSpacer).toBe(400);
    const renderedHeight = result.current.rows.length * ESTIMATE;
    expect(result.current.topSpacer + renderedHeight + result.current.bottomSpacer).toBe(
      100 * ESTIMATE
    );
  });

  it('renders extra rows beyond each edge with overscan', () => {
    const { result, scrollTo } = renderList(makeItems(100), 3);

    scrollTo(400);

    expect(keys(result.current.rows)).toEqual(range(7, 24));
  });

  it('stops at the last item when scrolled to the bottom', () => {
    const { result, scrollTo } = renderList(makeItems(100));

    scrollTo(100 * ESTIMATE - CONTAINER_HEIGHT);

    expect(result.current.rows.at(-1)?.key).toBe('item-99');
    expect(result.current.bottomSpacer).toBe(0);
  });

  it('follows the container when it resizes', () => {
    const { result, resizeContainer } = renderList(makeItems(100));

    resizeContainer(200);

    expect(keys(result.current.rows)).toEqual(range(0, 6));
  });

  it('uses measured heights instead of the estimate', () => {
    const { result, scrollTo, measure } = renderList(makeItems(100));

    measure(() => 80);
    scrollTo(400);

    // The first 11 rows are 80px, so 400px down is the start of row 5.
    expect(result.current.rows[0]?.key).toBe('item-5');
    expect(result.current.topSpacer).toBe(400);
  });

  it('keeps the view still when a row above it turns out taller than estimated', () => {
    const { result, container, scrollTo, measure } = renderList(makeItems(100), 3);

    scrollTo(400);
    // Rows 7–9 are rendered as overscan above the viewport; row 7 is really 100px, not 40px.
    measure((key) => (key === 'item-7' ? 100 : ESTIMATE));

    expect(container.scrollTop).toBe(460);
    expect(result.current.rows.some((row) => row.key === 'item-10')).toBe(true);
  });

  it('remembers heights by key when the list is filtered', () => {
    const items = makeItems(100);
    const { result, rerender, scrollTo, measure } = renderList(items);

    measure((key) => (key === 'item-3' ? 120 : ESTIMATE));
    rerender({ items: items.filter((item) => item.id !== 'item-0') });
    scrollTo(300);

    // item-3 moved to index 2 (80–200px) and kept its 120px, so 300px down is item-6 (280px).
    // With the estimate it would be item-8.
    expect(result.current.rows[0]?.key).toBe('item-6');
    expect(result.current.topSpacer).toBe(280);
  });

  it('still renders rows when the list shrinks while scrolled down', () => {
    const { result, rerender, scrollTo } = renderList(makeItems(100));

    scrollTo(2000);
    rerender({ items: makeItems(6) });

    expect(keys(result.current.rows)).toEqual(range(0, 6));
    expect(result.current.topSpacer).toBe(0);
  });

  it('renders nothing for an empty list', () => {
    const { result } = renderList([]);

    expect(result.current.rows).toEqual([]);
    expect(result.current.topSpacer).toBe(0);
    expect(result.current.bottomSpacer).toBe(0);
  });
});
