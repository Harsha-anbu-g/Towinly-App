import { fireEvent, render, waitFor } from '@testing-library/react-native';
import Register from '../app/(auth)/register';
import { logIn } from '../src/api/auth';
import { ThemeProvider } from '../src/theme/ThemeContext';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false }),
}));
jest.mock('../src/api/auth', () => ({ logIn: jest.fn() }));
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ login: jest.fn() }) }));

const open = () => render(<ThemeProvider><Register /></ThemeProvider>);

test('the sign-up page opens the demo seats from one button', async () => {
  const r = await open();
  expect(r.queryByRole('button', { name: 'Try as an Elder' })).toBeNull();
  await fireEvent.press(r.getByRole('button', { name: 'Try the demo' }));
  expect(r.getByRole('button', { name: 'Try as an Elder' })).toBeTruthy();
});

test('a demo that will not start says so on the sign-up page', async () => {
  logIn.mockRejectedValueOnce(new Error('offline'));
  const r = await open();
  await fireEvent.press(r.getByRole('button', { name: 'Try the demo' }));
  await fireEvent.press(r.getByRole('button', { name: 'Try as an Elder' }));
  await waitFor(() => expect(r.getByRole('alert')).toHaveTextContent('Could not start demo session. Please try again.'));
});
