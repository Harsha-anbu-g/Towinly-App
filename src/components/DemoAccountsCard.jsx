// Demo accounts: a boxed row of three seats above the auth forms, the same box
// the website uses, so a recruiter sees it without scrolling (owner 2026-12-26).
// One tap, no signup.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { logIn } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { announce } from '../lib/announce';
import { SIGN_IN_DEVICE_ERROR } from '../lib/copy';
import { tr } from '../i18n';

const DEMO = {
  ELDER: { identifier: 'elder', password: '12345678', get label() { return tr('Elder'); }, get name() { return tr('Try as an Elder'); } },
  HELPER: { identifier: 'helper', password: '123456789', get label() { return tr('Helper'); }, get name() { return tr('Try as a Helper'); } },
  FAMILY: { identifier: 'demo.sarah@towin.app', password: 'DemoSarah!2026', get label() { return tr('Family'); }, get name() { return tr('Try as Family'); } },
};

export default function DemoAccountsCard() {
  const { t, spacing, radius, type } = useTheme();
  const { login } = useAuth();
  const router = useRouter();
  const [guestLoading, setGuestLoading] = useState('');
  const [error, setError] = useState('');
  const report = (message) => {
    setError(message);
    if (message) announce(message);
  };

  const handleGuest = async (role) => {
    setGuestLoading(role);
    report('');
    try {
      const { identifier, password } = DEMO[role];
      const data = await logIn({ identifier, password });
      // login() returns false when this device rejects the token (malformed, or
      // already expired against a clock set far ahead). Navigating anyway put
      // the person back on Login with nothing said. Same handling as login.jsx.
      if (!(await login(data.token))) {
        report(tr(SIGN_IN_DEVICE_ERROR));
        return;
      }
      router.replace('/'); // index routes by role/verification state
    } catch (err) {
      report(
        err?.response?.status === 429
          ? err.response.data?.message || tr('Too many attempts. Please try again later.')
          : tr('Could not start demo session. Please try again.')
      );
    } finally {
      setGuestLoading('');
    }
  };

  return (
    <View
      style={{
        backgroundColor: t.blueWash,
        borderWidth: 1.5,
        borderColor: t.blue,
        borderRadius: radius.card,
        padding: spacing[4],
        marginTop: spacing[3],
        marginBottom: spacing[6],
      }}
    >
      <View style={{ position: 'absolute', top: -13, left: 0, right: 0, alignItems: 'center' }}>
        <View style={{ backgroundColor: t.badgeFill, borderRadius: radius.pill, paddingVertical: 3, paddingHorizontal: spacing[3] }}>
          <Text style={{ fontSize: type.meta, fontWeight: '600', color: t.badgeText }}>{tr('Try the demo')}</Text>
        </View>
      </View>
      <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink, textAlign: 'center', marginTop: spacing[1], marginBottom: spacing[3] }}>
        {tr('Just want to see how it works?')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] }}>
        {Object.entries(DEMO).map(([role, { label, name }]) => (
          <Pressable
            key={role}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ disabled: !!guestLoading, busy: guestLoading === role }}
            disabled={!!guestLoading}
            onPress={() => handleGuest(role)}
            style={({ pressed }) => ({
              flexGrow: 1,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: spacing[3],
              backgroundColor: t.canvas,
              borderWidth: 1.5,
              borderColor: t.blueSoft,
              borderRadius: radius.pill,
              opacity: pressed || (guestLoading && guestLoading !== role) ? 0.6 : 1,
            })}
          >
            <Text style={{ fontSize: type.body, fontWeight: '600', color: t.blueDeep }}>
              {guestLoading === role ? tr('Opening…') : label}
            </Text>
          </Pressable>
        ))}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={{ fontSize: type.body, color: t.redError, textAlign: 'center', marginTop: spacing[3] }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
