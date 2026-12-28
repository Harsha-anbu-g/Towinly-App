// News about your family (FAM-402) — the in-app alert feed, newest first
// from the backend, full history, no read state (web parity). Copy is 1:1
// with web FamilyHome.jsx; the pill colors deviate deliberately (spec
// 2026-07-19): blue is actions-only on mobile and saffron is retired, so
// SOS→red (semantic), FIRST_MEET→trust green (a trust milestone),
// INACTIVITY→neutral slate, unknown→grey.
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { listFamilyAlerts } from '../../api/family';
import { friendlyDate } from '../../lib/copy';
import { useTheme } from '../../theme/ThemeContext';
import PersonLink from '../ui/PersonLink';
import Button from '../ui/Button';
import LoadError from '../ui/LoadError';
import SkeletonCard from '../ui/Skeleton';
import { tr } from '../../i18n';

// The feed sits inside the Home tab's plain ScrollView, so every row it
// renders is mounted and laid out at once. The backend returns the whole
// history and never trims it — a year of quiet spells is hundreds of rows on
// the handed-down phones family members use. Show the newest, offer the rest.
const NEWEST_SHOWN = 20;

// The pill names the kind of news; the server's sentence under the parent's
// name carries the details. No third line restating that sentence: it read as
// the same paragraph twice (UI/UX audit 2026-11-17).
const alertKindsFor = (t) => ({
  SOS: {
    label: tr('Urgent help'),
    color: t.redDeep,
    line: t.redLine,
    wash: t.redTint,
  },
  INACTIVITY: {
    label: tr('Quiet lately'),
    color: t.inkSlate,
    line: t.greyLine,
    wash: t.chipNeutral,
  },
  FIRST_MEET: {
    label: tr('First meeting'),
    color: t.trustGold,
    line: t.greenLine,
    wash: t.greenTint,
  },
  REUNION: {
    label: tr('Reunion planned'),
    color: t.trustGold,
    line: t.greenLine,
    wash: t.greenTint,
  },
});

// Alert kinds whose sentence the server always starts with the parent's name
// (backend PassOnAlertService).
const NAME_FIRST_KINDS = new Set(['KEYHOLDER_ASKED', 'SEALED_BOX_SET', 'SEALED_BOX_OPENED']);

function AlertRow({ alert, kind, first, t, spacing, radius, type }) {
  // Name the parent (FAM-407 2026-07-19): SOS, quiet and first-meeting bodies
  // carry no subject ("Pressed the SOS button…") and a family member can link
  // several parents. Only the Sealed box kinds open with the name, so only
  // they skip the line (UI/UX audit 2026-11-17); every other kind, including
  // any new one, always says whose news it is.
  const opensWithName =
    NAME_FIRST_KINDS.has(alert.type) && Boolean(alert.body?.startsWith(`${alert.elderName} `));
  const named = Boolean(alert.elderName) && !opensWithName;
  return (
    <View
      style={{
        paddingVertical: spacing[4],
        borderTopWidth: first ? 0 : 1,
        borderTopColor: t.hairline,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3], flexWrap: 'wrap' }}>
        <View
          style={{
            backgroundColor: kind.wash,
            borderWidth: 1,
            borderColor: kind.line,
            borderRadius: radius.pill,
            paddingVertical: 4,
            paddingHorizontal: 12,
          }}
        >
          <Text style={{ fontSize: type.meta, fontWeight: '600', color: kind.color }}>
            {kind.label}
          </Text>
        </View>
        {alert.createdAt ? (
          <Text style={{ fontSize: type.meta, color: t.inkSlate, fontVariant: ['tabular-nums'] }}>
            {friendlyDate(alert.createdAt)}
          </Text>
        ) : null}
      </View>
      {named ? (
        <PersonLink userId={alert.elderId} name={alert.elderName} style={{ alignSelf: 'flex-start', marginTop: spacing[2] }}>
          <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink, lineHeight: 22 }}>{alert.elderName}</Text>
        </PersonLink>
      ) : null}
      <Text
        style={{
          fontSize: type.body,
          fontWeight: named ? '400' : '600',
          color: t.ink,
          lineHeight: 22,
          marginTop: named ? 2 : spacing[2],
        }}
      >
        {alert.body}
      </Text>
    </View>
  );
}

export default function FamilyAlertsFeed() {
  const { t, spacing, radius, type, fontFamily } = useTheme();

  const { data: alerts, isLoading, isLoadingError: isError, refetch } = useQuery({
    queryKey: ['family-alerts'],
    queryFn: listFamilyAlerts,
    // Alerts are in-app ONLY ("nothing is sent by text or email"), so this
    // feed is the sole SOS channel — it must not wait for a pull-to-refresh
    // while the app sits open. 30s is the unread-count convention
    // (app/(tabs)/_layout.jsx). FAM-407 2026-07-19.
    refetchInterval: 30_000,
  });

  const [showingAll, setShowingAll] = useState(false);

  const kinds = alertKindsFor(t);
  const fallbackKind = { label: tr('Update'), color: t.greyText, line: t.greyLine, wash: t.chipNeutral };

  const all = alerts ?? [];
  const shown = showingAll ? all : all.slice(0, NEWEST_SHOWN);
  const older = all.length - shown.length;

  return (
    <View style={{ marginTop: spacing[6] }}>
      <Text
        accessibilityRole="header"
        style={{ fontFamily: fontFamily.display, fontSize: 20, color: t.ink }}
      >
        {tr('News about your family')}
      </Text>
      <Text style={{ fontSize: type.body, color: t.inkSlate, lineHeight: 22, marginTop: 4 }}>
        {tr('Alerts appear here when something needs your attention. Nothing is sent by text or email.')}
      </Text>

      {isLoading ? (
        <View style={{ marginTop: spacing[4] }}>
          <SkeletonCard lines={2} />
        </View>
      ) : isError ? (
        <LoadError what={tr('your family news')} onRetry={refetch} style={{ marginTop: spacing[4] }} />
      ) : all.length === 0 ? (
        <View
          style={{
            backgroundColor: t.canvas,
            borderWidth: 1,
            borderColor: t.border,
            borderRadius: radius.card,
            padding: spacing[6],
            alignItems: 'center',
            marginTop: spacing[4],
          }}
        >
          <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink }}>
            {tr('No alerts right now')}
          </Text>
          <Text
            style={{
              fontSize: type.body,
              color: t.inkSlate,
              lineHeight: 22,
              marginTop: spacing[2],
              textAlign: 'center',
            }}
          >
            {tr("That's good news. You'll see it here if your parent asks for help, goes quiet for a while, or shares a first meeting with a friend.")}
          </Text>
        </View>
      ) : (
        <View style={{ marginTop: spacing[2] }}>
          {shown.map((alert, i) => (
            <AlertRow
              key={alert.id}
              alert={alert}
              kind={kinds[alert.type] ?? fallbackKind}
              first={i === 0}
              t={t}
              spacing={spacing}
              radius={radius}
              type={type}
            />
          ))}
          {older > 0 ? (
            <Button
              title={(older === 1 ? tr('Show 1 older alert') : tr('Show {older} older alerts', { older }))}
              variant="secondary"
              onPress={() => setShowingAll(true)}
              style={{ alignSelf: 'flex-start', marginTop: spacing[4] }}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}
