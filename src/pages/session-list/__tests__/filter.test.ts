import { describe, expect, it } from 'vitest';
import { Timestamp } from 'firebase/firestore';
import { DEFAULT_FILTERS, DEFAULT_SORT } from '../constants';
import { filterAndSortSessions, toggleSort } from '../filter';

const session = (
  name: string,
  pin: string,
  hostId: string,
  isActive: boolean,
  seconds: number
) => ({
  name,
  pin,
  hostId,
  isActive,
  createdAt: new Timestamp(seconds, 0),
});

const sessions = [
  session('Táborák', '1111', 'me', true, 300),
  session('Chata', '3333', 'other', false, 100),
  session('Čajovna', '2222', 'me', false, 200),
];

const names = (list: { name: string }[]) => list.map((s) => s.name);

describe('filterAndSortSessions', () => {
  it('lists the newest first by default', () => {
    expect(names(filterAndSortSessions(sessions, DEFAULT_FILTERS, DEFAULT_SORT, 'me'))).toEqual([
      'Táborák',
      'Čajovna',
      'Chata',
    ]);
  });

  it('searches names, ignoring case', () => {
    const filters = { ...DEFAULT_FILTERS, query: ' TÁB ' };

    expect(names(filterAndSortSessions(sessions, filters, DEFAULT_SORT, 'me'))).toEqual([
      'Táborák',
    ]);
  });

  it('filters by role and status', () => {
    const owned = { ...DEFAULT_FILTERS, role: 'owned' as const };
    const joined = { ...DEFAULT_FILTERS, role: 'joined' as const };
    const ownedClosed = { ...owned, status: 'closed' as const };
    const open = { ...DEFAULT_FILTERS, status: 'open' as const };

    expect(names(filterAndSortSessions(sessions, owned, DEFAULT_SORT, 'me'))).toEqual([
      'Táborák',
      'Čajovna',
    ]);
    expect(names(filterAndSortSessions(sessions, joined, DEFAULT_SORT, 'me'))).toEqual(['Chata']);
    expect(names(filterAndSortSessions(sessions, ownedClosed, DEFAULT_SORT, 'me'))).toEqual([
      'Čajovna',
    ]);
    expect(names(filterAndSortSessions(sessions, open, DEFAULT_SORT, 'me'))).toEqual(['Táborák']);
  });

  it('sorts names the Czech way and pins as text', () => {
    const byName = { field: 'name' as const, direction: 'asc' as const };
    const byPinDesc = { field: 'pin' as const, direction: 'desc' as const };

    expect(names(filterAndSortSessions(sessions, DEFAULT_FILTERS, byName, 'me'))).toEqual([
      'Čajovna',
      'Chata',
      'Táborák',
    ]);
    expect(names(filterAndSortSessions(sessions, DEFAULT_FILTERS, byPinDesc, 'me'))).toEqual([
      'Chata',
      'Čajovna',
      'Táborák',
    ]);
  });
});

describe('toggleSort', () => {
  it('flips the current column and starts a new one ascending', () => {
    expect(toggleSort({ field: 'name', direction: 'asc' }, 'name')).toEqual({
      field: 'name',
      direction: 'desc',
    });
    expect(toggleSort({ field: 'name', direction: 'desc' }, 'pin')).toEqual({
      field: 'pin',
      direction: 'asc',
    });
  });
});
