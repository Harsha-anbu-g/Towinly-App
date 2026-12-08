// Input — Material outlined text field (react-native-paper) under the app's
// own API: label, error (announced out loud on the way in), helper, an
// optional leading `icon`, and an optional rightSlot overlay (used for the
// password eye toggles).
// Elder rules: >=48pt, 18px text.
//
// The leading icon goes through Paper's own `left` slot rather than the
// absolute overlay rightSlot uses. The overlay trick works on the right because
// nothing else lives there; on the left it would sit on top of the floating
// label, which starts at the same x. Paper's slot is the control that knows to
// move the label out of the icon's way (2026-08-19).
// memo'd: Paper inputs animate a floating label, so sibling fields skipping
// re-renders per keystroke is what keeps slow typists free of keyboard lag.
import { memo } from 'react';
import { View } from 'react-native';
import { TextInput as PaperInput } from 'react-native-paper';
import { useTheme } from '../../theme/ThemeContext';
import FieldMessage from './FieldMessage';

export default memo(function Input({
  label,
  value,
  onChangeText,
  error,
  helper,
  style,
  inputStyle,
  icon: LeadingIcon,
  rightSlot,
  ...rest
}) {
  const { t, radius, text, fontScaleCaps } = useTheme();

  // The error is spoken on the way in by FieldMessage (shared with DateField).

  return (
    <View style={style}>
      <View>
        <PaperInput
          mode="outlined"
          label={label}
          accessibilityLabel={label}
          maxFontSizeMultiplier={fontScaleCaps.body}
          value={value}
          onChangeText={onChangeText}
          error={!!error}
          style={[
            { backgroundColor: t.canvas, fontSize: text.base, minHeight: 48 },
            // 48, not 40 — the eye slot occupies 46pt from the right edge;
            // long values were rendering underneath it (rulebook pass).
            rightSlot ? { paddingRight: 48 } : null,
            inputStyle,
          ]}
          outlineStyle={{ borderRadius: radius.input }}
          left={
            LeadingIcon ? (
              <PaperInput.Icon
                // Decorative: the field's own label already says what belongs
                // here, so a screen reader announcing "email icon" before
                // "Email" is one more thing to listen past. Only
                // importantForAccessibility is used — accessibilityElementsHidden
                // and focusable are native-only and react-native-web forwards
                // them to the DOM as an invalid `accessible` attribute.
                importantForAccessibility="no"
                icon={() => <LeadingIcon size={20} color={t.ink3} strokeWidth={2} />}
              />
            ) : undefined
          }
          {...rest}
        />
        {rightSlot ? (
          <View
            style={{
              position: 'absolute',
              right: 2,
              top: 6,
              bottom: 0,
              justifyContent: 'center',
            }}
          >
            {rightSlot}
          </View>
        ) : null}
      </View>
      <FieldMessage error={error} helper={helper} />
    </View>
  );
});
