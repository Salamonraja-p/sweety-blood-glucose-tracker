import { describe, it, expect } from 'vitest';
import { reportRows } from './exportReport';
describe('report workbook data', () => {
  it('exports only the selected report without user or token fields', () => {
    const report = { from: '2026-10-01T00:00:00Z', to: '2026-10-16T00:00:00Z', highest: 130, lowest: 100, total: 1, average: 115, token: 'do-not-export', user: { password: 'do-not-export' }, readings: [{ readingDate: '2026-10-15T00:00:00Z', slot: 'AFTER_LUNCH', value: 130, userId: 'private-id' }] };
    const rows = reportRows(report, 'month-to-date');
    expect(rows).toContainEqual(['2026-10-15', 'After lunch', 130]);
    expect(rows).toContainEqual(['Average (mg/dl)', 115]);
    expect(JSON.stringify(rows)).not.toContain('do-not-export');
    expect(JSON.stringify(rows)).not.toContain('private-id');
  });
});
