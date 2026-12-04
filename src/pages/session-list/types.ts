export type SortField = 'name' | 'createdAt' | 'pin';
export type SortDirection = 'asc' | 'desc';
export type SessionSort = { field: SortField; direction: SortDirection };

export type RoleFilter = 'all' | 'owned' | 'joined';
export type StatusFilter = 'all' | 'open' | 'closed';

export type SessionFilters = {
  query: string;
  role: RoleFilter;
  status: StatusFilter;
};
