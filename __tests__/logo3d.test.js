import { act, fireEvent, render } from '@testing-library/react-native';
import { AppState, StyleSheet, Text } from 'react-native';
import LogoStage from '../src/components/logo3d/LogoStage';
import { ACTS } from '../src/components/logo3d/motion';
import { createRenderer } from '../src/components/logo3d/renderer';
import { IntroBrandLockup } from '../src/components/TortoiseMark';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { fakeGl } from '../test-utils/fakeGl';

let mockLoad = null;
let mockStill = false;
let mockStillNow = false;
let mockSurface = null;
let mockLifecycle = null;

jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  useReducedMotion: () => mockStill,
}));

jest.mock('../src/lib/useReducedMotion', () => ({ useReducedMotion: () => mockStillNow }));

jest.mock('../src/components/logo3d/Surface', () => ({
  __esModule: true,
  loadRenderer: () => mockLoad(),
  default: (props) => {
    mockSurface = props;
    require('react').useEffect(() => {
      mockLifecycle?.opened(props.size);
      return () => {
        mockLifecycle?.closed(props.size);
        props.onGone();
      };
    }, []);
    return null;
  },
}));

const DRAWN = 'the drawn logo';
const INTRO_MS = 3110;
const wrap = (ui) => <ThemeProvider>{ui}</ThemeProvider>;
const stage = (props) => wrap(<LogoStage act="lift" size={96} {...props}><Text>{DRAWN}</Text></LogoStage>);
const UNTIL_SEEN = 100;
const pass = (ms) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const open = (glasses) => act(async () => { mockSurface.onReady(glasses.gl); });
const drawnOpacity = (r) => StyleSheet.flatten(r.getByText(DRAWN, { includeHiddenElements: true }).parent.props.style).opacity;

async function show(props) {
  const r = await render(stage(props));
  await pass(0);
  return r;
}

beforeEach(() => {
  jest.useFakeTimers();
  mockLoad = async () => createRenderer;
  mockStill = false;
  mockStillNow = false;
  mockSurface = null;
  mockLifecycle = null;
});
afterEach(() => jest.useRealTimers());

