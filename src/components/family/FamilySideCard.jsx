// For anybody who is not on a family account and was asked to be somebody's family:
// the question, then the way to that parent's page. Shows nothing otherwise.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { friendlyWriteError } from '../../api/client';
import { getFamilyLinks, respondToFamilyRequest } from '../../api/family';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../theme/ThemeContext';
import ActionChip from '../ui/ActionChip';
import { LinkRow, SectionHeading } from './FamilyRows';
import { tr } from '../../i18n';

const familySide = (list) => (Array.isArray(list) ? list : []).filter((l) => !l.iAmElder);

export default function FamilySideCard() {
  const { spacing } = useTheme();
  const { showToast } = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: family } = useQuery({ queryKey: ['family-links'], queryFn: getFamilyLinks });
  const asks = familySide(family?.incomingRequests);
  const parents = familySide(family?.activeLinks);

  const respond = useMutation({
    mutationFn: ({ id, accept }) => respondToFamilyRequest({ requestId: id, accept }),
    onSuccess: (_r, { accept }) => {
      showToast(accept ? tr("You're now linked as their family.") : tr('Request declined.'), 'success');
      queryClient.invalidateQueries({ queryKey: ['family-links'] });
      queryClient.invalidateQueries({ queryKey: ['family-alerts'] });
    },
    onError: (err) =>
      showToast(friendlyWriteError(err, err?.response?.data?.message || tr('Something went wrong. Please try again.')), 'error'),
  });

  if (asks.length === 0 && parents.length === 0) return null;
  return (
    <View>
      {asks.length > 0 ? <SectionHeading>{tr('They added you as family')}</SectionHeading> : null}
      {asks.map((r, i) => (
        <LinkRow
          key={r.id}
          userId={r.otherUserId}
          name={r.otherUserName}
          line={tr("wants you as their family here. It's your choice.")}
          first={i === 0}
        >
          <View style={{ flexDirection: 'row', gap: spacing[3], marginTop: spacing[3] }}>
            <ActionChip
              label={tr('Accept')}
              accessibilityLabel={tr('Accept {name}', { name: r.otherUserName })}
              tonal
              disabled={respond.isPending}
              onPress={() => respond.mutate({ id: r.id, accept: true })}
              style={{ flex: 1 }}
            />
            <ActionChip
              label={tr('Not now')}
              accessibilityLabel={tr('Not now, {name}', { name: r.otherUserName })}
              disabled={respond.isPending}
              onPress={() => respond.mutate({ id: r.id, accept: false })}
              style={{ flex: 1 }}
            />
          </View>
        </LinkRow>
      ))}
      {parents.length > 0 ? <SectionHeading>{tr('My Parents')}</SectionHeading> : null}
      {parents.map((l, i) => (
        <LinkRow
          key={l.id}
          userId={l.otherUserId}
          name={l.otherUserName}
          first={i === 0}
          onPress={() => router.push(`/family/parent/${l.elderId}`)}
        />
      ))}
    </View>
  );
}
