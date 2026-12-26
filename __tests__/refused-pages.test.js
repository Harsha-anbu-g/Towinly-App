import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { getBlocked } from '../src/lib/blockList';
import { listBlockedPeople } from '../src/api/blocks';
import { useForgetWhenRefused } from '../src/lib/useForgetWhenRefused';

jest.mock('../src/api/blocks', () => ({ listBlockedPeople: jest.fn(), syncBlockedPeople: jest.fn() }));

test('a page the server refused does not come back when the next try gets no answer', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const fn = jest.fn()
    .mockResolvedValueOnce('private story')
    .mockRejectedValueOnce({ response: { status: 403 } })
    .mockRejectedValue(new Error('offline'));
  const { result } = await renderHook(
    () => {
      const query = useQuery({ queryKey: ['private'], queryFn: fn });
      useForgetWhenRefused(['private'], query.error);
      return query;
    },
    { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> }
  );
  const held = () => client.getQueryData(['private']);
  await waitFor(() => expect(held()).toBe('private story'));
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() => expect(held()).toBeUndefined());
  await act(async () => {
    await result.current.refetch();
  });
  expect(fn).toHaveBeenCalledTimes(3);
  expect(held()).toBeUndefined();
  client.clear();
});

test('the blocked screen is told the list could not be asked for, not that it is empty', async () => {
  listBlockedPeople.mockRejectedValue(new Error('offline'));
  await expect(getBlocked('u-offline', { strict: true })).rejects.toThrow();
  await expect(getBlocked('u-offline')).resolves.toEqual([]);
});
