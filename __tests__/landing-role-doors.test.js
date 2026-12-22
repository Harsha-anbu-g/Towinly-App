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
