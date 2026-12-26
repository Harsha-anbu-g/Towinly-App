import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import { ToastProvider } from '../src/context/ToastContext';
import api from '../src/api/client';
import EmergencyContacts from '../app/emergency-contacts';

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ELDER', userId: 'u1' }, booted: true }),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useFocusEffect: () => {},
}));

jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(async () => ({ data: {} })), delete: jest.fn() },
  friendlyWriteError: (_e, fallback) => fallback,
  setTokenGetter: jest.fn(),
  setOnSessionExpired: jest.fn(),
}));

const { QueryClient, QueryClientProvider } = require('@tanstack/react-query');

const contact = (id, name) => ({
  id,
  name,
  phone: '+15145550123',
  relationship: 'Daughter',
  inactivityDays: 5,
});

let queryClient;
const wrap = () =>
  render(
    <ThemeProvider>
      <QueryClientProvider
        client={queryClient}
      >
        <ToastProvider>
          <ConfirmProvider>
            <EmergencyContacts />
          </ConfirmProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
});

test('a failed refresh keeps the contacts already on screen', async () => {
  api.get.mockResolvedValueOnce({ data: [contact('e1', 'Sarah')] });
  const r = await wrap();
  await waitFor(() => expect(r.getByLabelText(/Call Sarah/)).toBeTruthy());

  api.get.mockRejectedValue(new Error('offline'));
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: ['emergency-contacts'] });
  });

  expect(queryClient.getQueryState(['emergency-contacts']).status).toBe('error');
  expect(r.getByLabelText(/Call Sarah/)).toBeTruthy();
  expect(r.getByText('(1/3)')).toBeTruthy();
});

test.each([
  ['the first load fails', () => api.get.mockRejectedValue(new Error('offline'))],
  ['a wifi login page answers instead', () => api.get.mockResolvedValue({ data: '<html>Log in</html>' })],
])('never says nobody is listed when %s', async (_name, arrange) => {
  arrange();
  const r = await wrap();

  await waitFor(() => expect(r.getByText('Try again')).toBeTruthy());
  expect(r.queryByText(/Nobody yet/)).toBeNull();
  expect(r.queryByText('(0/3)')).toBeNull();
});

test('Undo puts the person back and leaves the half-typed form alone', async () => {
  api.get.mockResolvedValue({ data: [contact('e1', 'Sarah')] });
  api.delete.mockResolvedValue({ data: {} });
  const r = await wrap();
  await waitFor(() => expect(r.getByLabelText(/Call Sarah/)).toBeTruthy());
  await fireEvent.changeText(r.getByLabelText('Name'), 'Raj');

  fireEvent.press(r.getByLabelText(/Remove Sarah/));
  await waitFor(() => expect(r.getByText('Remove Contact')).toBeTruthy());
  fireEvent.press(r.getByText('Remove Contact'));
  await waitFor(() => expect(r.getByText('Undo')).toBeTruthy());
  fireEvent.press(r.getByText('Undo'));

  await waitFor(() => expect(r.getByText('Contact added.')).toBeTruthy());
  expect(api.post.mock.calls[0][1]).toEqual({
    name: 'Sarah',
    phone: '+15145550123',
    relationship: 'Daughter',
    inactivityDays: 5,
  });
  expect(r.getByLabelText('Name').props.value).toBe('Raj');
});

test('says which number no text can reach, and only for that one', async () => {
  api.get.mockResolvedValue({ data: [{ ...contact('e1', 'Sarah'), needsCountryCode: true }, contact('e2', 'Tom')] });
  const r = await wrap();
  await waitFor(() => expect(r.getByLabelText(/Call Tom/)).toBeTruthy());
  expect(r.getAllByText(/Texts may not reach this number/)).toHaveLength(1);
});
