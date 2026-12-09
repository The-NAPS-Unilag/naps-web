import { describe, it, expect } from 'vitest';
import { parseServerDate, parseLocalDate, isUpcoming, toLocalIso, addHours } from './dates';

describe('parseServerDate', () => {
  it('treats offset-less timestamps as UTC', () => {
    expect(parseServerDate('2026-03-01T09:30:00').toISOString()).toBe('2026-03-01T09:30:00.000Z');
  });
  it('keeps explicit offsets', () => {
    expect(parseServerDate('2026-03-01T09:30:00+01:00').toISOString()).toBe('2026-03-01T08:30:00.000Z');
    expect(parseServerDate('2026-03-01T09:30:00Z').toISOString()).toBe('2026-03-01T09:30:00.000Z');
  });
  it('accepts microseconds and a space separator', () => {
    expect(parseServerDate('2026-03-01 09:30:00.123456').toISOString()).toBe('2026-03-01T09:30:00.123Z');
  });
  it('returns null for junk', () => {
    expect(parseServerDate('')).toBeNull();
    expect(parseServerDate('not a date')).toBeNull();
  });
});

describe('parseLocalDate', () => {
  it('builds a local date without a UTC shift', () => {
    const d = parseLocalDate('2026-03-01');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 2, 1, 0]);
  });
  it('adds the time part', () => {
    const d = parseLocalDate('2026-03-01', '14:05');
    expect([d.getHours(), d.getMinutes()]).toEqual([14, 5]);
    expect(toLocalIso(d)).toBe('2026-03-01T14:05:00');
  });
});

describe('isUpcoming', () => {
  const now = new Date(2026, 2, 1, 12, 0);
  it('compares date and time, not just the day', () => {
    expect(isUpcoming({ date: '2026-03-01', time: '14:00' }, now)).toBe(true);
    expect(isUpcoming({ date: '2026-03-01', time: '09:00' }, now)).toBe(false);
    expect(isUpcoming({ date: '2026-02-28', time: '23:00' }, now)).toBe(false);
  });
  it('is false without a date', () => {
    expect(isUpcoming({}, now)).toBe(false);
  });
});

it('addHours', () => {
  expect(toLocalIso(addHours(parseLocalDate('2026-03-01', '23:30'), 1))).toBe('2026-03-02T00:30:00');
});
