// Demo accounts — a QUIET footer affordance under the auth forms (a hairline
// "or" divider + two soft buttons), not a promo banner above them. Demo
// logins bypass the rate limiter; one tap, no signup (elder-first trial).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { logIn } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import Button from './ui/Button';
import { announce } from '../lib/announce';
import { SIGN_IN_DEVICE_ERROR, yearsOld } from '../lib/copy';
import { tr } from '../i18n';

// Ages track the demo accounts' seeded birthdates (DemoDataSeeder) — same as
// web. Sarah (FAM-406, 2026-07-19) is the seeded FAMILY seat: fixed sub line,
// no computed age (web parity — she's introduced by relationship, not age).
const DEMO = {
  ELDER: { identifier: 'elder', password: '12345678', get label() { return tr('Try as an Elder'); }, get sub() { return tr('Margaret, {yearsOld}', { yearsOld: yearsOld('1953-05-14') }); } },
  HELPER: { identifier: 'helper', password: '123456789', get label() { return tr('Try as a Helper'); }, get sub() { return tr('Harsha, {yearsOld}', { yearsOld: yearsOld('2003-03-14') }); } },
  FAMILY: { identifier: 'demo.sarah@towin.app', password: 'DemoSarah!2026', get label() { return tr('Try as Family'); }, get sub() { return tr("Sarah, Margaret's daughter"); } },
};

export default function DemoAccountsCard({ collapsed = false }) {
  const { t, spacing, radius, type } = useTheme();
  const { login } = useAuth();
  const router = useRouter();
  const [guestLoading, setGuestLoading] = useState('');
  const [open, setOpen] = useState(!collapsed);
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

  // One chip recipe for all three seats — layout (half column vs full row)
  // is the only thing that varies, so it's the only argument.
  const renderChip = (role, layout) => (
    <Pressable
      key={role}
      accessibilityRole="button"
      accessibilityLabel={DEMO[role].label}
      accessibilityState={{ disabled: !!guestLoading, busy: guestLoading === role }}
      disabled={!!guestLoading}
      onPress={() => handleGuest(role)}
      style={({ pressed }) => ({
        ...layout,
        minHeight: 54,
        backgroundColor: t.canvas,
        borderWidth: 1,
        borderColor: t.fieldLine,
        borderRadius: radius.input,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[2],
        opacity: pressed || (guestLoading && guestLoading !== role) ? 0.6 : 1,
      })}
    >
      <Text style={{ fontSize: type.body, fontWeight: '600', color: t.blueDeep, textAlign: 'center' }}>
        {guestLoading === role ? tr('Opening…') : DEMO[role].label}
      </Text>
      <Text style={{ fontSize: type.caption, color: t.inkSlate, marginTop: 1, textAlign: 'center' }}>{DEMO[role].sub}</Text>
    </Pressable>
  );

  if (!open) {
    return (
      <View style={{ marginTop: spacing[5] }}>
        <Button title={tr('Try the demo')} variant="secondary" onPress={() => setOpen(true)} />
      </View>
    );
  }

  return (
    <View style={{ marginTop: spacing[6] }}>
      {/* hairline "or" divider */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
        <Text style={{ fontSize: type.caption, color: t.inkFaint2 }}>
          {tr('or')}
        </Text>
        <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
      </View>

      <Text style={{ fontSize: type.meta, color: t.inkSlate, textAlign: 'center', marginTop: spacing[4], marginBottom: spacing[3] }}>
        {tr('Just want to see how it works?')}{' '}
        <Text style={{ fontWeight: '600', color: t.ink }}>{tr('Try the demo')}</Text>
      </Text>

      {error ? (
        <Text accessibilityRole="alert" style={{ fontSize: type.body, color: t.redError, textAlign: 'center', marginBottom: spacing[3] }}>
          {error}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing[2] }}>
        {renderChip('ELDER', { flex: 1 })}
        {renderChip('HELPER', { flex: 1 })}
      </View>
      {/* FAM-406 (2026-07-19): the family chip's label + sub don't fit a half
          column, so it takes the full row below the pair (mirrors the
          register role cards). */}
      {renderChip('FAMILY', { marginTop: spacing[2] })}
    </View>
  );
}
