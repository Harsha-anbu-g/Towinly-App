import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import api from '../src/api/client';
import PassOn from '../app/pass-on/index';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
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

test("Android's back button asks before a half-written story is lost", async () => {
  let pressBack;
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_name, handler) => {
    pressBack = handler;
    return { remove: jest.fn() };
  });
  api.get.mockImplementation(async (url) => ({ data: url === '/passon/mine' ? { stories: [], letters: [] } : [] }));
  const r = await render(
    <ThemeProvider>
      <QueryClientProvider client={newClient()}>
        <ToastProvider>
          <ConfirmProvider><PassOn /></ConfirmProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
  await waitFor(() => expect(r.getByText('Tell a story')).toBeTruthy());
  expect(pressBack()).toBe(false);

  await fireEvent.press(r.getByText('Tell a story'));
  const boxes = r.getAllByDisplayValue('');
  await fireEvent.changeText(boxes[boxes.length - 1], 'When I was seven');
  expect(pressBack()).toBe(true);
  expect(mockRouter.back).not.toHaveBeenCalled();
  await waitFor(() => expect(r.getByText('Leave without saving?')).toBeTruthy());
});