describe('3D logo in the app', () => {
  test('keeps the drawn logo when this build of the app cannot draw 3D', async () => {
    mockLoad = async () => null;
    const r = await show();
    expect(mockSurface).toBeNull();
    expect(drawnOpacity(r)).toBe(1);
  });

  test('keeps the drawn logo when the 3D part fails to download', async () => {
    mockLoad = async () => { throw new Error('offline'); };
    const r = await show();
    expect(mockSurface).toBeNull();
    expect(drawnOpacity(r)).toBe(1);
  });

  test('puts the 3D logo in place of the drawn one, plays once, then stops asking for frames', async () => {
    const r = await show();
    const glasses = fakeGl();
    expect(drawnOpacity(r)).toBe(1);
    await open(glasses);
    expect(glasses.uniforms.uRise.every((height) => height === 0)).toBe(true);
    await pass(UNTIL_SEEN);
    expect(drawnOpacity(r)).toBe(0);
    await pass(ACTS.lift.length + 400);
    expect(glasses.uniforms.uRise.every((height) => height === 1)).toBe(true);
    const frames = glasses.count.drawn;
    await pass(5000);
    expect(glasses.count.drawn).toBe(frames);
    expect(glasses.count.shown).toBe(frames);
  });

  test('keeps the drawn logo underneath until the phone has put the first 3D frame on screen', async () => {
    const r = await show();
    await open(fakeGl());
    await pass(40);
    expect(drawnOpacity(r)).toBe(1);
    await pass(UNTIL_SEEN);
    expect(drawnOpacity(r)).toBe(0);
  });

  test('swaps in the very same frame in a browser, which shows a frame as soon as it is drawn', async () => {
    const r = await show();
    await open(fakeGl({ phone: false }));
    expect(drawnOpacity(r)).toBe(0);
  });

  test('never hides the drawn logo when the 3D surface goes away before it was seen', async () => {
    const r = await show();
    await open(fakeGl());
    await act(async () => { mockSurface.onGone(); });
    await pass(1000);
    expect(drawnOpacity(r)).toBe(1);
  });

  test('shows the finished pose in a single frame to people who ask for less motion', async () => {
    mockStill = true;
    const onPlay = jest.fn();
    const r = await show({ onPlay });
    const glasses = fakeGl();
    await open(glasses);
    await pass(3000);
    expect(glasses.uniforms.uRise.every((height) => height === 1)).toBe(true);
    expect(glasses.count.drawn).toBe(1);
    expect(onPlay).not.toHaveBeenCalled();
    expect(drawnOpacity(r)).toBe(0);
  });

  test('stands still as soon as someone asks for less motion while the app is open', async () => {
    const opened = [];
    mockLifecycle = { opened: () => opened.push(1), closed: () => {} };
    const r = await show();
    await open(fakeGl());
    await pass(300);
    mockStillNow = true;
    await r.rerender(stage());
    await pass(0);
    expect(opened).toHaveLength(2);
    const glasses = fakeGl();
    await open(glasses);
    await pass(3000);
    expect(glasses.count.drawn).toBe(1);
    expect(glasses.uniforms.uRise.every((height) => height === 1)).toBe(true);
    expect(drawnOpacity(r)).toBe(0);
  });

  test('stands finished and still on a phone too slow to draw it smoothly', async () => {
    const onPlay = jest.fn();
    const r = await show({ onPlay });
    const glasses = fakeGl({ wait: () => jest.advanceTimersByTime(190) });
    await open(glasses);
    await pass(UNTIL_SEEN);
    expect(drawnOpacity(r)).toBe(0);
    expect(glasses.uniforms.uRise.every((height) => height === 1)).toBe(true);
    const frames = glasses.count.drawn;
    await pass(3000);
    expect(glasses.count.drawn).toBe(frames);
    expect(onPlay).not.toHaveBeenCalled();
  });

  test('still plays when only the first frame is slow', async () => {
    await show();
    const waits = [190, 4, 4];
    const glasses = fakeGl({ wait: () => jest.advanceTimersByTime(waits.shift()) });
    await open(glasses);
    expect(glasses.uniforms.uRise.every((height) => height === 0)).toBe(true);
    await pass(ACTS.lift.length + 400);
    expect(glasses.uniforms.uRise.every((height) => height === 1)).toBe(true);
    expect(glasses.count.drawn).toBeGreaterThan(50);
  });

  test('keeps the drawn logo when the graphics chip refuses', async () => {
    const r = await show();
    const glasses = fakeGl({ links: false });
    await open(glasses);
    await pass(3000);
    expect(drawnOpacity(r)).toBe(1);
    expect(glasses.count.drawn).toBe(0);
  });

  test('brings the drawn logo back when the 3D surface is taken away, and picks up the same pose when it returns', async () => {
    const r = await show();
    await open(fakeGl());
    await pass(ACTS.lift.length + 400);
    await act(async () => { mockSurface.onGone(); });
    expect(drawnOpacity(r)).toBe(1);
    const again = fakeGl();
    await open(again);
    expect(again.uniforms.uRise.every((height) => height === 1)).toBe(true);
    await pass(UNTIL_SEEN);
    expect(drawnOpacity(r)).toBe(0);
  });

  test('draws one fresh frame when the app comes back to the front', async () => {
    await show();
    const glasses = fakeGl();
    await open(glasses);
    await pass(ACTS.lift.length + 400);
    const frames = glasses.count.drawn;
    const onChange = AppState.addEventListener.mock.calls.filter(([name]) => name === 'change').at(-1)[1];
    await act(async () => { onChange('background'); onChange('active'); });
    expect(glasses.count.drawn).toBe(frames + 1);
  });

  test('opens a fresh 3D surface when its size changes, so a turned phone never shows an empty space', async () => {
    const opened = [];
    const closed = [];
    mockLifecycle = { opened: (size) => opened.push(size), closed: (size) => closed.push(size) };
    const r = await show();
    await open(fakeGl());
    await pass(ACTS.lift.length + 400);
    await r.rerender(stage({ size: 58 }));
    expect(closed).toHaveLength(1);
    expect(opened).toHaveLength(2);
    expect(drawnOpacity(r)).toBe(1);
    const again = fakeGl();
    await open(again);
    await pass(UNTIL_SEEN);
    expect(drawnOpacity(r)).toBe(0);
    expect(again.uniforms.uRise.every((height) => height === 1)).toBe(true);
  });

  test('waits for its page, says when it starts, and says it once', async () => {
    const onPlay = jest.fn();
    const r = await show({ act: 'trust', playing: false, onPlay });
    const glasses = fakeGl();
    await open(glasses);
    const frames = glasses.count.drawn;
    await pass(2000);
    expect(glasses.count.drawn).toBe(frames);
    expect(glasses.uniforms.uTuck).toEqual([0, 0]);
    expect(glasses.uniforms.uRise.every((height) => height === 0)).toBe(true);
    expect(onPlay).not.toHaveBeenCalled();
    await r.rerender(stage({ act: 'trust', playing: true, onPlay }));
    await pass(ACTS.trust.length + 400);
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(glasses.uniforms.uTuck).toEqual([0, 0]);
  });

  test('does not open a 3D surface before it is asked to', async () => {
    const r = await show({ ready: false });
    expect(mockSurface).toBeNull();
    await r.rerender(stage({ ready: true }));
    expect(mockSurface).not.toBeNull();
  });

  test('reads out its name, and stays silent when it has none', async () => {
    const named = await show({ label: 'Towinly tortoise logo' });
    expect(named.getByLabelText('Towinly tortoise logo')).toBeOnTheScreen();
    await named.unmount();
    const silent = await show();
    expect(silent.queryByText(DRAWN)).toBeNull();
    expect(silent.getByText(DRAWN, { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('touching the 3D logo', () => {
  const finger = (pageX, ts, pageY = 100) => ({
    nativeEvent: { touches: [{ pageX, pageY }], pageX, pageY, timestamp: ts },
    touchHistory: {
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: ts,
      touchBank: [{
        touchActive: true,
        startPageX: 100, startPageY: 100, startTimeStamp: 1,
        currentPageX: pageX, currentPageY: pageY, currentTimeStamp: ts,
        previousPageX: 100, previousPageY: 100, previousTimeStamp: ts - 1,
      }],
    },
  });

  async function settled(props) {
    const r = await show(props);
    const glasses = fakeGl();
    await open(glasses);
    await pass(ACTS.lift.length + 400);
    return { host: r.getByTestId('logo3d-lift', { includeHiddenElements: true }), glasses };
  }

  test('hides on a tap, however slow the press, and peeks back out by itself', async () => {
    const { host, glasses } = await settled();
    await act(async () => { host.props.onResponderGrant(finger(100, 1)); });
    await pass(900);
    await act(async () => { host.props.onResponderRelease(finger(102, 901)); });
    await pass(400);
    expect(glasses.uniforms.uTuck).toEqual([1, 1]);
    await pass(2500);
    expect(glasses.uniforms.uTuck).toEqual([0, 0]);
  });

  test('turns with a sideways drag and swings back when let go', async () => {
    const { host, glasses } = await settled();
    const rest = glasses.uniforms.uTurn[0];
    await act(async () => {
      host.props.onResponderGrant(finger(100, 1));
      host.props.onResponderMove(finger(180, 20));
    });
    await pass(1500);
    expect(glasses.uniforms.uTurn[0]).toBeGreaterThan(rest + 0.3);
    await act(async () => { host.props.onResponderRelease(finger(180, 40)); });
    await pass(4000);
    expect(glasses.uniforms.uTurn[0]).toBeCloseTo(rest, 4);
    expect(glasses.uniforms.uTuck).toEqual([0, 0]);
  });

  test('lets the page take over an up or down swipe, and settles', async () => {
    const { host, glasses } = await settled();
    const rest = glasses.uniforms.uTurn[0];
    await act(async () => {
      host.props.onResponderGrant(finger(100, 1));
      host.props.onResponderMove(finger(112, 20, 150));
    });
    expect(host.props.onResponderTerminationRequest(finger(112, 21, 160))).toBe(true);
    await act(async () => { host.props.onResponderTerminate(finger(112, 22, 160)); });
    await pass(4000);
    expect(glasses.uniforms.uTurn[0]).toBeCloseTo(rest, 4);
    expect(glasses.uniforms.uTuck).toEqual([0, 0]);
  });

  test('does not react to touch for people who ask for less motion', async () => {
    mockStill = true;
    const { host } = await settled();
    expect(host.props.onResponderGrant).toBeUndefined();
  });
});

describe('the welcome lockup', () => {
  test('lifts into 3D only after the drawn intro has finished', async () => {
    const r = await render(wrap(<IntroBrandLockup size={96} />));
    await fireEvent(r.getByText('Towinly', { includeHiddenElements: true }), 'layout', { nativeEvent: { layout: { width: 120 } } });
    await pass(INTRO_MS - 50);
    expect(mockSurface).toBeNull();
    await pass(100);
    expect(mockSurface).not.toBeNull();
    await open(fakeGl());
    expect(r.getByLabelText('Towinly tortoise logo')).toBeOnTheScreen();
  });

  test('is in 3D from the start for people who ask for less motion', async () => {
    mockStill = true;
    const r = await render(wrap(<IntroBrandLockup size={96} />));
    await pass(0);
    expect(mockSurface).not.toBeNull();
    expect(r.getByLabelText('Towinly tortoise logo')).toBeOnTheScreen();
  });
});
