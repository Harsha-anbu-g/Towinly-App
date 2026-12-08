// FieldMessage: the line under a form field. An error (icon + red, spoken on
// the way in) or else a quiet helper. Shared by Input and DateField so every
// field in the kit speaks and looks the same.
import { AlertCircle } from '../icons';
import { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import { announce } from '../../lib/announce';
import { useTheme } from '../../theme/ThemeContext';

export default function FieldMessage({ error, helper }) {
  const { t, spacing, text, fontScaleCaps } = useTheme();

  // accessibilityRole="alert" on the row below is a trait on iOS and Android,
  // not a live region, so on its own nothing is spoken: a person who cannot
  // see the red row pressed Save and heard silence.
  //
  // Only on the way IN. Re-announcing an unchanged message on every keystroke
  // would talk over the typing it is meant to correct, and announcing on the
  // way out would say the error again just as it is fixed.
  const spoken = useRef(null);
  useEffect(() => {
    if (error && error !== spoken.current) announce(error);
    spoken.current = error || null;
  }, [error]);

  if (error) {
    return (
      // Icon + color, never color alone (rulebook: ~8% of men are color-blind
      // and sunlight flattens every phone screen).
      <View
        accessible
        accessibilityRole="alert"
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing[1], marginTop: spacing[2] }}
      >
        <AlertCircle size={16} color={t.redError} strokeWidth={2} style={{ marginTop: 2 }} />
        <Text
          maxFontSizeMultiplier={fontScaleCaps.body}
          style={{ flex: 1, color: t.redError, fontSize: text.sm, lineHeight: 21 }}
        >
          {error}
        </Text>
      </View>
    );
  }
  if (!helper) return null;
  return (
    <Text
      maxFontSizeMultiplier={fontScaleCaps.body}
      style={{ color: t.inkSlate, fontSize: text.sm, marginTop: spacing[2] }}
    >
      {helper}
    </Text>
  );
}
