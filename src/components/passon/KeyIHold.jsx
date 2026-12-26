import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { giveKeyBack, listKeysIHold } from '../../api/passon';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { KEY_I_HOLD } from '../../lib/passOnLocks';
import { useTheme } from '../../theme/ThemeContext';
import Button from '../ui/Button';

const KEYS_I_HOLD = ['passon-held-by-me'];

export default function KeyIHold({ ownerId, name }) {
  const { t, type, spacing } = useTheme();
  const confirm = useConfirm();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: keys } = useQuery({
    queryKey: KEYS_I_HOLD,
    queryFn: async () => {
      const rows = await listKeysIHold();
      return Array.isArray(rows) ? rows : [];
    },
  });
  const giveBack = useMutation({
    mutationFn: giveKeyBack,
    onSuccess: () => {
      showToast(KEY_I_HOLD.done(name), 'success');
      return queryClient.invalidateQueries({ queryKey: KEYS_I_HOLD });
    },
    onError: (err) => showToast(err?.response?.data?.message || KEY_I_HOLD.failed, 'error'),
  });

  const held = keys?.find((k) => k.ownerId === ownerId);
  if (!held) return null;

  const ask = async () => {
    const ok = await confirm({
      title: KEY_I_HOLD.title,
      message: KEY_I_HOLD.message(name),
      cancelLabel: KEY_I_HOLD.cancel,
      confirmLabel: KEY_I_HOLD.confirm,
      destructive: true,
    });
    if (ok) giveBack.mutate(held.id);
  };

  return (
    <View style={{ marginTop: spacing[5] }}>
      <Text style={{ fontSize: type.body, color: t.inkSlate, lineHeight: 22 }}>{KEY_I_HOLD.line(name)}</Text>
      <Button
        title={KEY_I_HOLD.button}
        variant="text"
        onPress={ask}
        loading={giveBack.isPending}
        style={{ alignSelf: 'flex-start' }}
      />
    </View>
  );
}
