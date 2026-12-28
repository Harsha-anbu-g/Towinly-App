// Add Friends (3g elder / 4d helper — one role-aware screen): three segments,
// Find New {Helpers|Elders} / New Invites (n) / Requested (n), a location row
// ("Showing X near you" + km control), and person cards with gold trust or
// "New here", distance, and a tonal Connect (neutral Requested once sent).
// Elder-first wording: always "friends", never "connections" (HCI rule 2).
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { MapPin } from '../../src/components/icons';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import RefreshControl from '../../src/components/ui/RefreshControl';
import { friendlyWriteError } from '../../src/api/client';
import {
  discoverElders,
  discoverHelpers,
  listMyConnections,
  respondToConnectionRequest,
  sendConnectionRequest,
} from '../../src/api/connections';
import Avatar from '../../src/components/ui/Avatar';
import Button from '../../src/components/ui/Button';
import Screen from '../../src/components/ui/Screen';
import SegmentedControl from '../../src/components/ui/SegmentedControl';
import SwipeSegments from '../../src/components/ui/SwipeSegments';
import LoadError from '../../src/components/ui/LoadError';
import LocationPrimer from '../../src/components/location/LocationPrimer';
import SkeletonCard from '../../src/components/ui/Skeleton';
import { useAuth } from '../../src/context/AuthContext';
import { useConfirm } from '../../src/context/ConfirmContext';
import { useToast } from '../../src/context/ToastContext';
import { filterBlocked, getBlocked } from '../../src/lib/blockList';
import { mutualFriendsText } from '../../src/lib/mutualFriends';
import { STATUS } from '../../src/lib/deviceLocation';
import useDevicePosition from '../../src/lib/useDevicePosition';
import { useTheme } from '../../src/theme/ThemeContext';
import { tr } from '../../src/i18n';

// The km control cycles through the web's radius steps; people are filtered
// client-side by their distanceKm (the discover API returns everyone nearby).
const RADIUS_STEPS = [5, 10, 25, 50, 100];

function TonalChip({ label, accessibilityLabel = label, onPress, neutral = false }) {
  const { t, radius, type } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={!onPress}
      // Normal-density chip (owner call 2026-08-17), matching the kit's
      // ActionChip: 36pt visual pill inside the row the avatar sizes anyway.
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => ({
        // min, not fixed, so it grows with the OS large-text setting
        minHeight: 36,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: radius.pill,
        // iOS tonal pill — neutral gray fill, colored text (owner call 2026-08-17)
        backgroundColor: t.surfaceFill,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ fontSize: type.meta, fontWeight: '600', color: neutral ? t.inkSlate : t.blueDeep }}>
        {label}
      </Text>
    </Pressable>
  );
}

