import { buildWeek, greeting } from '../src/lib/streaks';

const wednesday = new Date('2026-07-08T15:00:00');

test('the row is the last seven days, ending today', () => {
  const week = buildWeek(null, wednesday);
  expect(week.map((d) => d.label)).toEqual(['T', 'F', 'S', 'S', 'M', 'T', 'W']);
  expect(week.some((d) => d.future)).toBe(false);
});

test('a seven-day run fills every dot', () => {
  const week = buildWeek({ currentStreak: 7, lastCheckinDate: '2026-07-08' }, wednesday);
  expect(week.every((d) => d.done)).toBe(true);
});

test('today is highlighted when not yet checked in', () => {
  const week = buildWeek({ currentStreak: 2, lastCheckinDate: '2026-07-07' }, wednesday);
  expect(week[6].today).toBe(true);
  expect(week[5].done).toBe(true);
  expect(week[4].done).toBe(true);
  expect(week[3].done).toBe(false);
});

test('greeting follows the clock', () => {
  expect(greeting(new Date('2026-07-08T08:00:00'))).toBe('Good morning');
  expect(greeting(new Date('2026-07-08T14:00:00'))).toBe('Good afternoon');
  expect(greeting(new Date('2026-07-08T20:00:00'))).toBe('Good evening');
});
