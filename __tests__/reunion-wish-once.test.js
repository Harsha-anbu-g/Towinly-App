import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import { postReunionWish } from '../src/api/reunions';
import ReunionHome from '../app/reunion/index';

let mockSubmit;
jest.mock('../src/components/reunion/ReunionWishForm', () => ({
  __esModule: true,
  default: ({ onSubmit }) => {
    const { Pressable, Text } = require('react-native');
    mockSubmit = onSubmit;
    return (
      <Pressable accessibilityRole="button" onPress={() => { onSubmit({ city: 'Madras' }); onSubmit({ city: 'Madras' }); }}>
        <Text>send</Text>
      </Pressable>
    );
  },
}));

jest.mock('../src/api/reunions', () => ({
  ...jest.requireActual('../src/api/reunions'),
  listMyReunions: jest.fn(async () => []),
  postReunionWish: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
  Redirect: () => null,
}));

jest.mock('../src/context/AuthContext', () => ({
  __esModule: true,
  useAuth: () => ({ user: { userId: 'e1', role: 'ELDER' }, booted: true }),
}));

test('two quick taps make one wish, and a failed one can be sent again', async () => {
  let fail;
  postReunionWish.mockImplementation(() => new Promise((_, reject) => { fail = reject; }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  const r = await render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <ConfirmProvider>
            <ReunionHome />
          </ConfirmProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );

  await fireEvent.press(await r.findByText('send'));
  expect(postReunionWish).toHaveBeenCalledTimes(1);

  await act(async () => { fail(new Error('timeout')); });
  await act(async () => { mockSubmit({ city: 'Madras' }); });
  expect(postReunionWish).toHaveBeenCalledTimes(2);
});
