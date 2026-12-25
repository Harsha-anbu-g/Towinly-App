import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PanResponder, View } from 'react-native';
import { useReducedMotion as useReducedMotionAtStart } from 'react-native-reanimated';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { LOGO3D_CREAM, TORTOISE_CELL_GREEN } from '../../theme/parity';
import { useTheme } from '../../theme/ThemeContext';
import { createStage, REACH } from './stage';
import Surface, { loadRenderer } from './Surface';

const TAP = 8;

export default function LogoStage({ act, size, ready = true, playing = true, onPlay, label, children }) {
  const { t } = useTheme();
  const stillAtStart = useReducedMotionAtStart();
  const still = useReducedMotion() || stillAtStart;
  const [stage, setStage] = useState(null);
  const [solid, setSolid] = useState(false);
  const told = useRef(onPlay);
  told.current = onPlay;

  useEffect(() => {
    let gone = false;
    loadRenderer().then((createRenderer) => {
      if (gone || !createRenderer) return;
      const ink = { line: t.logoGreen, fill: LOGO3D_CREAM, flatShell: TORTOISE_CELL_GREEN };
      setStage({
        look: `${still} ${t.logoGreen}`,
        ...createStage({
          act,
          still,
          paintWith: (gl) => createRenderer(gl, ink),
          onSolid: setSolid,
          onPlay: () => told.current?.(),
        }),
      });
    }, () => {});
    return () => { gone = true; };
  }, [act, still, t.logoGreen]);

  useEffect(() => { stage?.play(playing); }, [stage, playing]);

  useEffect(() => {
    if (!stage) return undefined;
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') stage.redraw(); });
    return () => sub.remove();
  }, [stage]);

  const touch = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_e, g) => stage.turn(g.dx / size),
    onPanResponderRelease: (_e, g) => {
      if (Math.hypot(g.dx, g.dy) < TAP) stage.hide();
      stage.release();
    },
    onPanResponderTerminate: () => stage.release(),
    onPanResponderTerminationRequest: () => true,
    onShouldBlockNativeResponder: () => false,
  }), [stage, size]);

  const reach = size * REACH;
  const inset = (size - reach) / 2;
  return (
    <View
      testID={`logo3d-${act}`}
      style={{ width: size, height: size }}
      {...(label ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: label } : { 'aria-hidden': true })}
      {...(solid && !still ? touch.panHandlers : null)}
    >
      <View style={{ opacity: solid ? 0 : 1 }}>{children}</View>
      {stage && ready ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: inset, top: inset, width: reach, height: reach }}>
          <Surface key={`${stage.look} ${reach}`} size={reach} onReady={stage.open} onGone={stage.close} />
        </View>
      ) : null}
    </View>
  );
}
