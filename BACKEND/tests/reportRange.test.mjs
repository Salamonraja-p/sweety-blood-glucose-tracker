import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
const require = createRequire(import.meta.url);
const { reportRange } = require('../src/utils/reportRange');
describe('report calendar boundaries', () => {
  it('includes exactly one complete date without timezone shifts', () => {
    const { from, to } = reportRange('daily', '2026-10-15');
    expect(from.toISOString()).toBe('2026-10-15T00:00:00.000Z');
    expect(to.toISOString()).toBe('2026-10-16T00:00:00.000Z');
  });
  it('starts month-to-date on the first and includes the selected date', () => {
    const { from, to } = reportRange('month-to-date', '2026-10-15');
    expect(from.toISOString().slice(0, 10)).toBe('2026-10-01');
    expect(to.toISOString().slice(0, 10)).toBe('2026-10-16');
  });
  it('handles previous month across a year boundary', () => {
    const { from, to } = reportRange('previous-month', '2026-01-15');
    expect(from.toISOString().slice(0, 10)).toBe('2025-12-01');
    expect(to.toISOString().slice(0, 10)).toBe('2026-01-01');
  });
  it('handles leap-year February', () => {
    const { from, to } = reportRange('previous-month', '2024-03-15');
    expect((to - from) / 86400000).toBe(29);
  });
  it.each(['2026-02-30', 'garbage', '2999-01-01'])('rejects invalid/future date %s', date => expect(() => reportRange('daily', date)).toThrow());
});