// Memoized so a list-level render doesn't re-render every card (UX-705).
// A row on the page with a hairline under it, not an outlined box (redesign
// 2026-11-15, the 2026-07-12 "rows, not boxes" direction applied here).
// `divider={false}` when the row sits inside a card that draws its own edge.
const PersonRow = memo(function PersonRow({ person, trailing, onPress, divider = true }) {
  const { t, type } = useTheme();
  const router = useRouter();
  // "You both know Sarah (your daughter)": only people the viewer already knows.
  const mutual = mutualFriendsText(person.mutualFriends, person.mutualCount);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr("{name}'s profile", { name: person.name })}
      accessibilityActions={person.trustScore > 0 ? [{ name: 'score', label: tr('Trust score {score}. See how it was earned', { score: person.trustScore }) }] : undefined}
      onAccessibilityAction={() => router.push(`/trust/${person.userId}`)}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: 12,
        borderBottomWidth: divider ? 1 : 0,
        borderBottomColor: t.border, // the warm hairline, visible on white: each record needs a clear edge
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Avatar name={person.name} uri={person.photoUrl} size={44} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink }}>
          {person.name}
          {person.age ? `, ${person.age}` : ''}
        </Text>
        <Text numberOfLines={1} style={{ fontSize: type.meta, marginTop: 2 }}>
          {Number.isFinite(person.trustScore) && person.trustScore > 0 ? (
            <Text
              onPress={() => router.push(`/trust/${person.userId}`)}
              style={{ color: t.trustGold, fontWeight: '600', fontVariant: ['tabular-nums'] }}
            >
              {person.trustScore === 1 ? tr('1 point') : tr('{trustScore} points', { trustScore: person.trustScore })}
            </Text>
          ) : person.trustScore === undefined ? null : (
            <Text style={{ color: t.inkSlate }}>{tr('New here')}</Text>
          )}
          {/* "0 km" is a claim, and it was the wrong one: before real
              locations existed everybody shared one town-centre point, so
              every card said 0. A rounded position puts people in ~2 km
              cells, so a genuine 0 now means "in your area" and deserves
              words rather than a number that reads as broken. */}
          <Text style={{ color: t.inkSlate }}>
            {Number.isFinite(person.distanceKm) && person.distanceKm >= 1
              ? tr(' · {toFixed} km away', { toFixed: person.distanceKm.toFixed(0) })
              : person.distanceKm > 0 || (person.distanceKm === 0 && !person.city)
                ? tr(' · in your area')
                : person.city
                  ? ` · ${person.city}`
                  : ''}
          </Text>
        </Text>
        {mutual ? (
          <Text style={{ fontSize: type.meta, color: t.inkSlate, marginTop: 4, lineHeight: 18 }}>{mutual}</Text>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
});

// One person in the Find list. The trailing chip is built INSIDE this memo
// boundary: handing PersonRow a freshly created element and a fresh arrow on
// every list render made its memo() comparison fail every time, so a radius tap
// or a refresh tick re-rendered every mounted card (UX-705, deep audit).
const FindRow = memo(function FindRow({
  person,
  status,
  sending,
  accepting,
  busy,
  onOpen,
  onConnect,
  onAcceptInvite,
}) {
  const { t, type } = useTheme();
  return (
    <PersonRow
      person={person}
      onPress={() => onOpen(person.userId)}
      trailing={
        status === 'friends' ? (
          <Text style={{ fontSize: type.meta, color: t.greenDeep, fontWeight: '600' }}>{tr('Friends')}</Text>
        ) : status === 'requested' ? (
          <TonalChip label={tr('Requested')} neutral />
        ) : status === 'invited-me' ? (
          // They asked first. This row used to show Connect, which is the one
          // action that cannot succeed here: the pair already has a pending
          // request, so the backend refuses a second one. Saying yes is what
          // is actually left to do (HCI heuristic 3, and heuristic 5: never
          // offer a control whose only outcome is an error).
          <TonalChip
            label={accepting ? tr('Accepting…') : tr('Accept')}
            accessibilityLabel={tr('Accept {name}', { name: person.name })}
            onPress={busy ? undefined : () => onAcceptInvite(person)}
          />
        ) : status === 'unknown' ? null : (
          <TonalChip
            label={sending ? tr('Sending…') : tr('Connect')}
            accessibilityLabel={`${tr('Connect')}, ${person.name}`}
            // A sent request can't be withdrawn (backend has no cancel), so a
            // mis-tap must not send one — onConnect confirms first (HCI rule 5,
            // error prevention). While any request is in flight there is no
            // handler at all, which is what disables the chip.
            onPress={busy ? undefined : () => onConnect(person)}
          />
        )
      }
    />
  );
});

