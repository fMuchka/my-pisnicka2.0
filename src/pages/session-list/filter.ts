import type { Session } from '../../lib/session';
import type { SessionFilters, SessionSort, SortField } from './types';

type ListedSession = Pick<Session, 'name' | 'pin' | 'hostId' | 'isActive' | 'createdAt'>;

const matchesFilters = (session: ListedSession, filters: SessionFilters, userId: string) => {
  const query = filters.query.trim().toLocaleLowerCase('cs');
  const isOwned = session.hostId === userId;

  if (query && !session.name.toLocaleLowerCase('cs').includes(query)) return false;
  if (filters.role === 'owned' && !isOwned) return false;
  if (filters.role === 'joined' && isOwned) return false;
  if (filters.status === 'open' && !session.isActive) return false;
  if (filters.status === 'closed' && session.isActive) return false;

  return true;
};

const compareBy = (field: SortField, a: ListedSession, b: ListedSession) => {
  if (field === 'name') return a.name.localeCompare(b.name, 'cs');
  if (field === 'pin') return a.pin.localeCompare(b.pin);

  return (
    a.createdAt.seconds - b.createdAt.seconds || a.createdAt.nanoseconds - b.createdAt.nanoseconds
  );
};

export const filterAndSortSessions = <T extends ListedSession>(
  sessions: T[],
  filters: SessionFilters,
  sort: SessionSort,
  userId: string
): T[] => {
  const sign = sort.direction === 'asc' ? 1 : -1;

  return sessions
    .filter((session) => matchesFilters(session, filters, userId))
    .toSorted((a, b) => sign * compareBy(sort.field, a, b));
};

/** A new column sorts ascending; the current one flips direction. */
export const toggleSort = (sort: SessionSort, field: SortField): SessionSort =>
  sort.field === field
    ? { field, direction: sort.direction === 'asc' ? 'desc' : 'asc' }
    : { field, direction: 'asc' };
