import type { SegmentOption } from '../../components/_core/segment-group/types';
import type { SessionFilters, SessionSort } from './types';

export const roleOptions: SegmentOption[] = [
  { value: 'all', label: 'Vše' },
  { value: 'owned', label: 'Vlastní' },
  { value: 'joined', label: 'Připojené' },
];

export const statusOptions: SegmentOption[] = [
  { value: 'all', label: 'Vše' },
  { value: 'open', label: 'Otevřené' },
  { value: 'closed', label: 'Uzavřené' },
];

export const DEFAULT_FILTERS: SessionFilters = { query: '', role: 'all', status: 'all' };
export const DEFAULT_SORT: SessionSort = { field: 'createdAt', direction: 'desc' };