// One pending invite, with its accept/decline pair. Pending flags arrive as
// primitives so memo() comparison stays shallow and honest (UX-705).
const InviteCard = memo(function InviteCard({
  conn,
  onAccept,
  onDecline,
  acceptPending,
  declinePending,
  disabled,
}) {
  const { t, type } = useTheme();
  const router = useRouter();
  return (
    <View style={{ backgroundColor: t.canvas, borderWidth: 1, borderColor: t.border, borderRadius: 16, padding: 16 }}>
      <PersonRow
        person={{
          userId: conn.otherUserId,
          name: conn.otherUserName,
          age: conn.otherUserAge,
          photoUrl: conn.otherUserPhotoUrl,
          trustScore: conn.otherUserTrustScore,
        }}
        onPress={() => router.push(`/user/${conn.otherUserId}`)}
      />
      {conn.requestMessage ? (
        <Text style={{ fontSize: type.meta, color: t.inkSlate, marginTop: 8 }}>
          “{conn.requestMessage}”
        </Text>
      ) : null}
      {/* Tonal, not filled — several invites would mean several
          "primaries" on one screen (HCI rule 8) */}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
        <Button
          title={tr('Accept')}
          accessibilityLabel={tr('Accept {name}', { name: conn.otherUserName })}
          variant="secondary"
          loading={acceptPending}
          disabled={disabled}
          onPress={() => onAccept(conn)}
          style={{ flex: 1 }}
        />
        <Button
          title={tr('Decline')}
          accessibilityLabel={tr('Decline {name}', { name: conn.otherUserName })}
          variant="text"
          loading={declinePending}
          disabled={disabled}
          onPress={() => onDecline(conn)}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
});

const RequestedCard = memo(function RequestedCard({ conn }) {
  const { t, type } = useTheme();
  const router = useRouter();
  return (
    <View style={{ backgroundColor: t.canvas, borderWidth: 1, borderColor: t.border, borderRadius: 16, padding: 16 }}>
      <PersonRow
        person={{
          userId: conn.otherUserId,
          name: conn.otherUserName,
          age: conn.otherUserAge,
          photoUrl: conn.otherUserPhotoUrl,
          trustScore: conn.otherUserTrustScore,
        }}
        onPress={() => router.push(`/user/${conn.otherUserId}`)}
        trailing={<TonalChip label={tr('Requested')} neutral />}
      />
      {/* Requests can't be withdrawn yet (backend has no
          cancel) — at least say plainly what waiting means. */}
      <Text style={{ fontSize: type.meta, color: t.inkSlate, marginTop: 8 }}>
        {tr("Waiting for {otherUserName} to accept. They'll see your request in their invites.", { otherUserName: conn.otherUserName })}
      </Text>
    </View>
  );
});

const keyId = (item) => item.id;

export default function FriendsScreen() {
  const { t, radius, spacing, type, fontFamily } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [seg, setSeg] = useState('find');
  const [radiusIdx, setRadiusIdx] = useState(2); // 25 km default, like the web
  const [refreshing, setRefreshing] = useState(false);

  const radiusKm = RADIUS_STEPS[radiusIdx];

  // Where this phone is. The asking lives in one shared hook now
  // (src/lib/useDevicePosition), so Post Help, Offer Help and Profile Edit ask
  // the same way and only a tap on the card below can reach the system prompt.
  // status is null until the first read lands, so the card can say the right
  // thing before anyone taps (HCI 1).
  const {
    status: locStatus,
    busy: locBusy,
    savedAt: locSavedAt,
    dismissed: primerHidden,
    dismiss: hidePrimer,
    enable: enableDevicePosition,
    recheck: recheckLocation,
  } = useDevicePosition();

  const enableLocation = useCallback(async () => {
    const { status } = await enableDevicePosition();
    // A fresh position changes every distance on screen, so re-ask the server
    // rather than re-sorting a list computed against the old one.
    if (status === STATUS.allowed) {
      await queryClient.invalidateQueries({ queryKey: ['discover'] });
    }
  }, [enableDevicePosition, queryClient]);

  // The tap above is not the only way the position moves. useDevicePosition
  // also refreshes a record older than a day quietly on mount, and that lands
  // AFTER this screen has painted. The discover key is ['discover', path,
  // radiusKm] and carries no position, so nothing about it changes and the
  // distances on screen stay the ones the server computed from the OLD
  // position, with nothing telling the person to pull down. Offer Help never
  // had this: its key is ['needs-nearby', lat, lng, radiusKm], so a new
  // position changes the key and refetches by itself.
  //
  // Only a CHANGE re-asks. The first value is the record arriving from storage,
  // which the opening fetch already used, and invalidating on that would make
  // every ordinary mount fetch the same list twice.
  const lastSavedAt = useRef(null);
  useEffect(() => {
    if (locSavedAt === null) return;
    const previous = lastSavedAt.current;
    lastSavedAt.current = locSavedAt;
    if (previous === null || previous === locSavedAt) return;
    queryClient.invalidateQueries({ queryKey: ['discover'] });
  }, [locSavedAt, queryClient]);

  const isHelper = user?.role === 'HELPER';
  const path = isHelper ? '/discover/elders' : '/discover/helpers';
  const who = isHelper ? tr('elders') : tr('helpers');
  // The second list: people with the same role, friends who just chat (PEER).
  const peerPath = isHelper ? '/discover/helpers' : '/discover/elders';

  // The chosen distance goes ON THE WIRE. Without it the backend falls back to
  // DiscoveryFilter's own default of 10 km, so the 25/50/100 km chips could
  // never widen anything — they only ever re-filtered a list the server had
  // already capped at 10 (found 2026-08-19, the second half of "the location
  // is not working"). radiusKm is in the query key, so changing the chip
  // refetches rather than re-slicing a stale list.
  const { data: discovered, isLoading, isLoadingError: discoverFailed, refetch: refetchDiscover } = useQuery({
    queryKey: ['discover', path, radiusKm],
    queryFn: () => (isHelper ? discoverElders(radiusKm) : discoverHelpers(radiusKm)),
    // radiusKm is part of the key, so every chip tap starts a NEW query with no
    // data of its own. Without this the list falls back to isLoading for the
    // length of the round trip, `data` below becomes [], and every mounted
    // FindRow unmounts and mounts again, which is the memo defeat DEEP-23
    // measured (HARD-115). Holding the previous radius's people on screen while
    // the next answer arrives keeps the rows alive and keeps the list from
    // blinking under the person's thumb.
    placeholderData: keepPreviousData,
  });
  // Same radius and the same ['discover', …] key prefix, so a radius tap, a
  // new location and pull-to-refresh all refresh both lists together.
  const {
    data: peersFound,
    isLoading: peersLoading,
    isLoadingError: peersFailed,
    error: peersError,
    refetch: refetchPeers,
  } = useQuery({
    queryKey: ['discover', peerPath, radiusKm],
    queryFn: () => (isHelper ? discoverHelpers(radiusKm) : discoverElders(radiusKm)),
    placeholderData: keepPreviousData,
  });
  const { data: connections, isLoading: connsLoading, isLoadingError: connsFailed, refetch: refetchConns } = useQuery({
    queryKey: ['connections'],
    queryFn: listMyConnections,
  });

  const { data: blocked } = useQuery({
    queryKey: ['block-list', user?.userId],
    queryFn: () => getBlocked(user?.userId),
  });

  // Blocked people never appear — not in Find, and their invites vanish (UGC 1.2)
  // Memoized because statusOf feeds the Find list's renderItem: rebuilding this
  // array every render would change that callback's identity on every keystroke
  // of screen state and undo the row memo above.
  const conns = useMemo(
    () => filterBlocked(connections ?? [], blocked, (c) => c.otherUserId),
    [connections, blocked]
  );
  const invites = conns.filter((c) => c.status === 'PENDING' && !c.initiatedByMe);
  const requested = conns.filter((c) => c.status === 'PENDING' && c.initiatedByMe);
  const statusOf = useCallback(
    (userId) => {
      if (!connections) return 'unknown';
      const c = conns.find((x) => x.otherUserId === userId);
      if (!c) return null;
      if (c.status === 'ACTIVE' || c.status === 'PAUSED') return 'friends';
      if (c.status === 'PENDING') return c.initiatedByMe ? 'requested' : 'invited-me';
      return null;
    },
    [conns, connections]
  );

  // New people first: this page is for finding someone new, so people who are
  // already friends drop to the end of the list (still shown, still marked
  // "Friends", so nobody seems to vanish). The sort is stable: distance order
  // holds inside each half.
  const newPeopleFirst = (list) =>
    [...list].sort(
      (a, b) => Number(statusOf(a.userId) === 'friends') - Number(statusOf(b.userId) === 'friends')
    );
  const people = newPeopleFirst(
    filterBlocked(discovered ?? [], blocked, (p) => p.userId).filter(
      (p) => !Number.isFinite(p.distanceKm) || p.distanceKm <= radiusKm
    )
  );
  const peers = newPeopleFirst(
    filterBlocked(peersFound ?? [], blocked, (p) => p.userId).filter(
      (p) => p.userId !== user?.userId && (!Number.isFinite(p.distanceKm) || p.distanceKm <= radiusKm)
    )
  );

  const request = useMutation({
    mutationFn: (targetUserId) => sendConnectionRequest(targetUserId),
    onSuccess: () => {
      showToast(tr('Friend request sent.'), 'success');
      queryClient.invalidateQueries({ queryKey: ['connections'] });
    },
    onError: (err) =>
      showToast(
        friendlyWriteError(err, err?.response?.data?.message || tr('Could not send the request. Please try again.')),
        'error'
      ),
  });

  const respond = useMutation({
    mutationFn: ({ id, accept }) => respondToConnectionRequest({ connectionId: id, accept }),
    onSuccess: (_res, { accept }) => {
      showToast(accept ? tr('You are now friends.') : tr('Request declined.'), accept ? 'success' : 'info');
      queryClient.invalidateQueries({ queryKey: ['connections'] });
    },
    onError: (err) =>
      showToast(friendlyWriteError(err, tr('Could not respond right now. Please try again.')), 'error'),
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['discover', path] }); // prefix match: every radius
    await queryClient.invalidateQueries({ queryKey: ['discover', peerPath] });
    await queryClient.invalidateQueries({ queryKey: ['connections'] });
    setRefreshing(false);
  };

  const { mutate: requestMutate } = request;
  const openProfile = useCallback((userId) => router.push(`/user/${userId}`), [router]);
  const connectTo = useCallback(
    async (p) => {
      const ok = await confirm({
        title: tr('Send a friend request?'),
        message: tr('{name} will be asked to connect with you.', { name: p.name }),
        cancelLabel: tr('Not now'),
        confirmLabel: tr('Send request'),
      });
      if (ok) requestMutate(p.userId);
    },
    [confirm, requestMutate]
  );

  const { mutate: respondMutate } = respond;
  const acceptInvite = useCallback(
    (conn) => respondMutate({ id: conn.id, accept: true }),
    [respondMutate]
  );
  const declineInvite = useCallback(
    async (conn) => {
      // Declining is permanent on the backend — the label must not promise
      // "later", and it confirms first.
      const ok = await confirm({
        title: tr('Decline this invite?'),
        message: tr('They can invite you again later.'),
        cancelLabel: tr('Keep invite'),
        confirmLabel: tr('Decline'),
        destructive: true,
      });
      if (ok) respondMutate({ id: conn.id, accept: false });
    },
    [confirm, respondMutate]
  );

  // Reuses the existing respond mutation, so the invite answered from the Find
  // list gets the same toast, the same error handling and the same cache
  // invalidation as the one answered from the Invites tab.
  const acceptInviteFrom = useCallback(
    (p) => {
      const c = conns.find(
        (x) => x.otherUserId === p.userId && x.status === 'PENDING' && !x.initiatedByMe
      );
      if (c) respondMutate({ id: c.id, accept: true, userId: p.userId });
    },
    [conns, respondMutate]
  );

  const renderFindRow = useCallback(
    ({ item: p }) => (
      <FindRow
        person={p}
        status={statusOf(p.userId)}
        sending={request.isPending && request.variables === p.userId}
        accepting={respond.isPending && respond.variables?.accept === true && respond.variables.userId === p.userId}
        busy={request.isPending || respond.isPending}
        onOpen={openProfile}
        onConnect={connectTo}
        onAcceptInvite={acceptInviteFrom}
      />
    ),
    [
      statusOf,
      request.isPending,
      request.variables,
      respond.isPending,
      respond.variables,
      openProfile,
      connectTo,
      acceptInviteFrom,
    ]
  );

  const renderPendingRow = useCallback(
    ({ item }) =>
      seg === 'invites' ? (
        <InviteCard
          conn={item}
          onAccept={acceptInvite}
          onDecline={declineInvite}
          acceptPending={
            respond.isPending && respond.variables?.id === item.id && !!respond.variables?.accept
          }
          declinePending={
            respond.isPending && respond.variables?.id === item.id && !respond.variables?.accept
          }
          disabled={respond.isPending}
        />
      ) : (
        <RequestedCard conn={item} />
      ),
    [seg, acceptInvite, declineInvite, respond.isPending, respond.variables]
  );

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
  );

  // failed/retry: a dropped network must read as "couldn't load", never as
  // an encouraging-but-false "nobody new right now" (silent-failure audit).
  const emptyCard = (message, { failed, what, retry } = {}) => (
    <View style={{ backgroundColor: t.canvas, borderWidth: 1, borderColor: t.border, borderRadius: 16, padding: 16 }}>
      {(isLoading && seg === 'find') || (connsLoading && seg !== 'find') ? (
        // A pending load must never render "No new invites" (rulebook).
        <SkeletonCard />
      ) : failed ? (
        <LoadError bare what={what} onRetry={retry} />
      ) : (
        <Text style={{ fontSize: type.body, color: t.inkSlate, lineHeight: 22 }}>{message}</Text>
      )}
    </View>
  );

  return (
    <Screen back scroll={false} contentStyle={{ padding: 0 }}>
      <View style={{ flex: 1, paddingHorizontal: spacing[4] }}>
        <Text
          accessibilityRole="header"
          style={{ fontFamily: fontFamily.display, fontSize: type.title, color: t.ink, letterSpacing: -0.5, marginTop: 16 }}
        >
          {tr('Add Friends')}
        </Text>

        <SegmentedControl
          segments={[
            { key: 'find', label: tr('Find Friends') },
            { key: 'invites', label: tr('New Invites'), count: connsFailed && !connections ? undefined : invites.length },
            { key: 'requested', label: tr('Requested'), count: connsFailed && !connections ? undefined : requested.length },
          ]}
          value={seg}
          onChange={setSeg}
          style={{ marginTop: 16, marginBottom: 12 }}
        />

        {/* Swiping the list left/right steps the segments, iOS-style. */}
        <SwipeSegments
          keys={['find', 'invites', 'requested']}
          value={seg}
          onChange={setSeg}
          style={{ flex: 1 }}
        >
        {seg === 'find' ? (
          <FlatList
            data={isLoading ? [] : people}
            keyExtractor={(p) => p.userId}
            initialNumToRender={8}
            refreshControl={refreshControl}
            contentContainerStyle={{ paddingBottom: 64 }}
            ListHeaderComponent={
              <View style={{ paddingBottom: 12 }}>
                {/* Asks before the phone does: iOS spends its one prompt on
                    whoever taps here, so nobody meets a system dialog without
                    knowing why (HCI 5). Hidden once location is working. */}
                {locStatus && !primerHidden ? (
                  <LocationPrimer
                    status={locStatus}
                    busy={locBusy}
                    onEnable={enableLocation}
                    onRecheck={recheckLocation}
                    onDismiss={locStatus === STATUS.unknown ? hidePrimer : undefined}
                  />
                ) : null}
                {connsFailed && !connections ? (
                  <LoadError what={tr('your friendships')} onRetry={refetchConns} style={{ marginBottom: 12 }} />
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <MapPin size={14} color={t.inkSlate} strokeWidth={1.8} />
                  <Text style={{ fontSize: type.meta, color: t.inkSlate }}>
                    {tr('Showing {who} within', { who })}
                  </Text>
                </View>
                {/* Direct choice, not a cycler — going from 25 back to 10 took
                    four taps and a memorized sequence (rulebook: recognition
                    over recall). */}
                {/* One fixed row of equal-width pills (owner report 2026-08-17:
                    the wrapping row dropped "100 km" alone onto a second line).
                    flex: 1 keeps the five widths uniform on every screen. */}
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel={tr('Showing {who} within', { who })}
                  style={{ flexDirection: 'row', gap: 8 }}
                >
                  {RADIUS_STEPS.map((km, i) => {
                    const active = i === radiusIdx;
                    return (
                      <Pressable
                        key={km}
                        accessibilityRole="radio"
                        accessibilityLabel={tr('{km} kilometers', { km })}
                        aria-checked={active}
                        onPress={() => setRadiusIdx(i)}
                        // 36pt pill + 4pt slop each side = 44pt, like the kit's ActionChip.
                        hitSlop={{ top: 4, bottom: 4 }}
                        style={({ pressed }) => ({
                          flex: 1,
                          minHeight: 36,
                          borderRadius: radius.pill,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: active ? t.blueWash : 'transparent',
                          borderWidth: 1,
                          borderColor: active ? t.blueSoft : t.border,
                          opacity: pressed ? 0.7 : 1,
                        })}
                      >
                        <Text
                          style={{
                            fontSize: type.meta,
                            fontWeight: '600',
                            color: active ? t.blueDeep : t.inkSlate,
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {tr('{km} km', { km })}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            }
            ListEmptyComponent={emptyCard(
              tr('Nobody new within {radiusKm} km right now. Try a wider distance, or check back soon.', { radiusKm }),
              { failed: discoverFailed, what: tr('people near you'), retry: refetchDiscover }
            )}
            renderItem={renderFindRow}
            ListFooterComponent={
              // Second section: same-role friends who just chat. No trust
              // steps, no help requests, no phone numbers (PEER).
              <View style={{ marginTop: 18 }}>
                <Text accessibilityRole="header" style={{ fontFamily: fontFamily.display, fontSize: 20, color: t.ink, letterSpacing: -0.3 }}>
                  {isHelper ? tr('Helpers near you') : tr('Elders near you')}
                </Text>
                <Text style={{ fontSize: type.meta, color: t.inkSlate, lineHeight: 18 }}>
                  {isHelper
                    ? tr('Other helpers to chat with. Friends here just chat: there are no trust steps.')
                    : tr('Other elders to chat with. Friends here just chat: there are no trust steps.')}
                </Text>
                {peersLoading ? (
                  <Text style={{ fontSize: type.meta, color: t.inkSlate }}>{tr('Loading…')}</Text>
                ) : peersFailed && !isHelper && peersError?.response?.status === 400 ? (
                  <Text style={{ fontSize: type.meta, color: t.inkSlate }}>
                    {tr('Share your location to see elders near you.')}
                  </Text>
                ) : peersFailed ? (
                  <LoadError bare what={tr('people near you')} onRetry={refetchPeers} />
                ) : peers.length === 0 ? (
                  <Text style={{ fontSize: type.meta, color: t.inkSlate }}>
                    {tr('Nobody nearby yet. Please check back soon.')}
                  </Text>
                ) : (
                  peers.map((p) => <View key={p.userId}>{renderFindRow({ item: p })}</View>)
                )}
              </View>
            }
          />
        ) : (
          <FlatList
            data={seg === 'invites' ? invites : requested}
            keyExtractor={keyId}
            renderItem={renderPendingRow}
            initialNumToRender={8}
            refreshControl={refreshControl}
            contentContainerStyle={{ paddingBottom: 64 }}
            ListEmptyComponent={
              seg === 'invites'
                ? emptyCard(tr('No new invites. When someone asks to connect, they appear here.'), {
                    failed: connsFailed,
                    what: tr('your invites'),
                    retry: refetchConns,
                  })
                : emptyCard(tr('No requests waiting. People you ask to connect with appear here.'), {
                    failed: connsFailed,
                    what: tr('your requests'),
                    retry: refetchConns,
                  })
            }
          />
        )}
        </SwipeSegments>
      </View>
    </Screen>
  );
}
