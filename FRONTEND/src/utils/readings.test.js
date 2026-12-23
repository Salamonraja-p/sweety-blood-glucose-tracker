import { describe, it, expect } from 'vitest';
import { validateReading, today } from './readings';
describe('reading validation', () => {
  it('requires a reading value', () => expect(validateReading('', today())).toBe('Please enter a glucose value.'));
  it.each([39, 601, 100.5, 'hello'])('rejects invalid glucose %s', value => expect(validateReading(value, today())).toBe('Value must be between 40 and 600 mg/dl.'));
  it.each([40, 600])('accepts inclusive boundary %s', value => expect(validateReading(value, today())).toBe(''));
  it('rejects future dates', () => expect(validateReading(100, '2999-01-01')).toBe('Date cannot be in the future.'));
});
