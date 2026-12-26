import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import ProfileEdit from '../app/profile-edit';
import api from '../src/api/client';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ConfirmProvider } from '../src/context/ConfirmContext';
jest.mock('react-native-reanimated', () => ({ ...require('react-native-reanimated/mock'), useReducedMotion: () => true }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }), useFocusEffect: () => {}, useNavigation: () => ({ addListener: () => () => {} }) }));
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  launchImageLibraryAsync: jest.fn(() => Promise.resolve({ canceled: false, assets: [{ uri: 'file:///x.heic', fileName: 'x.heic', mimeType: 'image/heic', fileSize: 1000 }] })),
}));
jest.mock('../src/api/client', () => {
  const real = jest.requireActual('../src/api/client');
  return { ...real, __esModule: true, default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), delete: jest.fn() } };
});
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: { role: 'ELDER', userId: 'me', emailVerified: true }, booted: true }) }));
const wrap = (el) => render(<ThemeProvider><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } })}><ToastProvider><ConfirmProvider>{el}</ConfirmProvider></ToastProvider></QueryClientProvider></ThemeProvider>);

test('a refused photo says why', async () => {
  api.get.mockResolvedValue({ data: { name: 'Margaret', interests: [], languages: [], dateOfBirth: '1953-05-14' } });
  api.put.mockRejectedValue({ response: { status: 400, data: { message: 'That kind of file is not allowed. Please try a JPG or PNG photo.' } } });
  const r = await wrap(<ProfileEdit />);
  await waitFor(() => r.getByLabelText('Change photo'));
  fireEvent.press(r.getByLabelText('Change photo'));
  await waitFor(() => expect(api.put).toHaveBeenCalled());
  await waitFor(() => r.getByText(/JPG or PNG/));
});
