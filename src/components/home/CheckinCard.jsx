// Daily check-in hero (3a) — the one feature on Home. The only warm surface
// left in the app: heroParchment fill, hairline border, radius 18.
//
// The card leads with the reason rather than the score (web Streaks parity,
// 2026-08-02): tapping "I'm here today" is what puts "All looks well —
// Margaret checked in today" on her family's own page, and she should be able
// to see that is what she is doing — by name, before she taps. The streak
// sits underneath: the reward, not the reason.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Check } from '../icons';
import { useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { friendlyWriteError } from '../../api/client';
import { getFamilyLinks } from '../../api/family';
import { checkInToday, getMyStreak } from '../../api/streaks';
import { familyNamesLabel } from '../../lib/copy';
import { buildWeek } from '../../lib/streaks';
import { useToast } from '../../context/ToastContext';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { DURATION, EASE } from '../../theme/motion';
import { useTheme } from '../../theme/ThemeContext';
import Button from '../ui/Button';
import LoadError from '../ui/LoadError';
import SkeletonCard from '../ui/Skeleton';
import TextLink from '../ui/TextLink';
import { tr } from '../../i18n';

/**
 * Who today's check-in reaches — directly under the button, because it is the
 * reason the button exists, not a footnote. With nobody linked this becomes a
 * quiet invitation. Never a warning: an elder with no family on Towinly is
 * not doing anything wrong.
 */
function FamilyNote({ names, checkedIn }) {
  const { t, text } = useTheme();
  const router = useRouter();
  const label = familyNamesLabel(names);

  if (!label) {
    return (
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: 4,
          marginTop: 12,
        }}
      >
        <TextLink label={tr('Add your family')} onPress={() => router.push('/family')} />
        <Text style={{ fontSize: text.sm, color: t.inkSlate, lineHeight: 22 }}>
          {tr('and they will see you checked in.')}
        </Text>
      </View>
    );
  }

  return (
    <Text
      accessibilityLiveRegion="polite"
      style={{
        fontSize: text.sm,
        fontWeight: '600',
        color: checkedIn ? t.greenDeep : t.inkSlate,
        textAlign: 'center',
        lineHeight: 22,
        marginTop: 12,
      }}
    >
      {checkedIn ? tr('{label} can see you checked in.', { label }) : tr('{label} will see this.', { label })}
    </Text>
  );
}

