import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PlaylistEntry } from '../../../playlistEntries';
import { ReorderSongsDrawer } from '../ReorderSongsDrawer';

const entry = (refId: string, title: string, artist: string): PlaylistEntry => ({
  songRef: { id: refId, sourceSongId: title, position: 0 },
  song: { id: title, title, artist, ownerId: 'u1' },
});

const entries = [
  entry('r1', 'Vlaštovky', 'Traband'),
  entry('r2', 'Home', 'Edward Sharpe'),
  entry('r3', 'Amerika', 'Traband'),
];

const renderDrawer = (onSave = vi.fn().mockResolvedValue(undefined)) => {
  const onClose = vi.fn();
  render(
    <ReorderSongsDrawer
      playlistName="Táborák"
      entries={entries}
      onSave={onSave}
      onClose={onClose}
    />
  );
  return { onSave, onClose };
};

const shownTitles = () =>
  within(screen.getByRole('list', { name: 'Písně' }))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.song-title')?.textContent);

const shownPositions = () =>
  within(screen.getByRole('list', { name: 'Písně' }))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.position')?.textContent);

const ROW_HEIGHT = 50;

// jsdom has no layout, so each row gets a fixed height, stacked from the top of the list.
const stubRowLayout = () =>
  within(screen.getByRole('list', { name: 'Písně' }))
    .getAllByRole('listitem')
    .forEach((item, index) => {
      Object.defineProperty(item, 'offsetTop', { configurable: true, value: index * ROW_HEIGHT });
      Object.defineProperty(item, 'offsetHeight', { configurable: true, value: ROW_HEIGHT });
    });

const dragHandle = (index: number) => screen.getAllByTestId('drag-handle')[index]!;

// Shows `height` pixels of the list from the top of the viewport, scrolled to `scrollTop`,
// which stays between 0 and the end of the rows as on a real element.
const stubListViewport = (height: number, scrollTop = 0) => {
  const list = screen.getByRole('list', { name: 'Písně' });
  const maxScrollTop = entries.length * ROW_HEIGHT - height;
  let value = scrollTop;
  list.getBoundingClientRect = () => DOMRect.fromRect({ y: 0, height });
  Object.defineProperty(list, 'scrollTop', {
    configurable: true,
    get: () => value,
    set: (next: number) => {
      value = Math.min(Math.max(next, 0), maxScrollTop);
    },
  });
  return list;
};

