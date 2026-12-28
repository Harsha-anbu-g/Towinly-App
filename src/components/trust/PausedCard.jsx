// On-a-break card (HCI rule 3): a paused friendship stays visible with one
// obvious way back — Resume. Pausing freezes trust steps AND messages
// (backend rule: the whole connection is PAUSED), so the copy says exactly that.
import { Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import Avatar from '../ui/Avatar';
import PersonLink from '../ui/PersonLink';
import Button from '../ui/Button';
import { tr } from '../../i18n';

export default function PausedCard({ conn, onResume, resuming }) {
  const { t, radius, type, fontFamily } = useTheme();
  return (
    <View style={{ backgroundColor: t.canvas, borderWidth: 1, borderColor: t.border, borderRadius: radius.card, padding: 16, marginTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <PersonLink userId={conn.otherUserId} name={conn.otherUserName}>
          <Avatar name={conn.otherUserName} uri={conn.otherUserPhotoUrl} size={40} />
        </PersonLink>
        <View style={{ flex: 1 }}>
          <PersonLink userId={conn.otherUserId} name={conn.otherUserName} style={{ alignSelf: 'flex-start' }}>
            <Text style={{ fontFamily: fontFamily.display, fontSize: type.cardTitle, color: t.ink }}>{conn.otherUserName}</Text>
          </PersonLink>
          <Text style={{ fontSize: type.caption, color: t.inkSlate, marginTop: 1, lineHeight: 16 }}>
            {tr('On a break. Trust steps and messages are paused.')}
          </Text>
        </View>
      </View>
      <Button title={tr('Resume')} variant="secondary" loading={resuming} onPress={onResume} style={{ marginTop: 12 }} />
    </View>
  );
}