function WeekStrip({ week }) {
  const { t, radius, type } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {week.map((d, i) => (
        <View
          key={i}
          accessible
          accessibilityLabel={`${d.name}: ${
            d.done ? tr('checked in') : d.today ? tr('today') : d.future ? tr('upcoming') : tr('missed')
          }`}
          style={{ flex: 1, alignItems: 'center', gap: 4 }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              // Green lives only in the check mark itself — washes read minty
              // Redesign 2026-11-15: a kept day is a filled green dot and today
              // is a green ring. Green is trust and state; blue stays for the
              // one button on the page.
              ...(d.done
                ? { backgroundColor: t.trustGold }
                : d.today
                  ? { backgroundColor: t.surface, borderWidth: 2, borderColor: t.trustGold }
                  : { backgroundColor: t.greyFill3 }),
            }}
          >
            {d.done ? (
              <Check size={14} color={t.surface} strokeWidth={2.5} />
            ) : d.today ? (
              <Text style={{ fontSize: type.caption, fontWeight: '600', color: t.trustGold }}>·</Text>
            ) : null}
          </View>
          <Text
            style={{
              fontSize: type.meta,
              fontWeight: d.today ? '600' : '400',
              color: d.today ? t.trustGold : d.future ? t.greyText2 : t.inkSlate,
            }}
          >
            {d.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function CheckinCard() {
  const { t, spacing, radius, type, text, fontFamily } = useTheme();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const reducedMotion = useReducedMotion();
  // Peak-end (rulebook pass 2026-07-27): the app used to toast and navigate
  // AWAY from the streak number the person just earned. Now the moment stays
  // on screen — the numeral settles in with one gentle scale (transform-only,
  // <300ms, ease-out; reduced motion snaps), and the person leaves when ready.
  const [justCheckedIn, setJustCheckedIn] = useState(false);
  const pop = useRef(new Animated.Value(1)).current;

  const { data: streak, isLoading, isLoadingError: isError, refetch } = useQuery({
    queryKey: ['streak-me'],
    queryFn: getMyStreak,
  });

  // Who sees this check-in. Only links where she sits in the elder seat — the
  // family she watches over herself are on the other side and see nothing. The
  // check-in itself never waits on this call, and on a failure the whole line
  // goes quiet: an empty list would render "Add your family", telling an elder
  // whose daughter IS linked that she is not (deep audit). Saying nothing is
  // honest; inviting a duplicate request is a claim.
  const { data: familyLinks, isLoadingError: familyFailed } = useQuery({
    queryKey: ['family-links'],
    queryFn: getFamilyLinks,
  });
  const familyNames = (familyLinks?.activeLinks || [])
    .filter((l) => l.iAmElder)
    .map((l) => l.otherUserName)
    .filter(Boolean);

  const checkin = useMutation({
    mutationFn: checkInToday,
    onSuccess: (data) => {
      queryClient.setQueryData(['streak-me'], { ...data, alreadyCheckedIn: true });
      setJustCheckedIn(true);
      if (!reducedMotion) {
        pop.setValue(0.92);
        Animated.timing(pop, {
          toValue: 1,
          duration: DURATION.base,
          easing: EASE.out,
          useNativeDriver: true,
        }).start();
      }
    },
    onError: (err) =>
      showToast(friendlyWriteError(err, tr('Could not check in right now. Please try again.')), 'error'),
  });

  const sending = useRef(false);
  const checkInOnce = () => {
    if (sending.current) return;
    sending.current = true;
    checkin.mutate(undefined, {
      onSettled: () => {
        sending.current = false;
      },
    });
  };

  const done = streak?.alreadyCheckedIn;
  const current = streak?.currentStreak ?? 0;
  const week = buildWeek(streak);

  return (
    <View
      style={{
        backgroundColor: t.heroParchment,
        borderWidth: 1,
        borderColor: t.border,
        borderRadius: radius.hero,
        padding: spacing[5],
        gap: spacing[5],
      }}
    >
      {isLoading ? (
        <SkeletonCard lines={3} />
      ) : isError ? (
        // A failed fetch must not show "0 days in a row" — that reads as a broken streak
        <LoadError bare what={tr('your check-in')} onRetry={refetch} />
      ) : (
        <>
          {/* The reason, before the score: who this one tap reassures. Centred,
              with one large green tick once it is done, so the answer to "did
              it work?" is readable from across the room (HCI rule 1). */}
          <View style={{ alignItems: 'center', gap: spacing[4] }}>
            {done ? (
              <View
                testID="checkin-done-mark"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: radius.pill,
                  backgroundColor: t.trustGold,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check size={28} color={t.surface} strokeWidth={2.5} />
              </View>
            ) : null}
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: fontFamily.display,
                fontSize: 28,
                lineHeight: 33,
                color: t.ink,
                letterSpacing: -0.5,
                textAlign: 'center',
              }}
            >
              {!done
                ? tr("Let your family know you're alright.")
                : familyNames.length > 0
                  ? tr("Your family knows you're alright today.")
                  : tr('You checked in today.')}
            </Text>
          </View>

          <View>
            {done ? (
              <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink, textAlign: 'center' }}>
                {justCheckedIn
                  ? tr('Day {current}. See you tomorrow', { current })
                  : tr('Checked in for today')}
              </Text>
            ) : (
              <Button
                title={checkin.isPending ? tr('Checking in…') : tr("I'm here today")}
                variant="primary"
                onPress={checkInOnce}
                loading={checkin.isPending}
              />
            )}
            {familyFailed ? null : <FamilyNote names={familyNames} checkedIn={done} />}
          </View>

          {/* The run of days behind it — the reward, not the reason. One line:
              the streak on the left, the best ever on the right. */}
          <View style={{ borderTopWidth: 1, borderTopColor: t.border, paddingTop: spacing[4], gap: spacing[4] }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing[3] }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexShrink: 1 }}>
                <Animated.Text
                  style={{
                    fontFamily: fontFamily.display,
                    fontSize: type.bigNumber,
                    lineHeight: type.bigNumber + 2,
                    color: t.ink,
                    fontVariant: ['tabular-nums'],
                    transform: [{ scale: pop }],
                  }}
                >
                  {current}
                </Animated.Text>
                <Text style={{ fontSize: type.body, color: t.inkSlate }}>
                  {current === 1 ? tr('day in a row') : tr('days in a row')}
                </Text>
              </View>
              {/* The longest run ever (web StreakCard parity): quiet pride, only
                  once there is something to be proud of. */}
              {streak?.longestStreak > 0 && (
                <Text style={{ fontSize: text.sm, color: t.inkSlate }}>
                  {tr('Best streak: {longestStreak}', { longestStreak: streak.longestStreak })} {streak.longestStreak === 1 ? tr('day') : tr('days')}
                </Text>
              )}
            </View>
            <WeekStrip week={week} />
          </View>
        </>
      )}
    </View>
  );
}
