import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { Button, Text, TextInput } from 'react-native';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { getDraft, setDraft } from '../src/lib/chatDrafts';

let mockHear;
const mockStore = new Map();
jest.mock('../src/lib/webSession', () => ({
  readWebsiteToken: () => null,
  writeWebsiteToken: jest.fn(),
  takeWebsiteTab: jest.fn(),
  clearWebsiteToken: jest.fn(),
  subscribeSessionChanges: (fn) => {
    mockHear = fn;
    return () => {};
  },
}));
jest.mock('../src/lib/pushNotifications', () => ({ unregisterPushAsync: jest.fn() }));
jest.mock('../src/lib/storage', () => ({
  getItemAsync: async (k) => mockStore.get(k) ?? null,
  setItemAsync: async (k, v) => void mockStore.set(k, v),
  deleteItemAsync: async (k) => void mockStore.delete(k),
}));

const tokenFor = (sub, n) =>
  `x.${Buffer.from(JSON.stringify({ sub, role: 'ELDER', ev: true, exp: 4102444800, n })).toString('base64')}.x`;

function Page() {
  const [words, setWords] = useState('');
  const { user, login, logout } = useAuth();
  return (
    <>
      <Text>{user?.userId ?? 'nobody'}</Text>
      <Button title="log out" onPress={logout} />
      <Button title="log in as rose" onPress={() => login(tokenFor('rose'))} />
      <Button title="log in as margaret" onPress={() => login(tokenFor('margaret', 3))} />
      <TextInput accessibilityLabel="story" value={words} onChangeText={setWords} />
    </>
  );
}

let cache;
let r;
beforeEach(async () => {
  mockStore.clear();
  mockStore.set('towin-token', tokenFor('margaret'));
  cache = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  r = await render(
    <QueryClientProvider client={cache}>
      <AuthProvider>
        <Page />
      </AuthProvider>
    </QueryClientProvider>
  );
  await waitFor(() => expect(r.getByText('margaret')).toBeTruthy());
  cache.setQueryData(['passon-mine'], { stories: [{ title: 'Private' }] });
  await fireEvent.changeText(r.getByLabelText('story'), 'Half a story');
});

test('another person signing in on this browser finds nothing of the first one', async () => {
  setDraft('chat-1', 'Dear Nina');
  await act(async () => mockHear(tokenFor('rose')));
  expect(r.getByText('rose')).toBeTruthy();
  expect(cache.getQueryData(['passon-mine'])).toBeUndefined();
  expect(r.getByLabelText('story').props.value).toBe('');
  expect(getDraft('chat-1')).toBeUndefined();
});

test('a new password on another tab leaves the page as it is', async () => {
  setDraft('chat-1', 'Dear Nina');
  await act(async () => mockHear(tokenFor('margaret', 2)));
  expect(cache.getQueryData(['passon-mine'])).toBeTruthy();
  expect(r.getByLabelText('story').props.value).toBe('Half a story');
  expect(getDraft('chat-1')).toBe('Dear Nina');
});

test('another person logging in after a log-out does not get the first one\'s open page', async () => {
  await fireEvent.press(r.getByText('log out'));
  await waitFor(() => expect(r.getByText('nobody')).toBeTruthy());
  await fireEvent.press(r.getByText('log in as rose'));
  await waitFor(() => expect(r.getByText('rose')).toBeTruthy());
  expect(r.getByLabelText('story').props.value).toBe('');
});

test('another person logging in over an open session finds none of its data', async () => {
  setDraft('chat-1', 'Dear Nina');
  await fireEvent.press(r.getByText('log in as rose'));
  await waitFor(() => expect(r.getByText('rose')).toBeTruthy());
  expect(cache.getQueryData(['passon-mine'])).toBeUndefined();
  expect(getDraft('chat-1')).toBeUndefined();
  expect(r.getByLabelText('story').props.value).toBe('');
});

test('the same person logging in again keeps the words on the page', async () => {
  await fireEvent.press(r.getByText('log out'));
  await waitFor(() => expect(r.getByText('nobody')).toBeTruthy());
  await fireEvent.press(r.getByText('log in as margaret'));
  await waitFor(() => expect(r.getByText('margaret')).toBeTruthy());
  expect(r.getByLabelText('story').props.value).toBe('Half a story');
});
