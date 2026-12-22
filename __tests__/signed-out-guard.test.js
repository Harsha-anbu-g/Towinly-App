import { render } from '@testing-library/react-native';
import SignedOutGuard from '../src/components/SignedOutGuard';
import { isPublicRoute } from '../src/lib/publicRoutes';

const mockReplace = jest.fn();
let mockSegments = [];
let mockAuth = {};

jest.mock('expo-router', () => {
  const router = { replace: (...args) => mockReplace(...args) };
  return {
    useRouter: () => router,
    useSegments: () => mockSegments,
    useRootNavigationState: () => ({ key: 'root' }),
  };
});
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => mockAuth }));

beforeEach(() => jest.clearAllMocks());

const open = async (segments, auth) => {
  mockSegments = segments;
  mockAuth = auth;
  await render(<SignedOutGuard />);
};

test('a signed-out person on a private page goes to Log in', async () => {
  await open(['chat', '[connectionId]'], { user: null, booted: true });
  expect(mockReplace).toHaveBeenCalledWith('/(auth)/login');
});

test('nobody is moved while the saved session is still being read', async () => {
  await open(['chat', '[connectionId]'], { user: null, booted: false });
  expect(mockReplace).not.toHaveBeenCalled();
});

test('a signed-in person stays where they are', async () => {
  await open(['chat', '[connectionId]'], { user: { userId: 'u1' }, booted: true });
  expect(mockReplace).not.toHaveBeenCalled();
});

test.each([[], ['(auth)', 'login'], ['delete-account'], ['privacy'], ['support'], ['guide'], ['feedback']])(
  'a public page stays open: %s',
  (...segments) => {
    expect(isPublicRoute(segments)).toBe(true);
  }
);

test.each([['(tabs)', 'home'], ['emergency-contacts'], ['profile-edit'], ['pass-on'], ['user', '[id]']])(
  'a private page is private: %s',
  (...segments) => {
    expect(isPublicRoute(segments)).toBe(false);
  }
);
