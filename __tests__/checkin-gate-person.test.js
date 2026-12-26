// Two people can share one phone: one person's skipped check-in must not
// silence the other's.
import { getPromptedDay, localDay, markPromptedToday } from '../src/lib/checkinGate';

const mockSaved = {};
jest.mock('../src/lib/storage', () => ({
  getItemAsync: jest.fn(async (key) => mockSaved[key] ?? null),
  setItemAsync: jest.fn(async (key, value) => {
    mockSaved[key] = value;
  }),
}));

test('the day is remembered for the person it was asked of', async () => {
  await markPromptedToday('margaret');

  expect(await getPromptedDay('margaret')).toBe(localDay());
  expect(await getPromptedDay('tom')).toBeNull();
});

test("a store that is full and still holds yesterday's day does not ask again", async () => {
  const store = require('../src/lib/storage');
  await markPromptedToday('ruth', new Date(2026, 11, 22));
  store.setItemAsync.mockRejectedValueOnce(new Error('full'));
  await markPromptedToday('ruth', new Date(2026, 11, 23));

  expect(await getPromptedDay('ruth')).toBe('2026-12-23');
});
