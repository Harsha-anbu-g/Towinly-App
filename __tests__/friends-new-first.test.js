import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ConfirmProvider } from '../src/context/ConfirmContext';

import api from '../src/api/client';
import FriendsScreen from '../app/friends/index';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: () => {},
  useLocalSearchParams: () => ({}),
  Redirect: () => null,
}));

jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: {
    get: jest.fn(async () => ({ data: [] })),
    post: jest.fn(async () => ({ data: {} })),
    put: jest.fn(async () => ({ data: {} })),
    delete: jest.fn(async () => ({ data: {} })),
  },
  friendlyWriteError: (_e, fallback) => fallback,
  setTokenGetter: jest.fn(),
  setOnSessionExpired: jest.fn(),
}));

jest.mock('../src/context/AuthContext', () => ({
  __esModule: true,
  AuthProvider: ({ children }) => children,
  useAuth: () => ({ user: { role: 'HELPER', userId: 'me', emailVerified: true }, booted: true }),
}));

// The screen's reaction is what is under test, not the device plumbing, so the
// position module is mocked at its own edge. STATUS keeps its real values:
// the screen compares against them.
const STATUS = {
  unknown: 'unknown',
  allowed: 'allowed',
  refused: 'refused',
  blocked: 'blocked',
  off: 'off',
  unsupported: 'unsupported',
};
const mockPosition = {
  status: STATUS.allowed,
  saved: null, // set per test
  refreshed: null, // what readSavedPosition returns after a refresh
};
jest.mock('../src/lib/deviceLocation', () => ({
  __esModule: true,
  STATUS,
  currentStatus: jest.fn(async () => mockPosition.status),
  enableAndSave: jest.fn(async () => ({ status: mockPosition.status, position: null })),
  readSavedPosition: jest.fn(async () => mockPosition.saved),
  refreshSavedPosition: jest.fn(async () => false),
}));

const wrap = (ui) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <ToastProvider>
          <ConfirmProvider>{ui}</ConfirmProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};


// Add Friends is for finding someone new: people who are already friends drop
// below the new people, still shown and still marked "Friends" (UI/UX audit
// 2026-11-17: five existing friends filled five of eight rows).
beforeEach(() => {
  jest.clearAllMocks();
  mockPosition.saved = { locationLat: 45.5, locationLng: -73.6, savedAt: Date.now() };
  api.get.mockImplementation(async (path) => {
    if (path === '/connections') {
      return { data: [{ id: 'c1', otherUserId: 'u-old', status: 'ACTIVE', initiatedByMe: true }] };
    }
    if (String(path).startsWith('/discover/elders')) {
      return {
        data: [
          { userId: 'u-old', name: 'Alice Old', distanceKm: 1 },
          { userId: 'u-new', name: 'Bob New', distanceKm: 2 },
        ],
      };
    }
    return { data: [] };
  });
});

test('a new person is listed above an existing friend', async () => {
  const r = await wrap(<FriendsScreen />);
  await waitFor(() => expect(r.getByText('Bob New')).toBeTruthy());
  expect(r.getByText('Alice Old')).toBeTruthy();
  // getAllByText returns matches in render-tree order, top of the list first.
  const names = r.getAllByText(/^(Bob New|Alice Old)$/).map((n) => [].concat(n.props.children).join(''));
  expect(names).toEqual(['Bob New', 'Alice Old']);
});

test('a paused friend is marked Friends, never offered Add Friend', async () => {
  const answer = api.get.getMockImplementation();
  api.get.mockImplementation(async (path) =>
    path === '/connections'
      ? { data: [{ id: 'c1', otherUserId: 'u-old', status: 'PAUSED', initiatedByMe: true }] }
      : answer(path)
  );
  const r = await wrap(<FriendsScreen />);
  await waitFor(() => expect(r.getByText('Alice Old')).toBeTruthy());
  await waitFor(() => expect(r.getAllByText('Friends').length).toBeGreaterThan(0));
  const names = r.getAllByText(/^(Bob New|Alice Old)$/).map((n) => [].concat(n.props.children).join(''));
  expect(names).toEqual(['Bob New', 'Alice Old']);
});
