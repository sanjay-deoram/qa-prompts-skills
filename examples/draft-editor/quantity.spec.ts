import { describe, expect, it } from 'vitest';
import { isValidQuantity } from './quantity.mjs';

describe('isValidQuantity', () => {
  it.each([
    { value: 0, valid: false },
    { value: 1, valid: true },
    { value: 100, valid: true },
    { value: 101, valid: false },
    { value: 2.5, valid: false },
  ])('DRAFT_RULE_01 answers $valid to a quantity of $value', ({ value, valid }) => {
    expect(isValidQuantity(value)).toBe(valid);
  });
});
