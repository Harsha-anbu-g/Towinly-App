// Redesign 2026-11-15, phase 1 (owner picks: "Four tabs, no menu", "Rows show
// more than a name", "Simpler top bar", green for trust). Pins the new shell
// pieces so a later edit cannot quietly put the old shape back.
import { fireEvent, render } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import { ThemeProvider } from '../src/theme/ThemeContext';
import StageLine from '../src/components/trust/StageLine';
import AddRow from '../src/components/ui/AddRow';
import { UserRoundSearch } from '../src/components/icons';

const fs = require('fs');
const path = require('path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

const wrap = (ui) =>
  render(
    <ThemeProvider>
      <PaperProvider>{ui}</PaperProvider>
    </ThemeProvider>
  );

test('stage line says the stage and fills that many of seven segments', async () => {
  const { getByText, getAllByTestId } = await wrap(<StageLine stageNo={6} stageName="Met" />);
  expect(getByText('Stage 6 of 7 · Met', { includeHiddenElements: true })).toBeTruthy();
  expect(getAllByTestId('stage-segment-filled', { includeHiddenElements: true })).toHaveLength(6);
  expect(getAllByTestId('stage-segment', { includeHiddenElements: true })).toHaveLength(1);
});

test('a fully trusted friendship fills all seven', async () => {
  const { getAllByTestId, queryAllByTestId } = await wrap(<StageLine stageNo={7} stageName="Trusted" />);
  expect(getAllByTestId('stage-segment-filled', { includeHiddenElements: true })).toHaveLength(7);
  expect(queryAllByTestId('stage-segment', { includeHiddenElements: true })).toHaveLength(0);
});

test('add row is one labelled button that fires', async () => {
  const onPress = jest.fn();
  const { getByRole } = await wrap(<AddRow icon={UserRoundSearch} label="Add friends" onPress={onPress} />);
  await fireEvent.press(getByRole('button', { name: 'Add friends' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('both hubs show the stage line, the score and the add row', () => {
  for (const file of ['src/components/trust/MyHelpersPanel.jsx', 'src/components/trust/MyEldersPanel.jsx']) {
    const src = read(file);
    expect(src).toContain('<StageLine stageNo={stageNo} stageName={stageName} />');
    expect(src).toContain('totalMax');
    expect(src).toContain("<AddRow icon={UserRoundSearch} label={tr('Add friends')}");
  }
});

test('the tab bar has no raised middle button and four named tabs', () => {
  const layout = read('app/(tabs)/_layout.jsx');
  expect(layout).not.toContain('CenterActionButton');
  expect(layout).not.toContain('tabBarButton');
  expect(layout).toContain("title: tr('Profile')");
  expect(layout).toContain("title: tr('Help')");
});

test("the elder's Help tab carries the one Ask Help button", () => {
  const src = read('app/(tabs)/posted-help.jsx');
  expect(src).toContain("<Button title={centerActionFor('ELDER').label} onPress={() => router.push('/(tabs)/action')} />");
});

test('the trust ladder is green, never the action blue', () => {
  const src = read('src/components/trust/TrustLadder.jsx');
  expect(src).toContain('t.trustGold');
  expect(src).not.toMatch(/t\.blue\b/);
});
