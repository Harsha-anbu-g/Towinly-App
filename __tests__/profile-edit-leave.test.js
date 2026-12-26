import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import ProfileEdit from '../app/profile-edit';
import api from '../src/api/client';
import { ConfirmProvider } from '../src/context/ConfirmContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider } from '../src/theme/ThemeContext';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
}));

jest.mock('../src/api/client', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
  friendlyWriteError: (_e, fallback) => fallback,
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ELDER', userId: 'me', emailVerified: true }, booted: true }),
}));

const ME = {
  name: 'Margaret',
  bio: 'Retired teacher.',
  interests: ['Chess'],
  languages: ['English'],
  lookingFor: 'BOTH',
  city: 'Montreal',
  phone: '',
  dateOfBirth: '1953-05-14',
  idVerified: false,
};
const QUESTION = 'Discard your changes?';

let pressBack;
let page;

async function open() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  page = await render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <ConfirmProvider><ProfileEdit /></ConfirmProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
  await waitFor(() => expect(page.getByDisplayValue('Margaret')).toBeTruthy());
  return page;
}

const interestBox = (r) => r.getAllByLabelText('My interests').find((node) => node.props.onChangeText);

beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: ME });
  api.put.mockResolvedValue({ data: {} });
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_name, handler) => {
    pressBack = handler;
    return { remove: jest.fn() };
  });
});

afterEach(() => page.unmount());

test('nothing changed: the arrow, Cancel and Android Back all just leave', async () => {
  const r = await open();

  expect(pressBack()).toBe(false);
  await fireEvent.press(r.getByLabelText('Back'));
  await fireEvent.press(r.getByText('Cancel'));

  expect(mockRouter.back).toHaveBeenCalledTimes(2);
  expect(r.queryByText(QUESTION)).toBeNull();
});

test('the arrow at the top asks before changes are lost', async () => {
  const r = await open();
  await fireEvent.changeText(r.getByDisplayValue('Retired teacher.'), 'Retired teacher. I love jazz.');

  fireEvent.press(r.getByLabelText('Back'));
  expect(await r.findByText(QUESTION)).toBeTruthy();
  expect(mockRouter.back).not.toHaveBeenCalled();

  fireEvent.press(r.getByText('Discard changes'));
  await waitFor(() => expect(mockRouter.back).toHaveBeenCalledTimes(1));
});

test("Android's back button asks too", async () => {
  const r = await open();
  await fireEvent.changeText(r.getByDisplayValue('Retired teacher.'), 'Retired teacher. I love jazz.');

  expect(pressBack()).toBe(true);
  expect(await r.findByText(QUESTION)).toBeTruthy();
  fireEvent.press(r.getByText('Keep editing'));
  await waitFor(() => expect(r.queryByText(QUESTION)).toBeNull());
  expect(mockRouter.back).not.toHaveBeenCalled();
});

test('an interest still in its box counts as something to lose', async () => {
  const r = await open();
  await fireEvent.changeText(interestBox(r), 'garden');

  fireEvent.press(r.getByText('Cancel'));
  expect(await r.findByText(QUESTION)).toBeTruthy();
});

test('Save keeps an interest that is still in its box, and leaves without a question', async () => {
  const r = await open();
  await fireEvent.changeText(interestBox(r), 'garden');

  fireEvent.press(r.getByText('Save Changes'));

  await waitFor(() => expect(mockRouter.back).toHaveBeenCalledTimes(1));
  const [, body] = api.put.mock.calls.find(([url]) => url.includes('elder'));
  expect(body.interests).toEqual(['Chess', 'garden']);
  expect(r.queryByText(QUESTION)).toBeNull();
});
