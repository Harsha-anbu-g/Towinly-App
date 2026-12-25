import { useEffect, useRef } from 'react';
import { PixelRatio } from 'react-native';

export async function loadRenderer() {
  if (!window.WebGLRenderingContext) return null;
  return (await import('./renderer')).createRenderer;
}

export default function Surface({ size, onReady, onGone }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (!gl) return undefined;
    const lost = (event) => {
      event.preventDefault();
      onGone();
    };
    const restored = () => onReady(gl);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    onReady(gl);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      onGone();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [onReady, onGone]);
  const side = PixelRatio.getPixelSizeForLayoutSize(size);
  return <canvas ref={ref} width={side} height={side} style={{ display: 'block', width: size, height: size }} />;
}
