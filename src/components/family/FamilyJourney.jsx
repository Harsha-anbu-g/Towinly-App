// What a family member sees at a glance about one linked parent: today's
// check-in and how many help requests are open. Read-only: acting on any of it
// belongs to guardian mode and is gated separately.
import { Check, Clock } from '../icons';
import { Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { tr } from '../../i18n';

// Today's check-in, as a chip. Green = achieved (the parent is accounted for);
// neutral grey = simply not yet, which must never read as alarming — "no
// check-in yet today" at 9am is normal, and colouring it red would teach
// families to panic (HCI 2: honest words, honest colour).
function CheckInChip({ checkedInToday }) {
  const { t, spacing, radius, type } = useTheme();
  const Icon = checkedInToday ? Check : Clock;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        backgroundColor: checkedInToday ? t.greenTint : t.chipNeutral,
        borderWidth: 1,
        borderColor: checkedInToday ? t.greenLine : t.greyLine,
        borderRadius: radius.pill,
        paddingVertical: 4,
        paddingHorizontal: 12,
      }}
    >
      <Icon
        size={14}
        color={checkedInToday ? t.greenDeep : t.greyText}
        strokeWidth={checkedInToday ? 2.5 : 2}
      />
      <Text
        style={{
          fontSize: type.meta,
          fontWeight: '600',
          color: checkedInToday ? t.greenDeep : t.greyText,
        }}
      >
        {checkedInToday ? tr('Checked in today') : tr('No check-in yet today')}
      </Text>
    </View>
  );
}

// The status line under a parent's name: check-in chip plus, when there are
// any, how many help requests are open.
export function ParentStatusLine({ journey }) {
  const { t, spacing, type } = useTheme();
  if (!journey) return null;
  const open = journey.openNeedsCount ?? 0;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: spacing[3],
        marginTop: spacing[3],
      }}
    >
      <CheckInChip checkedInToday={!!journey.checkedInToday} />
      {open > 0 ? (
        <Text style={{ fontSize: type.meta, color: t.inkSlate }}>
          {open === 1 ? tr('1 help request open') : tr('{open} help requests open', { open })}
        </Text>
      ) : null}
    </View>
  );
}
