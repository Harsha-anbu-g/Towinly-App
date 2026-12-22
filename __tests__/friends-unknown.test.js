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

test('while friendships cannot be loaded, nobody is offered Connect and the page says why', async () => {
  mockPosition.saved = { locationLat: 45.5, locationLng: -73.6, savedAt: Date.now() };
  api.get.mockImplementation(async (path) => {
    if (path === '/connections') throw Object.assign(new Error('x'), { response: { status: 500 } });
    if (String(path).startsWith('/discover/elders')) return { data: [{ userId: 'u-old', name: 'Alice Old', distanceKm: 1 }] };
    return { data: [] };
  });
  const r = await wrap(<FriendsScreen />);
  await waitFor(() => expect(r.getByText('Alice Old')).toBeTruthy());
  await waitFor(() => expect(r.getByText(/couldn't load your friendships/)).toBeTruthy());
  expect(r.queryByText('Connect')).toBeNull();
});
