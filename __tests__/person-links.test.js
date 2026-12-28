import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider } from '../src/theme/ThemeContext';
import api from '../src/api/client';
import PersonTrustScreen from '../app/trust/[userId]';
import PersonLink from '../src/components/ui/PersonLink';
import TrustBadge from '../src/components/ui/TrustBadge';
import { Text } from 'react-native';

const mockPush = jest.fn();
let mockParams = { userId: 'u1' };
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
  usePathname: () => '/trust/u1',
  Redirect: ({ href }) => {
    const { Text: T } = require('react-native');
    return <T>{`redirect ${href}`}</T>;
  },
}));
jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
  setTokenGetter: jest.fn(),
  setOnSessionExpired: jest.fn(),
  friendlyWriteError: (err, fallback) => fallback,
}));
jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ELDER', userId: 'me' }, booted: true }),
}));

const wrap = (ui) =>
  render(
    <ThemeProvider>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}>
        <ToastProvider>
          <ConfirmProvider>{ui}</ConfirmProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );

const person = { id: 'u1', name: 'Priya Sharma', role: 'HELPER', trustScore: 14, trustTier: 'Getting Started', idVerified: true, phoneVerified: true };
const reviews = [{ id: 'r1', rating: 5 }, { id: 'r2', rating: 4 }, { id: 'r3', rating: null }];

beforeEach(() => {
  mockParams = { userId: 'u1' };
  mockPush.mockClear();
  api.get.mockReset().mockImplementation(async (url) => ({
    data: url === '/reviews/user/u1' ? reviews : person,
  }));
});

test("someone else's score page shows the total and only what their profile already shows", async () => {
  const r = await wrap(<PersonTrustScreen />);
  await r.findByText('Trust steps');
  r.getByText(/^14/);
  await r.findByText('4.5 stars (2 reviews)');
  r.getByText('ID verified · Phone verified');
  expect(api.get.mock.calls.map(([url]) => url).sort()).toEqual(['/profile/u1', '/reviews/user/u1']);
  await fireEvent.press(await r.findByRole('button', { name: "Priya Sharma's profile" }));
  expect(mockPush).toHaveBeenCalledWith('/user/u1');
});

test('my own id goes to my own trust page and asks the server for nothing', async () => {
  mockParams = { userId: 'me' };
  const r = await wrap(<PersonTrustScreen />);
  r.getByText('redirect /trust');
  expect(api.get).not.toHaveBeenCalled();
});

test('a failed load says so and can be tried again', async () => {
  api.get.mockRejectedValue(new Error('down'));
  const r = await wrap(<PersonTrustScreen />);
  await r.findByText(/this trust score/);
  expect(r.queryByText('Trust steps')).toBeNull();
});

test('a person without an id cannot be opened', async () => {
  const r = await wrap(<PersonLink name="Tom"><Text>Tom</Text></PersonLink>);
  await fireEvent.press(r.getByText('Tom'));
  expect(mockPush).not.toHaveBeenCalled();
});

test('a trust score is a button only where it leads somewhere', async () => {
  const open = jest.fn();
  const r = await wrap(<><TrustBadge score={14} onPress={open} /><TrustBadge score={9} /></>);
  await fireEvent.press(r.getByRole('button', { name: 'Trust score 14. See how it was earned' }));
  expect(open).toHaveBeenCalledTimes(1);
  expect(r.getAllByRole('button')).toHaveLength(1);
});
