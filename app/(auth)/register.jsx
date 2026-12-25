// Register, step 1 of 2: "Who are you joining as?" on a page of its own
// (owner call 2026-08-28). The form that used to sit under the role cards now
// lives in create-account.jsx and receives the answer as a route param, so
// this page has exactly one job — the decision that shapes the whole account
// (rulebook: one idea per screen).
//
// One touch, no Continue button: each role is a hairline row that opens the
// form, the same row grammar as My Helpers and My Family (owner calls
// 2026-08-26, "no double clicking"). The form page names the choice back and
// offers Change, so a slip costs one tap (HCI 3, user control).
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Armchair, ChevronRight, HandHeart, Users } from '../../src/components/icons';
import TortoiseMark from '../../src/components/TortoiseMark';
import Screen from '../../src/components/ui/Screen';
import TextLink from '../../src/components/ui/TextLink';
import DemoAccountsCard from '../../src/components/DemoAccountsCard';
import { showDemoAccounts } from '../../src/lib/appEnv';
import { SIGNUP_ROLE_PROMPT, SIGNUP_ROLES } from '../../src/data/signupRoles';
import { useTheme } from '../../src/theme/ThemeContext';
import { spacing } from '../../src/theme/tokens';
import { tr } from '../../src/i18n';

// One picture per seat, so the three choices can be told apart before a word
// is read (owner 2026-11-15: this page was "not good", three bare text rows
// on an empty screen). Green, the brand's own colour: the icon says who you
// are, it is not the thing you press. The whole card is.
const ROLE_ICONS = { ELDER: Armchair, HELPER: HandHeart, FAMILY: Users };
const ICON_BED = 52;

export default function Register() {
  const { t, type, text, radius, fontFamily, pressRipple } = useTheme();
  const router = useRouter();

  const choose = (role) => router.push({ pathname: '/(auth)/create-account', params: { role } });

  return (
    <Screen back contentStyle={{ paddingHorizontal: spacing[6] }}>
      <View style={{ marginTop: spacing[6] }}>
        <TortoiseMark size={44} />
        <Text
          accessibilityRole="header"
          style={{ fontFamily: fontFamily.display, fontSize: text['3xl'], color: t.ink, letterSpacing: -0.5, marginTop: spacing[4] }}
        >
          {tr('Join Towinly')}
        </Text>
        <Text style={{ fontSize: type.body, color: t.ink3, marginTop: spacing[1], marginBottom: spacing[8] }}>
          {tr('Create your free account in minutes.')}
        </Text>

        {/* Body size and bold, the same setting finish-setup gives its role
            question (DEEP-16): this is the screen's one real question. A
            header, so a screen reader can jump straight to it. */}
        <Text
          accessibilityRole="header"
          style={{ fontSize: type.body, fontWeight: '600', color: t.ink, marginBottom: spacing[3] }}
        >
          {tr(SIGNUP_ROLE_PROMPT)}
        </Text>

        {/* Three cards, not three rows: this is the one choice on the page and
            it decides which app the person gets. A filled card needs no
            border to be findable. */}
        <View style={{ gap: spacing[3] }}>
          {SIGNUP_ROLES.map(({ value, label, desc }) => {
            const Icon = ROLE_ICONS[value];
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={`${label}. ${desc}`}
                onPress={() => choose(value)}
                android_ripple={pressRipple}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing[4],
                  minHeight: 84,
                  padding: spacing[4],
                  borderRadius: radius.card,
                  backgroundColor: t.surfaceFill,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <View
                  style={{
                    width: ICON_BED,
                    height: ICON_BED,
                    borderRadius: ICON_BED / 2,
                    backgroundColor: t.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={26} color={t.trustGold} strokeWidth={1.8} />
                </View>
                <View style={{ flex: 1 }}>
                  {/* The option's NAME at least as large as its description
                      (audit 2026-08-19): weight carries the hierarchy. */}
                  <Text style={{ fontSize: type.cardTitle, fontWeight: '600', color: t.ink }}>{label}</Text>
                  {/* inkSlate, not ink4: this copy decides an identity and must
                      clear 4.5:1. Body size, because it is read, not scanned, and
                      misreading it signs the person up as the wrong person. */}
                  <Text style={{ fontSize: type.body, color: t.inkSlate, marginTop: 2, lineHeight: 24 }}>
                    {desc}
                  </Text>
                </View>
                <ChevronRight size={18} color={t.inkFaint2} strokeWidth={1.8} />
              </Pressable>
            );
          })}
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: spacing[8],
          }}
        >
          <Text style={{ fontSize: type.body, color: t.ink3 }}>{tr('Already have an account?')}{' '}</Text>
          <TextLink label={tr('Log in')} onPress={() => router.push('/(auth)/login')} />
        </View>
        {showDemoAccounts() ? <DemoAccountsCard collapsed /> : null}
      </View>
    </Screen>
  );
}
