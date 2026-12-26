import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import api from '../src/api/client';
import PassOn from '../app/pass-on/index';

let mockTab;
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => (mockTab ? { tab: mockTab } : {}),
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
  Redirect: () => null,
}));

jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: {
    get: jest.fn(async () => ({ data: {} })),
    post: jest.fn(async () => ({ data: {} })),
    put: jest.fn(async () => ({ data: {} })),
    delete: jest.fn(async () => ({ data: {} })),
  },
  friendlyWriteError: (_err, fallback) => fallback,
  setTokenGetter: jest.fn(),
  setOnSessionExpired: jest.fn(),
}));

jest.mock('../src/context/AuthContext', () => ({
  __esModule: true,
  AuthProvider: ({ children }) => children,
  useAuth: () => ({ user: { role: 'ELDER', userId: 'eld-1', emailVerified: true }, booted: true }),
}));

// gcTime: Infinity — the default gc timer is scheduled at unmount and keeps
// the Jest worker alive until force-exit (the house pattern).
const newClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });

const stories = [
  { id: 's1', kind: 'STORY', title: 'The house', body: 'Long ago', audience: 'FAMILY', releaseWhen: 'NOW', createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z' },
  { id: 's2', kind: 'STORY', title: 'My wedding', body: 'We danced', audience: 'FAMILY', releaseWhen: 'NOW', createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z' },
];
const show = async () => {
  api.get.mockImplementation(async (url) => ({ data: url === '/passon/mine' ? { stories, letters: [] } : [] }));
  const r = await render(<ThemeProvider><QueryClientProvider client={newClient()}><ToastProvider><ConfirmProvider><PassOn /></ConfirmProvider></ToastProvider></QueryClientProvider></ThemeProvider>);
  await waitFor(() => expect(r.getByText('My wedding')).toBeTruthy());
  return r;
};
test('Change on a second story shows that story, and never saves the first over it', async () => {
  const r = await show();
  await fireEvent.press(r.getAllByText('Change')[0]);
  await waitFor(() => expect(r.getByDisplayValue('Long ago')).toBeTruthy());
  await fireEvent.press(r.getAllByText('Change')[1]);
  await waitFor(() => expect(r.getByDisplayValue('We danced')).toBeTruthy());
  await fireEvent.press(r.getByText(/^Save/));
  await waitFor(() => expect(api.put).toHaveBeenCalled());
  expect(api.put.mock.calls[0][0]).toBe('/passon/items/s2');
  expect(api.put.mock.calls[0][1].body).toBe('We danced');
});

test('half-written words are asked about before another story takes their place', async () => {
  const r = await show();
  await fireEvent.press(r.getAllByText('Change')[0]);
  await waitFor(() => expect(r.getByDisplayValue('Long ago')).toBeTruthy());
  await fireEvent.changeText(r.getByDisplayValue('Long ago'), 'Long ago, in winter');
  fireEvent.press(r.getAllByText('Change')[1]);
  await waitFor(() => expect(r.getByText('Leave without saving?')).toBeTruthy());
  expect(r.getByDisplayValue('Long ago, in winter')).toBeTruthy();
});

test('Cancel asks before it throws half-written words away', async () => {
  const r = await show();
  await fireEvent.press(r.getAllByText('Change')[0]);
  await waitFor(() => expect(r.getByDisplayValue('Long ago')).toBeTruthy());
  await fireEvent.changeText(r.getByDisplayValue('Long ago'), 'Long ago, in winter');
  fireEvent.press(r.getByText('Cancel'));
  await waitFor(() => expect(r.getByText('Leave without saving?')).toBeTruthy());
  expect(r.getByDisplayValue('Long ago, in winter')).toBeTruthy();
});

test('Change on a second letter shows that letter', async () => {
  mockTab = 'letters';
  const letters = stories.map((s) => ({ ...s, kind: 'LETTER', recipientId: 'p1', recipientName: 'Sarah' }));
  api.get.mockImplementation(async (url) => ({ data: url === '/passon/mine' ? { stories: [], letters } : [] }));
  const r = await render(<ThemeProvider><QueryClientProvider client={newClient()}><ToastProvider><ConfirmProvider><PassOn /></ConfirmProvider></ToastProvider></QueryClientProvider></ThemeProvider>);
  await waitFor(() => expect(r.getAllByText('Change')).toHaveLength(2));
  await fireEvent.press(r.getAllByText('Change')[0]);
  await waitFor(() => expect(r.getByDisplayValue('Long ago')).toBeTruthy());
  await fireEvent.press(r.getAllByText('Change')[1]);
  await waitFor(() => expect(r.getByDisplayValue('We danced')).toBeTruthy());
  mockTab = undefined;
});

test('Cancel asks before it throws away words for the sealed box', async () => {
  mockTab = 'sealed';
  const setup = { armed: true, armedAt: '2026-06-01T10:00:00', coolingOffUntil: '2026-06-08T10:00:00', canStillUndo: false, approvalsNeeded: 2, keyholderTarget: 3, emailConfirmed: true, hasPassword: true };
  api.get.mockImplementation(async (url) => ({ data: url === '/passon/mine' ? { stories: [], letters: [] } : url === '/passon/setup' ? setup : [] }));
  const r = await render(<ThemeProvider><QueryClientProvider client={newClient()}><ToastProvider><ConfirmProvider><PassOn /></ConfirmProvider></ToastProvider></QueryClientProvider></ThemeProvider>);
  await waitFor(() => expect(r.getByText('Put something in')).toBeTruthy());
  await fireEvent.press(r.getByText('Put something in'));
  await fireEvent.changeText(r.getByLabelText('Write it down'), 'The key is under the flowerpot');
  fireEvent.press(r.getByText('Cancel'));
  await waitFor(() => expect(r.getByText('Leave without saving?')).toBeTruthy());
  expect(r.getByLabelText('Write it down').props.value).toBe('The key is under the flowerpot');
  mockTab = undefined;
});
