import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
const require = createRequire(import.meta.url);
const { validateReading, validateFilters, validateId } = require('../src/validators/reading');
const valid = { readingDate: '2026-10-15', slot: 'MORNING', value: 100 };
describe('authoritative reading validation', () => {
  it.each([undefined, null, '', '  '])('requires value %s', value => expect(() => validateReading({ ...valid, value })).toThrow('Please enter a glucose value.'));
  it.each([[39], [601], [100.1], [true], [[]], ['hello']])('rejects invalid value %s', value => expect(() => validateReading({ ...valid, value })).toThrow('Value must be between 40 and 600 mg/dl.'));
  it.each([40, 600])('allows boundary %s', value => expect(validateReading({ ...valid, value }).value).toBe(value));
  it('normalizes date-only storage to UTC midnight', () => expect(validateReading(valid).readingDate.toISOString()).toBe('2026-10-15T00:00:00.000Z'));
  it('rejects future dates', () => expect(() => validateReading({ ...valid, readingDate: '2999-01-01' })).toThrow('Date cannot be in the future.'));
  it('validates UUIDs', () => expect(() => validateId('bad')).toThrow('Invalid reading ID.'));
  it.each([{ page: '1.5' }, { page: '-1' }, { limit: '101' }, { slot: 'BAD' }, { from: '2026-10-20', to: '2026-10-15' }])('rejects invalid filters %j', query => expect(() => validateFilters(query)).toThrow());
  it('uses an inclusive end date in filters', () => expect(validateFilters({ to: '2026-10-15' }).filters.readingDate.lt.toISOString()).toBe('2026-10-16T00:00:00.000Z'));
});
