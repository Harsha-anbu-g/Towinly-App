import { forgetPerson } from '../src/lib/forgetPerson';

const mockStore = new Map();
jest.mock('../src/lib/storage', () => ({
  getItemAsync: async (k) => mockStore.get(k) ?? null,
  setItemAsync: async (k, v) => void mockStore.set(k, v),
  deleteItemAsync: async (k) => void mockStore.delete(k),
}));

test('after an account is deleted this phone keeps nothing about it, and everything about the others', async () => {
  const kept = ['towin-blocked-', 'towin-location-', 'towin-ai-consent-'];
  const seen = ['connections', 'trust-steps', 'updates'];
  for (const who of ['margaret', 'rose']) {
    for (const k of kept) mockStore.set(k + who, 'x');
    for (const c of seen) mockStore.set(`towin-seen-${who}-${c}`, 'x');
  }
  await forgetPerson('margaret');
  expect([...mockStore.keys()].filter((k) => k.includes('margaret'))).toEqual([]);
  expect(mockStore.size).toBe(6);
});
