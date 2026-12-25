// The Towinly tortoise, as vector geometry — port of the web's TortoiseMark +
// IntroBrandLockup (Towinly/frontend/src/components/TortoiseMark.jsx and the
// intro-draw beats in index.css). The mark draws itself in where it stands:
// shell first, then the head, the legs in pairs and the seven shell cells;
// "Towinly" fades in under it. Nothing slides, turns or scales.
//
// Web timing, kept verbatim (a logo animating itself in is a brand beat, not a
// UI response — the deliberate exception to the <300ms rule, same as the web):
//   0.0–1.2s shell · 1.2–1.5s head · 1.5–2.0s legs · 2.0–2.6s cells (70ms
//   stagger) · 2.65s wordmark (460ms).
// Reduced-motion users get the finished lockup, static — same as the web.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { motion } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { TORTOISE_CELL_GREEN } from '../theme/parity';
import { CELLS, DRAW, STROKE, VIEWBOX } from './tortoiseMarkPaths';
import LogoStage from './logo3d/LogoStage';
import { tr } from '../i18n';

const APath = Animated.createAnimatedComponent(Path);

// The theme's shared curves, built with Reanimated's own Easing so they run
// as worklets: DRAW beats use the strong ease-in-out (a pen accelerating
// then settling); everything that ARRIVES uses the strong ease-out.
const EASE_DRAW = Easing.bezier(...motion.easing.inOut);
const EASE_ARRIVE = Easing.bezier(...motion.easing.out);

// [delay, duration, easing] per drawn part — verbatim from index.css.
const BEATS = {
  shell: [0, 1200, EASE_DRAW],
  'head-l': [1200, 300, EASE_DRAW],
  'head-r': [1200, 300, EASE_DRAW],
  'leg-tl': [1500, 300, EASE_ARRIVE],
  'leg-tr': [1500, 300, EASE_ARRIVE],
  'leg-bl': [1650, 300, EASE_ARRIVE],
  'leg-br': [1650, 300, EASE_ARRIVE],
};
const CELL_DELAY = 2000; // then +70ms per cell (30–80ms stagger window)
const CELL_STAGGER = 70;
const CELL_DURATION = 200;
const WORD_DELAY = 2650;
const WORD_DURATION = 460;

function DrawPath({ d, length, beat, running, mitre }) {
  // Primed hidden (full dash offset); the beat draws it to 0.
  const offset = useSharedValue(length);
  useEffect(() => {
    if (!running) return;
    const [delay, duration, easing] = beat;
    offset.value = withDelay(delay, withTiming(0, { duration, easing }));
  }, [running, beat, offset]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));
  return (
    <APath
      d={d}
      strokeDasharray={[length, length]}
      animatedProps={animatedProps}
      // the heart's cleft and bottom point are mitred in the artwork; a round
      // join can't reach them
      {...(mitre ? { strokeLinejoin: 'miter', strokeMiterlimit: 4 } : null)}
    />
  );
}

function CellPath({ d, index, running }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (!running) return;
    p.value = withDelay(
      CELL_DELAY + index * CELL_STAGGER,
      withTiming(1, { duration: CELL_DURATION, easing: EASE_ARRIVE })
    );
  }, [running, index, p]);
  const animatedProps = useAnimatedProps(() => ({ opacity: p.value }));
  return <APath d={d} animatedProps={animatedProps} />;
}

export default function TortoiseMark({ size = 82, intro = false, running = false, title }) {
  const { t } = useTheme();
  const stroke = {
    fill: 'none',
    stroke: t.logoGreen,
    strokeWidth: STROKE,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
  return (
    <Svg
      viewBox={VIEWBOX}
      width={size}
      height={size}
      accessible={!!title}
      accessibilityRole="image"
      accessibilityLabel={title}
    >
      <G {...stroke}>
        {DRAW.map(([id, length, d]) =>
          intro ? (
            <DrawPath
              key={id}
              d={d}
              length={length}
              beat={BEATS[id]}
              running={running}
              mitre={id === 'shell'}
            />
          ) : (
            <Path
              key={id}
              d={d}
              {...(id === 'shell' ? { strokeLinejoin: 'miter', strokeMiterlimit: 4 } : null)}
            />
          )
        )}
        {/* Shell cells sit a shade lighter than the outline (artwork parity) */}
        <G stroke={TORTOISE_CELL_GREEN}>
          {CELLS.map(([id, , , d], i) =>
            intro ? (
              <CellPath key={id} d={d} index={i} running={running} />
            ) : (
              <Path key={id} d={d} />
            )
          )}
        </G>
      </G>
    </Svg>
  );
}

/**
 * The mark with "Towinly" under it, both on one centre line, playing the intro
 * on every mount (no once-per-session gate — the web plays it on every landing
 * view). The tortoise draws itself in where it stands, then the name fades in.
 */
export function IntroBrandLockup({ size = 82, gap = 4, wordStyle, playing = true }) {
  const { t } = useTheme();
  const play = !useReducedMotion();
  const [running, setRunning] = useState(false);
  const [settled, setSettled] = useState(!play);
  const shown = useSharedValue(play ? 0 : 1);

  useEffect(() => {
    if (!play || !running) return undefined;
    shown.value = withDelay(WORD_DELAY, withTiming(1, { duration: WORD_DURATION, easing: EASE_ARRIVE }));
    const drawn = setTimeout(() => setSettled(true), WORD_DELAY + WORD_DURATION);
    return () => clearTimeout(drawn);
  }, [play, running, shown]);

  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));
  const word = {
    fontSize: 26,
    fontWeight: '600',
    color: t.ink,
    letterSpacing: -0.5,
    ...wordStyle,
  };

  return (
    <View style={{ alignItems: 'center', gap }}>
      <LogoStage act="lift" size={size} ready={settled} playing={playing} label={tr('Towinly tortoise logo')}>
        <TortoiseMark size={size} intro={play} running={running} />
      </LogoStage>
      <Animated.Text style={[word, fade]} onLayout={() => setRunning(true)}>
        {tr('Towinly')}
      </Animated.Text>
    </View>
  );
}
