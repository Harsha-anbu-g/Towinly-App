/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider } from '../src/theme/ThemeContext';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({ role: 'ELDER' }),
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
  Redirect: () => null,
}));
jest.mock('../src/api/client', () => ({ __esModule: true, default: { post: jest.fn(), get: jest.fn() } }));
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: null, booted: true, login: jest.fn() }) }));
jest.mock('../src/components/ui/GoogleLoginButton', () => () => null, { virtual: true });

Platform.OS = 'web';
const CreateAccount = require('../app/(auth)/create-account').default;

test("a browser's Back on step 2 returns to step 1 with the words kept", async () => {
  window.history.pushState({ id: 'role' }, '', '/register');
  window.history.pushState({ id: 'form' }, '', '/create-account');
  const r = await render(<ThemeProvider><ToastProvider><CreateAccount /></ToastProvider></ThemeProvider>);
  await fireEvent.changeText(r.getByLabelText('Username'), 'rose_b');
  await fireEvent.changeText(r.getByLabelText('Email'), 'rose@example.com');
  await fireEvent.changeText(r.getByLabelText('Date of birth'), '12 March 1950');
  await fireEvent.press(r.getByRole('button', { name: 'Continue' }));
  r.getByText('Step 2 of 2');

  await act(async () => {
    window.history.back();
    await new Promise((done) => { setTimeout(done, 50); });
  });

  r.getByText('Step 1 of 2');
  expect(r.getByLabelText('Username').props.value).toBe('rose_b');
  expect(window.location.pathname).toBe('/create-account');
});
