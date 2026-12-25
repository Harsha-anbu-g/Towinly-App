import { render } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';
import { ThemeProvider } from '../src/theme/ThemeContext';
import TortoiseMark from '../src/components/TortoiseMark';
import { CELLS, DRAW, STROKE, VIEWBOX } from '../src/components/tortoiseMarkPaths';

const wrap = (ui) => render(<ThemeProvider>{ui}</ThemeProvider>);

test('geometry: 7 drawn parts + 7 cells, measured lengths, artwork window', () => {
  expect(DRAW).toHaveLength(7);
  expect(CELLS).toHaveLength(7);
  expect(VIEWBOX).toBe('187 196 876 876');
  expect(STROKE).toBe(27);
  for (const [id, length] of DRAW) {
    expect(typeof id).toBe('string');
    expect(length).toBeGreaterThan(100); // real measured lengths, not fractions
  }
  // mirrored halves must measure identical (the mark is exactly symmetric)
  const len = Object.fromEntries(DRAW.map(([id, l]) => [id, l]));
  expect(len['head-l']).toBe(len['head-r']);
  expect(len['leg-tl']).toBe(len['leg-tr']);
  expect(len['leg-bl']).toBe(len['leg-br']);
});

test('static mark renders with an accessible title', async () => {
  const { getByLabelText } = await wrap(<TortoiseMark title="Towinly tortoise logo" />);
  expect(getByLabelText('Towinly tortoise logo')).toBeOnTheScreen();
});

test('every part appears where it stands: nothing grows, slides or turns', async () => {
  const animated = jest.spyOn(Reanimated, 'useAnimatedProps');
  await wrap(<TortoiseMark intro running />);
  const moves = animated.mock.calls.map(([props]) => Object.keys(props()).join());
  animated.mockRestore();
  expect(moves.filter((name) => name === 'strokeDashoffset')).toHaveLength(DRAW.length);
  expect(moves.filter((name) => name === 'opacity')).toHaveLength(CELLS.length);
  expect(moves).toHaveLength(DRAW.length + CELLS.length);
});
