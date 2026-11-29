import { formatCaseId, formatClinicalDate, formatDuration } from '../../src/utils/formatters';

describe('formatters', () => {
  it('formats clinical ISO date correctly to Indian localized format', () => {
    const formatted = formatClinicalDate('2026-11-28T10:00:00Z');
    expect(formatted).toMatch(/28/);
    expect(formatted).toMatch(/2026/);
  });

  it('formats duration string with units', () => {
    expect(formatDuration(45)).toBe('45 mins');
    expect(formatDuration(30)).toBe('30 mins');
  });

  it('normalizes case ID to uppercase', () => {
    expect(formatCaseId('ayj-2026-0142')).toBe('AYJ-2026-0142');
  });
});
