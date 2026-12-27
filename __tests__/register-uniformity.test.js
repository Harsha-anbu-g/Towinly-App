// The Create Account page uses the kit rather than its own copies of it.
//
// The owner's report was "the create new account page is not uniform". An audit
// found ten drifts; the ones with behaviour behind them are pinned here, so a
// later edit cannot quietly hand-roll these controls again.
//
// The password fields are the sharp end: they used to define a local eye
// toggle, hold their own show/hide state, and pass it as a rightSlot. Moving
// to the kit PasswordInput changed who owns that state and added a hop for the
// ref that carries the return-key focus chain, so both are asserted here.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, within } from '@testing-library/react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ToastProvider } from '../src/context/ToastContext';
import { AuthProvider } from '../src/context/AuthContext';

import Register from '../app/(auth)/register';
import CreateAccount from '../app/(auth)/create-account';
import { openPasswordStep, pressContinue } from '../test-utils/signup';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  // The form page reads the role the question page answered (2026-08-28 split).
  useLocalSearchParams: () => ({ role: 'ELDER' }),
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
  Redirect: () => null,
}));

jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { post: jest.fn(async () => ({ data: {} })), get: jest.fn(async () => ({ data: [] })) },
  setTokenGetter: jest.fn(),
  setOnSessionExpired: jest.fn(),
}));

const wrap = (ui) =>
  render(
    <ThemeProvider>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}
      >
        <AuthProvider>
          <ToastProvider>{ui}</ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );

describe('create account page uniformity', () => {
  test('both password fields carry the kit eye toggle', async () => {
    // Arrange / Act
    const r = await wrap(<CreateAccount />);
    await openPasswordStep(r);
    // Assert — one per field, from PasswordInput rather than a local copy
    expect(r.getAllByRole('button', { name: 'Show password' })).toHaveLength(2);
  });

  test('the eye toggles are independent, so revealing one keeps the other hidden', async () => {
    // Arrange
    const r = await wrap(<CreateAccount />);
    await openPasswordStep(r);
    const eyes = r.getAllByRole('button', { name: 'Show password' });

    // Act — reveal only the first field
    await fireEvent.press(eyes[0]);

    // Assert — the pair now reads one shown, one hidden
    expect(r.getAllByRole('button', { name: 'Hide password' })).toHaveLength(1);
    expect(r.getAllByRole('button', { name: 'Show password' })).toHaveLength(1);
  });

  test('typing still reaches both password fields through the kit control', async () => {
    // The state moved into PasswordInput; the value must still be the page's.
    const r = await wrap(<CreateAccount />);
    await openPasswordStep(r);
    await fireEvent.changeText(r.getByLabelText('Password'), 'longenough1');
    await fireEvent.changeText(r.getByLabelText('Re-enter password'), 'longenough1');
    expect(r.getByText('Passwords match')).toBeOnTheScreen();
  });

  test('no field carries a helper line; each rule is stated when it is broken', async () => {
    // Owner call 2026-08-28: "remove those descriptions" under Username,
    // Email, Date of birth and Password. The rules did not go anywhere: the
    // field's own error names each one the moment it is broken.
    const r = await wrap(<CreateAccount />);
    expect(r.queryByText(/Letters, numbers, underscores/)).toBeNull();
    expect(r.queryByText(/send a link to confirm/)).toBeNull();
    expect(r.queryByText(/For example 14 May 1953/)).toBeNull();

    // Step 1 states its rules when Continue is pressed on empty boxes.
    await pressContinue(r);
    expect(r.getByText('Enter your date of birth')).toBeOnTheScreen();

    // Step 2 has no helper line either, and states its rule the same way.
    await openPasswordStep(r);
    expect(r.queryByText('At least 8 characters.')).toBeNull();
    await fireEvent.press(r.getByRole('checkbox'));
    await fireEvent.press(r.getByRole('button', { name: 'Create Account' }));
    expect(r.getByText('Password must be at least 8 characters')).toBeOnTheScreen();
  });

  test('the legal link is styled exactly like "Log in" on the same page', async () => {
    // This was two hand-rolled underlined Pressables while the footer used
    // TextLink: one page, two link languages. It is now ONE link opening one
    // sheet with both documents (owner call 2026-08-19, "too many buttons").
    // Compare the rendered TEXT nodes, not the pressables — a pressable
    // carries no fontSize, so reading style off it would compare undefined to
    // undefined and pass while proving nothing.
    const r = await wrap(<CreateAccount />);
    const styleOf = (label) => {
      const flat = [r.getByText(label).props.style].flat(Infinity).filter(Boolean);
      return Object.assign({}, ...flat);
    };
    // "Log in" sits on step 1 and the legal link on step 2 (two steps since
    // 2026-11-15); they are still one page and must speak one link language.
    const login = styleOf('Log in');
    await openPasswordStep(r);
    expect(r.queryByText('Read the Privacy Policy')).toBeNull();
    for (const label of ['Read the Terms and Privacy Policy']) {
      const link = styleOf(label);
      expect(link.fontSize).toBe(login.fontSize);
      expect(link.fontWeight).toBe(login.fontWeight);
      expect(link.color).toBe(login.color);
      // The underline was the visible half of the old inconsistency.
      expect(link.textDecorationLine).toBe(login.textDecorationLine);
    }
    // and the size is the page's body token, not a legacy scale
    expect(login.fontSize).toBe(16);
  });

  test('every role row names itself at least as large as its own description', async () => {
    // The card label was 14 while the sentence under it was 16, so each card
    // read upside-down. The roles are rows on their own page now (2026-08-28).
    const r = await wrap(<Register />);
    const row = within(r.getByRole('button', { name: 'Elder. Looking for friends or help' }));
    const label = row.getByText('Elder');
    const desc = row.getByText('Looking for friends or help');
    const sizeOf = (node) =>
      [node.props.style].flat(Infinity).filter(Boolean).find((s) => s && s.fontSize)?.fontSize;
    expect(sizeOf(label)).toBeGreaterThanOrEqual(sizeOf(desc));
  });
});
