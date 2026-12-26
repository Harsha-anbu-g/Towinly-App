// A helper or an elder can be somebody's family too. Home is where they answer
// the ask, and where they find that parent's page afterwards.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import FamilySideCard from '../src/components/family/FamilySideCard';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider } from '../src/theme/ThemeContext';
import api from '../src/api/client';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(async () => ({ data: {} })) },
  friendlyWriteError: (_e, fallback) => fallback,
}));

const wrap = () =>
  render(
    <ThemeProvider>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } })}>
        <ToastProvider>
          <FamilySideCard />
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );

const links = (over) => ({ data: { activeLinks: [], incomingRequests: [], outgoingRequests: [], ...over } });

afterEach(() => jest.clearAllMocks());

test('shows nothing for links where this person is the elder', async () => {
  api.get.mockResolvedValue(links({
    incomingRequests: [{ id: 'r1', otherUserName: 'Dan', iAmElder: true }],
    activeLinks: [{ id: 'l1', otherUserName: 'Eve', iAmElder: true, elderId: 'me' }],
  }));
  const r = await wrap();
  await waitFor(() => expect(api.get).toHaveBeenCalled());
  expect(r.queryByText('Dan')).toBeNull();
  expect(r.queryByText('Eve')).toBeNull();
});

test('an ask is answered here', async () => {
  api.get.mockResolvedValue(links({ incomingRequests: [{ id: 'r1', otherUserName: 'Margaret', iAmElder: false }] }));
  const r = await wrap();
  await r.findByText('Margaret');
  await fireEvent.press(r.getByRole('button', { name: /^Accept / }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(expect.stringContaining('r1'), { accept: true }));
});

test('a linked parent opens their page', async () => {
  api.get.mockResolvedValue(links({ activeLinks: [{ id: 'l1', otherUserName: 'Margaret', iAmElder: false, elderId: 'e1' }] }));
  const r = await wrap();
  await fireEvent.press(await r.findByText('Margaret'));
  expect(mockPush).toHaveBeenCalledWith('/family/parent/e1');
});
