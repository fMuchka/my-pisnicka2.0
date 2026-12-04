import { describe, expect, it } from 'vitest';
import { ratePassword } from '../passwordStrength';

describe('ratePassword', () => {
  it.each([
    ['', 'empty', 0],
    ['abc', 'weak', 0],
    ['abcdefgh', 'weak', 25],
    ['Abcdefgh', 'medium', 50],
    ['Abcdefg1', 'medium', 75],
    ['Abcdef1!', 'strong', 100],
  ])('rates %j as %s', (password, strength, percent) => {
    expect(ratePassword(password)).toEqual({ strength, percent });
  });
});
