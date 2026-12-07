// The last row of a tab screen must end above the floating Ask AI pill.
// A fixed 120pt bottom padding left Log out and the last feed card under the
// pill on an iPhone with a home indicator (UI/UX audit 2026-11-17).
import {
  ASK_AI_PILL_GAP,
  ASK_AI_PILL_HEIGHT,
  askAiClearance,
  tabBarSpace,
} from '../src/lib/tabBarMetrics';

const pillTop = (insets) => tabBarSpace(insets) + ASK_AI_PILL_GAP + ASK_AI_PILL_HEIGHT;

test.each([0, 20, 34])('home indicator %ipt: the last row ends above the pill', (bottom) => {
  const insets = { top: 0, bottom, left: 0, right: 0 };
  expect(askAiClearance(insets)).toBeGreaterThan(pillTop(insets));
});

test('the old fixed 120 was not enough on a 34pt-indicator iPhone', () => {
  expect(pillTop({ top: 0, bottom: 34, left: 0, right: 0 })).toBeGreaterThan(120);
});
