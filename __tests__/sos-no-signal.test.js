import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor, within } from '@testing-library/react-native';
import api from '../src/api/client';
import SosCard from '../src/components/home/SosCard';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import { ToastProvider } from '../src/context/ToastContext';
import { attachIdempotencyKey, IDEMPOTENCY_HEADER } from '../src/lib/idempotency';
import { ThemeProvider } from '../src/theme/ThemeContext';

jest.mock('../src/api/client', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

afterEach(() => onlineManager.setOnline(true));

test('with no signal an SOS says to call at once, and never goes out later by itself', async () => {
  api.post.mockRejectedValue(Object.assign(new Error('x'), { code: 'ERR_NETWORK' }));
  onlineManager.setOnline(false);
  const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } });
  const r = await render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <ConfirmProvider>
            <SosCard />
          </ConfirmProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
  fireEvent.press(r.getByLabelText('Send SOS'));
  fireEvent.press(within(await r.findByTestId('confirm-modal')).getByLabelText('Send SOS'));
  await waitFor(() => expect(r.getByText(/call/i)).toBeTruthy());
  expect(r.queryByText('Sending…')).toBeNull();
  onlineManager.setOnline(true);
  await new Promise((done) => setTimeout(done, 50));
  expect(api.post).toHaveBeenCalledTimes(1);
});

test('a second SOS never carries the retry key of the first', () => {
  const sent = () => attachIdempotencyKey({ method: 'post', url: '/emergency/sos', headers: {} });
  expect(sent().headers[IDEMPOTENCY_HEADER]).toBeUndefined();
});
