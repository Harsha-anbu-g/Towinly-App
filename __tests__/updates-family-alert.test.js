import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';
import api from '../src/api/client';
import { useUpdatesFeed } from '../src/lib/updatesFeed';

jest.mock('../src/api/client', () => ({ __esModule: true, default: { get: jest.fn() } }));

const SOS = { id: 'a1', type: 'SOS', elderId: 'e1', elderName: 'Margaret', body: 'Margaret pressed SOS', createdAt: '2026-12-23T10:00:00' };

test.each([
  ['HELPER', '/family/parent/e1'],
  ['ELDER', '/family/parent/e1'],
  ['FAMILY', '/home'],
])('a %s account linked as family sees the SOS', async (role, href) => {
  api.get.mockImplementation(async (url) => ({ data: url === '/family/alerts' ? { alerts: [SOS] } : [] }));
  const seen = { items: [] };
  function Feed() {
    seen.items = useUpdatesFeed({ userId: 'u1', role }, { active: false }).items;
    return null;
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await render(<QueryClientProvider client={client}><Feed /></QueryClientProvider>);

  await waitFor(() => expect(seen.items).toEqual([expect.objectContaining({ kind: 'family-sos', href })]));
});
