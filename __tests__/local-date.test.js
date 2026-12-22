import api from '../src/api/client';
import { checkInToday, getMyStreak } from '../src/api/streaks';
import { localToday } from '../src/lib/localDate';

jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { get: jest.fn(async () => ({ data: {} })), post: jest.fn(async () => ({ data: {} })) },
}));

test('the day is the one on this phone, even late in the evening', () => {
  expect(localToday(new Date(2026, 11, 22, 23, 30))).toBe('2026-12-22');
  expect(localToday(new Date(2026, 0, 3, 0, 5))).toBe('2026-01-03');
});

test('check-in and streak both send that day', async () => {
  const params = { date: localToday() };
  await checkInToday();
  await getMyStreak();
  expect(api.post).toHaveBeenCalledWith('/streaks/checkin', null, { params });
  expect(api.get).toHaveBeenCalledWith('/streaks/me', { params });
});
