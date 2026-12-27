import { fireEvent, render, waitFor } from '@testing-library/react-native';
import Login from '../app/(auth)/login';
import Register from '../app/(auth)/register';
import { logIn } from '../src/api/auth';
import { ThemeProvider } from '../src/theme/ThemeContext';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false }),
}));
jest.mock('../src/api/auth', () => ({ logIn: jest.fn() }));
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ login: jest.fn() }) }));

const open = () => render(<ThemeProvider><Register /></ThemeProvider>);

test.each(['Try as an Elder', 'Try as a Helper', 'Try as Family'])('the sign-up page shows "%s" without a tap', async (name) => {
  const r = await open();
  expect(r.getByRole('button', { name })).toBeTruthy();
});

test('a demo that will not start says so on the sign-up page', async () => {
  logIn.mockRejectedValueOnce(new Error('offline'));
  const r = await open();
  await fireEvent.press(r.getByRole('button', { name: 'Try as an Elder' }));
  await waitFor(() => expect(r.getByRole('alert')).toHaveTextContent('Could not start demo session. Please try again.'));
});

test.each([
  ['log-in', Login, 'Log in to your Towinly account.'],
  ['sign-up', Register, 'Who are you joining as?'],
])('the demo comes before the form on the %s page', async (_page, Page, firstFormWords) => {
  const r = await render(<ThemeProvider><Page /></ThemeProvider>);
  const words = JSON.stringify(r.toJSON());
  const demo = words.indexOf('Try the demo');
  expect(demo).toBeGreaterThan(-1);
  expect(demo).toBeLessThan(words.indexOf(firstFormWords));
});
