import { ACTS, createMotion } from './motion';

export const REACH = 1.4;
const SMOOTH = 34;
const UNTIL_SEEN = 80;

export function createStage({ act, still, paintWith, onSolid, onPlay }) {
  const motion = createMotion(ACTS[act]);
  let gl = null;
  let paint = null;
  let ticket = 0;
  let unseen = 0;
  let playing = false;
  let begun = false;
  let calm = still;

  const show = (frame) => {
    paint(frame, { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, scale: 1 / REACH });
    gl.endFrameEXP?.();
  };
  const timed = () => {
    const before = performance.now();
    show(motion.pose());
    gl.getError();
    return performance.now() - before;
  };
  const tick = (now) => {
    ticket = 0;
    const { frame, moving } = motion.step(now);
    show(frame);
    if (moving) wake();
  };
  const wake = () => {
    if (ticket || calm || !playing || !paint) return;
    if (!begun) onPlay();
    begun = true;
    ticket = requestAnimationFrame(tick);
  };
  const rest = () => {
    cancelAnimationFrame(ticket);
    ticket = 0;
  };
  const uncover = () => {
    if (paint && gl.endFrameEXP) unseen = setTimeout(onSolid, UNTIL_SEEN, true);
    else onSolid(Boolean(paint));
  };

  if (still) motion.finish();

  return {
    open(surface) {
      rest();
      clearTimeout(unseen);
      gl = surface;
      try {
        paint = paintWith(gl);
        const first = timed();
        if (!calm && gl.endFrameEXP && Math.min(first, timed(), timed()) > SMOOTH) {
          calm = true;
          motion.finish();
          timed();
        }
      } catch {
        paint = null;
      }
      uncover();
      wake();
    },
    close() {
      rest();
      clearTimeout(unseen);
      paint = null;
      onSolid(false);
    },
    play(on) {
      playing = on;
      if (on) wake();
      else rest();
    },
    redraw() {
      if (paint) show(motion.pose());
    },
    hide() {
      motion.hide();
      wake();
    },
    turn(turns) {
      motion.spin(turns);
      wake();
    },
    release() {
      motion.home();
      wake();
    },
  };
}
