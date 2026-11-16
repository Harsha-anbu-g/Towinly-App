// Where a friendship stands, at a glance, under the name on a hub row
// (redesign 2026-11-15, owner pick "Rows show more than a name", which
// supersedes the 2026-08-26 name-only row): "Stage 6 of 7 · Met" and seven
// short segments, filled up to the stage. Green, because green is trust
// (HCI rule 4). Decorative for a screen reader: the row's own label already
// speaks the stage.
import { Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { tr } from '../../i18n';

const STAGES = 7;

export default function StageLine({ stageNo, stageName }) {
  const { t, type } = useTheme();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ gap: 6, marginTop: 3 }}>
      <Text numberOfLines={1} style={{ fontSize: type.meta, color: t.inkFaint2 }}>
        {tr('Stage {stageNo} of 7 · {stageName}', { stageNo, stageName })}
      </Text>
      <View style={{ flexDirection: 'row', gap: 4, maxWidth: 180 }}>
        {Array.from({ length: STAGES }, (_, i) => (
          <View
            key={i}
            testID={i < stageNo ? 'stage-segment-filled' : 'stage-segment'}
            style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < stageNo ? t.trustGold : t.avatarGrey }}
          />
        ))}
      </View>
    </View>
  );
}
