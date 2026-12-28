import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { tr } from '../../i18n';

/** `inRow`: the row around it is already one button and speaks for the name, so this only takes the touch. `label`: spoken instead of "their profile". */
export default function PersonLink({ userId, name, label, children, style, hitSlop = 8, inRow = false }) {
  const router = useRouter();
  const { pressRipple } = useTheme();
  const spoken = inRow
    ? { accessible: false, tabIndex: -1 }
    : { accessibilityRole: 'button', accessibilityLabel: label ?? tr("{name}'s profile", { name: name || tr('Friend') }) };
  return (
    <Pressable
      {...spoken}
      disabled={!userId}
      onPress={() => router.push(`/user/${userId}`)}
      hitSlop={hitSlop}
      android_ripple={pressRipple}
      style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}
