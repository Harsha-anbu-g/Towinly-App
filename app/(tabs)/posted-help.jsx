// Posted Help — the elder's second tab (3f). Serif title + the shared
// segmented list (Looking for Help / In Progress / Completed).
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import PostedHelpList from '../../src/components/needs/PostedHelpList';
import Button from '../../src/components/ui/Button';
import Screen from '../../src/components/ui/Screen';
import { centerActionFor } from '../../src/lib/roles';
import { useTheme } from '../../src/theme/ThemeContext';
import { tr } from '../../src/i18n';

export default function PostedHelp() {
  const { t, spacing, type, fontFamily } = useTheme();
  const router = useRouter();
  return (
    // keyboard: the search box above the list (2026-08-28) opens one, and the
    // rows it narrows must stay above it, not under it (UX-702).
    <Screen scroll={false} keyboard contentStyle={{ padding: 0 }}>
      <View style={{ flex: 1, paddingHorizontal: spacing[4], paddingTop: spacing[2] }}>
        {/* The heading and the screen's one filled button (redesign
            2026-11-15): Ask Help left the bottom bar and lives here. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Text
            accessibilityRole="header"
            style={{ flexShrink: 1, paddingVertical: spacing[2], fontFamily: fontFamily.display, fontSize: type.title, color: t.ink, letterSpacing: -0.5 }}
          >
            {tr('Posted Help')}
          </Text>
          <Button title={centerActionFor('ELDER').label} onPress={() => router.push('/(tabs)/action')} />
        </View>
        <PostedHelpList />
      </View>
    </Screen>
  );
}
