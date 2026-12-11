import { describe, expect, it } from 'vitest';
import { formatClosedSessionCount } from '../format';

describe('formatClosedSessionCount', () => {
  it.each([
    [1, '1 uzavřenou relaci'],
    [3, '3 uzavřené relace'],
    [5, '5 uzavřených relací'],
    [0, '0 uzavřených relací'],
  ])('formats %i', (count, expected) => {
    expect(formatClosedSessionCount(count)).toBe(expected);
  });
});
