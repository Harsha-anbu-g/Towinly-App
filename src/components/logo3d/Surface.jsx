import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { createRenderer } from './renderer';

const BUILT_IN = Boolean(requireOptionalNativeModule('ExponentGLObjectManager') && requireOptionalNativeModule('ExponentGLView'));
const FINER = Platform.OS === 'android' ? 2 : 1;

export const loadRenderer = async () => (BUILT_IN ? createRenderer : null);

export default function Surface({ size, onReady, onGone }) {
  const { GLView } = require('expo-gl');
  useEffect(() => onGone, [onGone]);
  const side = size * FINER;
  const inset = (size - side) / 2;
  return (
    <GLView
      onContextCreate={onReady}
      style={{
        position: 'absolute',
        left: inset,
        top: inset,
        width: side,
        height: side,
        ...(FINER > 1 ? { transform: [{ scale: 1 / FINER }] } : null),
      }}
    />
  );
}
