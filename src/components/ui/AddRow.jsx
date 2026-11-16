// The last row of a hub's list: the way to add a person (redesign
// 2026-11-15). Add friends / Add parent used to be a button in the top bar;
// as a row it sits where the people are. Blue, because it is an action.
import { ChevronRight } from '../icons';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

export default function AddRow({ icon: Icon, label, onPress }) {
  const { t, type, fontScaleCaps, pressRipple } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={pressRipple}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 64,
        borderTopWidth: 1,
        borderTopColor: t.hairline,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.blueWash, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={22} color={t.blueDeep} strokeWidth={1.8} />
      </View>
      <Text maxFontSizeMultiplier={fontScaleCaps.body} style={{ flex: 1, fontSize: type.body, fontWeight: '600', color: t.blueDeep }}>
        {label}
      </Text>
      <ChevronRight size={18} color={t.inkFaint2} strokeWidth={1.8} />
    </Pressable>
  );
}
