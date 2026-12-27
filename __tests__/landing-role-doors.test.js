import { fireEvent, render, waitFor } from '@testing-library/react-native';
import Landing from '../app/(auth)/landing';
import { ThemeProvider } from '../src/theme/ThemeContext';

jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  useReducedMotion: () => true,
}));

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace, back: jest.fn(), canGoBack: () => false }),
}));

jest.mock('../src/lib/onboarding', () => ({
  markOnboarded: jest.fn(() => Promise.resolve()),
}));

beforeEach(() => mockReplace.mockClear());

const renderLanding = () =>
  render(
    <ThemeProvider>
      <Landing />
    </ThemeProvider>
  );

test('the first screen has no numbered chapter label', async () => {
  const r = await renderLanding();
  expect(r.queryByText('01')).toBeNull();
  expect(r.queryByText('Welcome')).toBeNull();
});

test('each role button opens sign-up with that role already chosen', async () => {
  const r = await renderLanding();
  await fireEvent.press(r.getByRole('button', { name: 'Elder' }));
  await waitFor(() =>
    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/(auth)/create-account', params: { role: 'ELDER' } })
  );
  await fireEvent.press(r.getByRole('button', { name: 'Family' }));
  await waitFor(() =>
    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/(auth)/create-account', params: { role: 'FAMILY' } })
  );
});

test('Try the demo opens log-in, where the sample accounts are', async () => {
  const r = await renderLanding();
  await fireEvent.press(r.getByRole('button', { name: /Try the demo/ }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(auth)/login'));
});

test('the Trust Ladder screen opens with the slow and smooth line', async () => {
  const r = await renderLanding();
  const words = JSON.stringify(r.toJSON());
  expect(words.indexOf('Slow is smooth and smooth is fast.')).toBeGreaterThan(-1);
  expect(words.indexOf('Slow is smooth and smooth is fast.')).toBeLessThan(words.indexOf('Rooting ('));
});

test('the demo is one button, above the intro and the role buttons', async () => {
  const r = await renderLanding();
  expect(r.getAllByRole('button', { name: /demo/i })).toHaveLength(1);
  const words = JSON.stringify(r.toJSON());
  const demo = words.indexOf('Try the demo');
  expect(demo).toBeGreaterThan(-1);
  expect(demo).toBeLessThan(words.indexOf('A place where elders'));
  expect(demo).toBeLessThan(words.indexOf('First, who are you joining as?'));
});

test.each([
  ['trust score', '02/04'],
  ['trust ladder', '03/04'],
])('a tap on "%s" in the intro opens its page', async (word, counter) => {
  const r = await renderLanding();
  expect(r.getByText('01/04')).toBeTruthy();
  await fireEvent.press(r.getByRole('link', { name: word }));
  expect(r.getByText(counter)).toBeTruthy();
});

test('the Enter key opens the page too, for people using a keyboard', async () => {
  const r = await renderLanding();
  await fireEvent(r.getByRole('link', { name: 'trust score' }), 'keyDown', { key: 'Enter' });
  expect(r.getByText('02/04')).toBeTruthy();
});
