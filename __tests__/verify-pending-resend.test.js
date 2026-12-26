import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ToastProvider } from '../src/context/ToastContext';
import api from '../src/api/client';
import VerifyPending from '../app/(auth)/verify-pending';

const mockToken = `x.${Buffer.from(JSON.stringify({ sub: 'eld-1', email: 'margaret@example.com', ev: false })).toString('base64')}.x`;
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  Redirect: () => null,
}));
jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(async () => ({ data: {} })) },
  setTokenGetter: jest.fn(),
  setOnSessionExpired: jest.fn(),
}));
jest.mock('../src/context/AuthContext', () => ({
  __esModule: true,
  useAuth: () => ({ user: { userId: 'eld-1', token: mockToken, emailVerified: false }, logout: jest.fn() }),
}));

test('asks for a new link for the address the person signed up with', async () => {
  const r = await render(<ThemeProvider><ToastProvider><VerifyPending /></ToastProvider></ThemeProvider>);
  await fireEvent.press(r.getByText('Resend email'));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/auth/resend-verification', { email: 'margaret@example.com' }));
});
