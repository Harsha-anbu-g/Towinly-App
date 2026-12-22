import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react-native';
import api from '../src/api/client';
import { useUpdatesFeed } from '../src/lib/updatesFeed';

jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { get: jest.fn(async () => ({ data: [] })) },
}));

const MINUTE = 60_000;
const user = { userId: 'u1', role: 'BOTH' };

function Feed({ active }) {
  useUpdatesFeed(user, { active });
  return null;
}

async function mount(active) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const ui = (on) => (
    <QueryClientProvider client={client}>
      <Feed active={on} />
    </QueryClientProvider>
  );
  const screen = await render(ui(active));
  await minutesLater(0);
  return { show: (on) => screen.rerender(ui(on)) };
}

const minutesLater = (n) => act(async () => {
  await jest.advanceTimersByTimeAsync(n * MINUTE);
});

const calls = () => api.get.mock.calls.length;

beforeEach(() => {
  jest.useFakeTimers();
  api.get.mockClear();
});

afterEach(() => jest.useRealTimers());

test('Home on screen refreshes each source once a minute', async () => {
  await mount(true);
  const sources = calls();
  expect(sources).toBe(5);
  await minutesLater(10);
  expect(calls()).toBe(sources * 11);
});

test('Home under another screen asks the server nothing', async () => {
  const home = await mount(true);
  const sources = calls();
  await home.show(false);
  await minutesLater(10);
  expect(calls()).toBe(sources);
});

test('coming back to Home refreshes anything older than a minute at once', async () => {
  const home = await mount(true);
  const sources = calls();
  await home.show(false);
  await minutesLater(5);
  await home.show(true);
  await minutesLater(0);
  expect(calls()).toBe(sources * 2);
});

test('a quick look elsewhere does not refetch fresh data', async () => {
  const home = await mount(true);
  const sources = calls();
  await home.show(false);
  await act(async () => {
    await jest.advanceTimersByTimeAsync(20_000);
  });
  await home.show(true);
  await minutesLater(0);
  expect(calls()).toBe(sources);
});
