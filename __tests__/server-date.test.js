import { timeAgo } from '../src/lib/copy';
import { parseServerDate } from '../src/lib/serverDate';

test('reads a server time without a zone as UTC', () => {
  expect(parseServerDate('2026-12-22T14:49:50').toISOString()).toBe('2026-12-22T14:49:50.000Z');
});

test('keeps a zone the server did send', () => {
  expect(parseServerDate('2026-12-22T14:49:50+02:00').toISOString()).toBe('2026-12-22T12:49:50.000Z');
});

test('returns null for nothing and for a broken date', () => {
  expect(parseServerDate(null)).toBeNull();
  expect(parseServerDate('not-a-date')).toBeNull();
});

test('a six hour old server time says six hours, in any time zone', () => {
  expect(timeAgo('2026-12-22T12:00:00', new Date('2026-12-22T18:00:00Z'))).toBe('6 hours ago');
});
