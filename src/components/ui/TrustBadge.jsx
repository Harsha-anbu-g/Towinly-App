// Trust chip — sky-wash fill, blue-soft hairline, the trust number ALWAYS in gold
// (DESIGN.md: gold is reserved for trust; sky-blue is reserved for actions).
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { tr } from '../../i18n';

export default function TrustBadge({ score, label = score === 1 ? tr('point') : tr('points'), onPress, style }) {
  const { t, spacing, radius, text, fontScaleCaps, pressRipple } = useTheme();
  const chip = (
    <View
      // Without `accessible` the label never reaches VoiceOver (View defaults
      // isAccessibilityElement to false), so the chip read as a bare number
      // beside a bare word. The chip is one idea, so collapsing it is right.
      accessible={!onPress}
      accessibilityLabel={tr('Trust score {score}', { score })}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: t.blueTint,
          borderWidth: 1,
          borderColor: t.blueSoft,
          borderRadius: radius.pill,
          paddingHorizontal: spacing[3],
          paddingVertical: spacing[1],
          gap: spacing[1],
        },
        style,
      ]}
    >
      <Text
        maxFontSizeMultiplier={fontScaleCaps.chrome}
        style={{ color: t.trustGold, fontSize: text.sm, fontWeight: '600', fontVariant: ['tabular-nums'] }}
      >
        {score}
      </Text>
      <Text maxFontSizeMultiplier={fontScaleCaps.chrome} style={{ color: t.trustGold, fontSize: text.sm }}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return chip;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('Trust score {score}. See how it was earned', { score })}
      onPress={onPress}
      hitSlop={10}
      android_ripple={pressRipple}
      style={({ pressed }) => ({ alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}
    >
      {chip}
    </Pressable>
  );
}
