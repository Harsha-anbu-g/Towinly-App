import { useQuery } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { getUserProfile } from '../../src/api/profile';
import { listUserReviews } from '../../src/api/reviews';
import Card from '../../src/components/ui/Card';
import LoadError from '../../src/components/ui/LoadError';
import PersonLink from '../../src/components/ui/PersonLink';
import Screen from '../../src/components/ui/Screen';
import SkeletonCard from '../../src/components/ui/Skeleton';
import { useAuth } from '../../src/context/AuthContext';
import { useForgetWhenRefused } from '../../src/lib/useForgetWhenRefused';
import { useTheme } from '../../src/theme/ThemeContext';
import { tr } from '../../src/i18n';

function Part({ label, hint, value, first }) {
  const { t, type } = useTheme();
  return (
    <View accessible style={{ paddingVertical: 16, borderTopWidth: first ? 0 : 1, borderTopColor: t.hairline }}>
      <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink }}>{label}</Text>
      <Text style={{ fontSize: type.meta, color: t.inkSlate, lineHeight: 19, marginTop: 2 }}>{hint}</Text>
      {value ? (
        <Text style={{ fontSize: type.meta, fontWeight: '600', color: t.trustGold, marginTop: 6 }}>{value}</Text>
      ) : null}
    </View>
  );
}

function reviewsLine(reviews) {
  const rated = reviews.filter((r) => r.rating != null);
  if (rated.length === 0) return tr('No reviews yet.');
  const rating = Math.round((rated.reduce((sum, r) => sum + r.rating, 0) / rated.length) * 10) / 10;
  return rated.length === 1
    ? tr('{rating} stars (1 review)', { rating })
    : tr('{rating} stars ({count} reviews)', { rating, count: rated.length });
}

export default function PersonTrustScreen() {
  const { t, spacing, type, fontFamily } = useTheme();
  const { user } = useAuth();
  const { userId } = useLocalSearchParams();
  const isMe = String(user?.userId) === String(userId);
  const wanted = !!userId && !isMe;

  const { data: profile, isLoading, isLoadingError, error, refetch } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getUserProfile(userId),
    enabled: wanted,
  });
  useForgetWhenRefused(['profile', userId], error);
  const { data: reviews } = useQuery({
    queryKey: ['reviews', userId],
    queryFn: () => listUserReviews(userId),
    enabled: wanted,
  });

  if (isMe) return <Redirect href="/trust" />;

  return (
    <Screen back title={tr('Trust Score')} onRefresh={refetch}>
      {isLoading ? (
        <SkeletonCard lines={4} />
      ) : isLoadingError || !profile ? (
        <LoadError what={tr('this trust score')} onRetry={refetch} />
      ) : (
        <Card>
          {profile.name ? (
            <PersonLink userId={userId} name={profile.name} style={{ alignSelf: 'flex-start' }}>
              <Text style={{ fontFamily: fontFamily.display, fontSize: type.cardTitle, color: t.ink }}>{profile.name}</Text>
            </PersonLink>
          ) : null}
          <Text style={{ fontFamily: fontFamily.display, fontSize: 40, lineHeight: 48, color: t.trustGold, marginTop: spacing[1] }}>
            {profile.trustScore ?? 0}
            <Text style={{ fontSize: type.body }}>{' '}{profile.trustScore === 1 ? tr('point') : tr('points')}</Text>
          </Text>
          <Text style={{ fontSize: type.meta, color: t.inkSlate, marginBottom: spacing[2] }}>
            {profile.trustTier ? tr(profile.trustTier) : ''}
          </Text>
          <Part first label={tr('Trust steps')} hint={tr('1 point for each step, up to 7 with each friend.')} />
          <Part
            label={tr('Reviews')}
            hint={tr('1 point for each star, up to 5 from each friend.')}
            value={reviews ? reviewsLine(reviews) : null}
          />
          <Part
            label={tr('Profile')}
            hint={tr('Up to 3 points at the start, and up to 3 more with each friend.')}
            value={[profile.idVerified && tr('ID verified'), profile.phoneVerified && tr('Phone verified')].filter(Boolean).join(' · ')}
          />
          <Text style={{ fontSize: type.meta, color: t.inkSlate, borderTopWidth: 1, borderTopColor: t.hairline, paddingTop: 16 }}>
            {tr('Only they can see the points for each part.')}
          </Text>
        </Card>
      )}
    </Screen>
  );
}
