/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import fs from 'node:fs';
import path from 'node:path';
import { Platform, Text } from 'react-native';

const mockRouter = { back: jest.fn(() => window.history.back()), replace: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
}));

Platform.OS = 'web';
const { useLeaveQuestion } = require('../src/lib/leaveQuestion');
const routerHears = jest.fn();
window.addEventListener('popstate', () => routerHears(window.location.pathname));

function Page({ writing, ask }) {
  const goBack = useLeaveQuestion(() => writing, ask);
  return <Text onPress={goBack}>Arrow</Text>;
}

const open = async (props) => {
  window.history.pushState({ id: 'home' }, '', '/home');
  window.history.pushState({ id: 'page' }, '', '/pass-on');
  return render(<Page {...props} />);
};
const pressBrowserBack = () => act(async () => {
  window.history.back();
  await new Promise((done) => { setTimeout(done, 50); });
});

beforeEach(() => jest.clearAllMocks());

test("a browser's Back asks first, and the page stays when they keep writing", async () => {
  const ask = jest.fn(async () => false);
  const r = await open({ writing: true, ask });

  await pressBrowserBack();

  expect(ask).toHaveBeenCalledTimes(1);
  expect(routerHears).not.toHaveBeenCalled();
  expect(window.location.pathname).toBe('/pass-on');
  expect(window.history.state).toEqual({ id: 'page' });
  r.unmount();
});

test("a browser's Back leaves once they agree, and asks only once", async () => {
  const ask = jest.fn(async () => true);
  const r = await open({ writing: true, ask });

  await pressBrowserBack();

  await waitFor(() => expect(routerHears).toHaveBeenCalledWith('/home'));
  expect(ask).toHaveBeenCalledTimes(1);
  expect(routerHears).toHaveBeenCalledTimes(1);
  r.unmount();
});

test('with nothing written, Back just goes back', async () => {
  const ask = jest.fn();
  const r = await open({ writing: false, ask });

  await pressBrowserBack();

  expect(ask).not.toHaveBeenCalled();
  expect(routerHears).toHaveBeenCalledWith('/home');
  r.unmount();
});

test('the arrow asks once and leaves', async () => {
  const ask = jest.fn(async () => true);
  const r = await open({ writing: true, ask });

  await fireEvent.press(r.getByText('Arrow'));

  await waitFor(() => expect(routerHears).toHaveBeenCalledWith('/home'));
  expect(ask).toHaveBeenCalledTimes(1);
  r.unmount();
});

test('a reload or a closed tab is held only while there is something to lose', async () => {
  const close = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const r = await open({ writing: true, ask: jest.fn() });
  expect(close()).toBe(true);
  await r.rerender(<Page writing={false} ask={jest.fn()} />);
  expect(close()).toBe(false);
  r.unmount();
});

test('the app loads it with its first screen, before the router listens', () => {
  const layout = fs.readFileSync(path.join(__dirname, '..', 'app', '_layout.jsx'), 'utf8');
  expect(layout).toMatch(/^import '\.\.\/src\/lib\/leaveQuestion';$/m);
});
