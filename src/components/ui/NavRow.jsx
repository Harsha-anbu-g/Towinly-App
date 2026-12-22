// Top nav row (redesign 2026-11-15, owner pick "Simpler top bar"): the
// wordmark on the left, then only two doors on the right: the trust number
// and the bell. Add friends / Add parent left this row and became the last
// row of each hub's list. The earlier centred wordmark and the 56pt captioned
// Friends / Trust / Updates buttons (owner calls 2026-08-19 to 08-26) are
// superseded by that pick. Trust only renders once the score is known, so
// there is no flash of "undefined".
import { useRouter } from 'expo-router';
import { Bell } from '../icons';
import TrustShell from '../TrustShell';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { tr } from '../../i18n';

function IconTarget({ label, onPress, badgeCount, children }) {
  const { t, fontScaleCaps, pressRipple } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={pressRipple}
      hitSlop={4}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingHorizontal: 6,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {children}
      {badgeCount > 0 ? (
        // The "new activity" count, same voice as the tab badges. Hidden from
        // assistive tech: the count is folded into `label`.
        <Text
          numberOfLines={1}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          maxFontSizeMultiplier={fontScaleCaps.chrome}
          style={{
            position: 'absolute',
            top: 2,
            right: 0,
            minWidth: 18,
            height: 18,
            lineHeight: 17,
            borderRadius: 9,
            paddingHorizontal: 5,
            overflow: 'hidden',
            textAlign: 'center',
            fontSize: 12,
            fontWeight: '600',
            backgroundColor: t.badgeFill,
            color: t.badgeText,
          }}
        >
          {badgeCount}
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function NavRow({ trustScore, onAlerts, alertCount = 0, style }) {
  const { t, type, fontScaleCaps } = useTheme();
  const router = useRouter();

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 16,
          paddingRight: 8,
          paddingVertical: 4,
        },
        style,
      ]}
    >
      <Text
        maxFontSizeMultiplier={fontScaleCaps.chrome}
        style={{ fontSize: type.wordmark, fontWeight: '600', color: t.greenDeep, letterSpacing: -0.4 }}
      >
        {tr('Towinly')}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {trustScore != null ? (
          // Opens the Trust Score page. The shield is trust's own glyph and
          // the number keeps the green reserved for trust everywhere else.
          <IconTarget
            label={tr('{trustScore} trust points. Open your Trust Score page', { trustScore })}
            onPress={() => router.push('/trust')}
          >
            <TrustShell size={22} color={t.trustGold} strokeWidth={1.8} />
            <Text
              maxFontSizeMultiplier={fontScaleCaps.chrome}
              style={{ fontSize: type.meta, fontWeight: '700', color: t.trustGold, fontVariant: ['tabular-nums'] }}
            >
              {trustScore === 1 ? tr('1 pt') : tr('{trustScore} pts', { trustScore })}
            </Text>
          </IconTarget>
        ) : null}
        {onAlerts ? (
          <IconTarget
            label={alertCount > 0 ? tr('Updates, {alertCount} new', { alertCount }) : tr('Updates')}
            onPress={onAlerts}
            badgeCount={alertCount}
          >
            <Bell size={24} color={t.ink} strokeWidth={1.8} />
          </IconTarget>
        ) : null}
      </View>
    </View>
  );
}