describe('ReorderSongsDrawer', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('moves songs up and down, then saves the new order', async () => {
    const user = userEvent.setup();
    const { onSave, onClose } = renderDrawer();

    expect(screen.getByRole('button', { name: 'Uložit pořadí' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Posunout Vlaštovky výš' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Posunout Amerika níž' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Posunout Amerika výš' }));
    await user.click(screen.getByRole('button', { name: 'Posunout Vlaštovky níž' }));
    expect(shownTitles()).toEqual(['Amerika', 'Vlaštovky', 'Home']);

    await user.click(screen.getByRole('button', { name: 'Uložit pořadí' }));

    expect(onSave).toHaveBeenCalledWith(['r3', 'r1', 'r2']);
    expect(onClose).toHaveBeenCalled();
  });

  it('sorts by artist, then title', async () => {
    const user = userEvent.setup();
    const { onSave } = renderDrawer();

    await user.click(screen.getByRole('button', { name: 'Seřadit podle interpreta a názvu' }));
    expect(shownTitles()).toEqual(['Home', 'Amerika', 'Vlaštovky']);

    await user.click(screen.getByRole('button', { name: 'Uložit pořadí' }));
    expect(onSave).toHaveBeenCalledWith(['r2', 'r3', 'r1']);
  });

  it('drags a song by its handle to a new place, then saves the new order', async () => {
    const user = userEvent.setup();
    const { onSave } = renderDrawer();
    stubRowLayout();

    fireEvent.pointerDown(dragHandle(0), { button: 0, clientY: 25 });
    fireEvent.pointerMove(window, { clientY: 25 + 2 * ROW_HEIGHT });
    expect(shownPositions()).toEqual(['3.', '1.', '2.']);
    fireEvent.pointerUp(window);
    expect(shownTitles()).toEqual(['Home', 'Amerika', 'Vlaštovky']);
    expect(shownPositions()).toEqual(['1.', '2.', '3.']);

    stubRowLayout();
    fireEvent.pointerDown(dragHandle(2), { button: 0, clientY: 125 });
    fireEvent.pointerMove(window, { clientY: 0 });
    fireEvent.pointerUp(window);
    expect(shownTitles()).toEqual(['Vlaštovky', 'Home', 'Amerika']);

    stubRowLayout();
    fireEvent.pointerDown(dragHandle(2), { button: 0, clientY: 125 });
    fireEvent.pointerMove(window, { clientY: 125 - 1.2 * ROW_HEIGHT });
    fireEvent.pointerUp(window);
    expect(shownTitles()).toEqual(['Vlaštovky', 'Amerika', 'Home']);

    await user.click(screen.getByRole('button', { name: 'Uložit pořadí' }));
    expect(onSave).toHaveBeenCalledWith(['r1', 'r3', 'r2']);
  });

  it('keeps the order when a drag does not pass the middle of the next song, or is cancelled', () => {
    renderDrawer();
    stubRowLayout();

    fireEvent.pointerDown(dragHandle(0), { button: 0, clientY: 25 });
    fireEvent.pointerMove(window, { clientY: 25 + 0.4 * ROW_HEIGHT });
    fireEvent.pointerUp(window);

    fireEvent.pointerDown(dragHandle(0), { button: 0, clientY: 25 });
    fireEvent.pointerMove(window, { clientY: 25 + 2 * ROW_HEIGHT });
    fireEvent.pointerCancel(window);

    expect(shownTitles()).toEqual(['Vlaštovky', 'Home', 'Amerika']);
    expect(screen.getByRole('button', { name: 'Uložit pořadí' })).toBeDisabled();
  });

  it('scrolls the list while a song is held near its bottom edge', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    renderDrawer();
    stubRowLayout();
    const list = stubListViewport(2 * ROW_HEIGHT);

    fireEvent.pointerDown(dragHandle(0), { button: 0, clientY: 25 });
    fireEvent.pointerMove(window, { clientY: 2 * ROW_HEIGHT - 1 });
    expect(shownPositions()).toEqual(['2.', '1.', '3.']);

    act(() => vi.advanceTimersByTime(200));
    expect(list.scrollTop).toBeGreaterThan(0);
    expect(shownPositions()).toEqual(['3.', '1.', '2.']);

    fireEvent.pointerUp(window);
    expect(shownTitles()).toEqual(['Home', 'Amerika', 'Vlaštovky']);
  });

  it('scrolls the list up while a song is held near its top edge, up to the first song', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    renderDrawer();
    stubRowLayout();
    const list = stubListViewport(2 * ROW_HEIGHT, ROW_HEIGHT);
    const lastRow = within(list).getAllByRole('listitem')[2]!;

    fireEvent.pointerDown(dragHandle(2), { button: 0, clientY: 75 });
    fireEvent.pointerMove(window, { clientY: 1 });
    expect(shownPositions()).toEqual(['1.', '3.', '2.']);

    act(() => vi.advanceTimersByTime(200));
    expect(list.scrollTop).toBe(0);
    expect(shownPositions()).toEqual(['2.', '3.', '1.']);
    // The pointer is now further up than the list's first song: the row stops at the top.
    expect(lastRow.style.transform).toBe(`translateY(${-2 * ROW_HEIGHT}px)`);

    fireEvent.pointerUp(window);
    expect(shownTitles()).toEqual(['Amerika', 'Vlaštovky', 'Home']);
  });

  it('scrolls a list shorter than both edge zones down when held in its lower half', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    renderDrawer();
    stubRowLayout();
    const list = stubListViewport(60);

    fireEvent.pointerDown(dragHandle(0), { button: 0, clientY: 25 });
    fireEvent.pointerMove(window, { clientY: 40 });
    act(() => vi.advanceTimersByTime(200));

    expect(list.scrollTop).toBeGreaterThan(0);
    fireEvent.pointerUp(window);
  });

  it('stays open with an error when saving fails', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer(vi.fn().mockRejectedValue(new Error('x')));

    await user.click(screen.getByRole('button', { name: 'Posunout Home výš' }));
    await user.click(screen.getByRole('button', { name: 'Uložit pořadí' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Pořadí se nepodařilo uložit.');
    expect(onClose).not.toHaveBeenCalled();
  });
});
