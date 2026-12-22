import Svg, { G, Path } from 'react-native-svg';
import { CELLS, DRAW } from './tortoiseMarkPaths';

const VIEWBOX = '285 395 680 680';
const UNITS_PER_STROKE = 680 / 24;
const SHELL = DRAW.find(([id]) => id === 'shell').at(-1);
const LINES = CELLS.map((cell) => cell.at(-1));

export default function TrustShell({ size = 24, strokeWidth = 2, color = 'currentColor' }) {
  const outline = strokeWidth * UNITS_PER_STROKE;
  return (
    <Svg width={size} height={size} viewBox={VIEWBOX}>
      <G fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
        <Path d={SHELL} strokeWidth={outline} strokeLinejoin="miter" strokeMiterlimit={4} />
        {LINES.map((d) => (
          <Path key={d.slice(0, 24)} d={d} strokeWidth={outline * 0.75} />
        ))}
      </G>
    </Svg>
  );
}
