// The Updates feed — every notification in one place (owner call 2026-08-19:
// "all the notifications in one place, like Instagram"), opened from the
// bell in the top right corner.
//
// There is no stored notification list on the server: the backend only keeps
// push tokens. But the app already fetches everything a notification list
// needs — friend requests, new friends, offers on posted help, where my own
// offers stand, family alerts, keyholder asks, new reviews, unread chats —
// so the feed is assembled client-side from those queries, and the phone
// remembers what has been read the same way the red tab badges do
// (src/lib/seenIds, web b37420d). Builders are pure so tests can hold them.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { listMyConnections } from '../api/connections';
import { listMyHelpRequests, listMyApplications } from '../api/needs';
import { listFamilyAlerts } from '../api/family';
import { listKeyholderAsksOfMe } from '../api/passon';
import { listMyReviews } from '../api/reviews';
import { useUnseenBadge, markSeen, FIRST_SEEN_WAITS } from './seenIds';
import { seenKey } from './storageKeys';
import { parseServerDate } from './serverDate';
import { dateLocale, tr } from '../i18n';

/** The seen-state category the bell owns. Clears when Updates opens. */
export const UPDATES_CATEGORY = 'updates';

/** How often the feed's queries refresh while a screen watches them. */
const POLL_MS = 60_000;

const at = (iso) => parseServerDate(iso)?.getTime() ?? 0;

/** Relative timestamp, glanceable (same voice as the Messages inbox). */
export const timeAgo = (ms) => {
  if (!ms) return '';
  const mins = Math.floor((Date.now() - ms) / 60000);
  if (mins < 1) return tr('now');
  if (mins < 60) return tr('{mins}m', { mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return tr('{hours}h', { hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return tr('{days}d', { days });
  return new Date(ms).toLocaleDateString(dateLocale(), { month: 'short', day: 'numeric' });
};

// ---- Builders: API payload -> feed items -------------------------------
// An item: { token, kind, title, body?, at, href, name? }. `token` is the
// seen-state identity — it changes exactly when the item becomes news again.

const rowsOf = (list) => (Array.isArray(list) ? list : list?.content ?? []);

/** Friend requests waiting on me, and friendships that became real. */
export function connectionItems(connections) {
  const items = [];
  for (const c of Array.isArray(connections) ? connections : []) {
    if (c.type === 'FAMILY') continue; // family links have their own alerts
    if (c.status === 'PENDING' && !c.initiatedByMe) {
      items.push({
        token: `conn:${c.id}:PENDING`,
        kind: 'friend-request',
        name: c.otherUserName,
        title: tr('{otherUserName} wants to be your friend', { otherUserName: c.otherUserName }),
        body: c.requestMessage || null,
        at: at(c.createdAt),
        href: '/friends',
      });
    }
    if (c.status === 'ACTIVE') {
      items.push({
        token: `conn:${c.id}:ACTIVE`,
        kind: 'friend-new',
        name: c.otherUserName,
        title: tr('You and {otherUserName} are now friends', { otherUserName: c.otherUserName }),
        at: at(c.createdAt),
        href: c.type === 'PEER' ? `/chat/${c.id}` : '/home',
      });
    }
  }
  return items;
}

/** Unread chats, one row per conversation (the tab badge counts the same). */
export function messageItems(connections) {
  const items = [];
  for (const c of Array.isArray(connections) ? connections : []) {
    if ((c.status !== 'ACTIVE' && c.status !== 'PAUSED') || !c.unreadCount) continue;
    items.push({
      token: `msg:${c.id}:${c.lastMessageAt ?? c.unreadCount}`,
      kind: 'message',
      name: c.otherUserName,
      title:
        c.unreadCount === 1
          ? tr('New message from {otherUserName}', { otherUserName: c.otherUserName })
          : tr('{unreadCount} new messages from {otherUserName}', { unreadCount: c.unreadCount, otherUserName: c.otherUserName }),
      body: c.lastMessagePreview || null,
      at: at(c.lastMessageAt || c.updatedAt),
      href: `/chat/${c.id}`,
    });
  }
  return items;
}

/** Helpers offering on MY posted help (elder seat). */
export function applicantItems(needsMine) {
  const items = [];
  for (const n of rowsOf(needsMine)) {
    for (const a of n.applications ?? []) {
      if (a.status && a.status !== 'PENDING') continue;
      items.push({
        token: `app:${n.id}:${a.helperId}`,
        kind: 'applicant',
        name: a.helperName,
        title: tr('{helperName} offered to help with "{title}"', { helperName: a.helperName, title: n.title }),
        body: a.message || null,
        at: at(a.createdAt || n.createdAt),
        href: '/posted-help',
      });
    }
  }
  return items;
}

/** Where MY offers stand (helper seat): only decided ones are news. */
export function myOfferItems(applications) {
  const items = [];
  for (const n of rowsOf(applications)) {
    if (n.myApplicationStatus === 'ACCEPTED') {
      items.push({
        token: `offer:${n.id}:ACCEPTED`,
        kind: 'offer-accepted',
        name: n.elderName,
        title: tr('{elderName} said yes to your offer on "{title}"', { elderName: n.elderName, title: n.title }),
        at: at(n.myApplicationUpdatedAt || n.createdAt),
        href: '/my-jobs',
      });
    } else if (n.myApplicationStatus === 'REJECTED') {
      items.push({
        token: `offer:${n.id}:REJECTED`,
        kind: 'offer-declined',
        name: n.elderName,
        title: tr('"{title}" went to someone else this time', { title: n.title }),
        at: at(n.myApplicationUpdatedAt || n.createdAt),
        href: '/my-jobs',
      });
    }
  }
  return items;
}

const alertTitle = ({ elderName, body }) => {
  if (!body) return tr('{elderName} needs your attention', { elderName });
  if (!elderName || body.startsWith(`${elderName} `)) return body;
  return tr('{name}: {body}', { name: elderName, body });
};

/** Family alerts (FAMILY seat): SOS, first meetings, quiet spells. */
// Home lists the news for a family account. Anyone else opens that parent's own page.
export function familyAlertItems(alertsData, isFamily = true) {
  const alerts = alertsData?.alerts ?? (Array.isArray(alertsData) ? alertsData : []);
  return alerts.map((a) => ({
    token: `fam:${a.id}`,
    kind: a.type === 'SOS' ? 'family-sos' : 'family-alert',
    name: a.elderName,
    title: alertTitle(a),
    at: at(a.createdAt),
    href: isFamily || !a.elderId ? '/home' : `/family/parent/${a.elderId}`,
  }));
}

/** Someone asked me to hold a key to their sealed box. */
export function keyholderAskItems(asks) {
  return (Array.isArray(asks) ? asks : []).map((k) => ({
    token: `key:${k.id}`,
    kind: 'keyholder-ask',
    name: k.ownerName,
    title: tr('{ownerName} asked you to hold a key', { ownerName: k.ownerName }),
    at: 0, // the ask carries no timestamp; it sorts last until acted on
    href: '/home',
  }));
}

/** Reviews written about me. */
export function reviewItems(reviews) {
  return (Array.isArray(reviews) ? reviews : []).map((r) => ({
    token: `rev:${r.id}`,
    kind: 'review',
    name: r.reviewerName,
    title: tr('{reviewerName} wrote you a review', { reviewerName: r.reviewerName }),
    body: r.comment || null,
    at: at(r.createdAt),
    href: '/profile',
  }));
}

/** Everything, newest first. */
export function buildFeed({ connections, needsMine, applications, familyAlerts, keyholderAsks, reviews, isFamily = true }) {
  return [
    ...connectionItems(connections),
    ...messageItems(connections),
    ...applicantItems(needsMine),
    ...myOfferItems(applications),
    ...familyAlertItems(familyAlerts, isFamily),
    ...keyholderAskItems(keyholderAsks),
    ...reviewItems(reviews),
  ].sort((a, b) => b.at - a.at);
}

// ---- The hook: one shared source for the bell badge and the screen ------

const WAITS_FOR_ME = new Set(['friend-request', 'message', 'applicant', 'keyholder-ask']);

const FEED_KEYS = new Set(['connections', 'needs-mine', 'needs-applications', 'family-alerts', 'passon-asked-of-me', 'reviews-mine']);

export function useUpdatesFeed(user, { active = true } = {}) {
  const userId = user?.userId;
  const queryClient = useQueryClient();
  const refetchInterval = active ? POLL_MS : false;

  useEffect(() => {
    if (!active) return;
    queryClient.refetchQueries({
      type: 'active',
      predicate: (query) => FEED_KEYS.has(query.queryKey[0])
        && query.state.dataUpdatedAt > 0
        && Date.now() - query.state.dataUpdatedAt >= POLL_MS,
    });
  }, [active, queryClient]);
  const isElderSeat = user?.role === 'ELDER' || user?.role === 'BOTH';
  const isHelperSeat = user?.role === 'HELPER' || user?.role === 'BOTH';
  const isFamily = user?.role === 'FAMILY';

  // Query keys match the screens that already fetch these — react-query
  // dedupes, so the bell rides the same cache instead of doubling traffic.
  const connectionsQuery = useQuery({
    queryKey: ['connections'],
    queryFn: listMyConnections,
    refetchInterval,
    enabled: !!user,
  });
  const needsMineQuery = useQuery({
    queryKey: ['needs-mine'],
    queryFn: listMyHelpRequests,
    refetchInterval,
    enabled: !!user && isElderSeat,
  });
  const applicationsQuery = useQuery({
    queryKey: ['needs-applications'],
    queryFn: listMyApplications,
    refetchInterval,
    enabled: !!user && isHelperSeat,
  });
  const familyAlertsQuery = useQuery({
    queryKey: ['family-alerts'],
    // Unwrapped, exactly like FamilyAlertsFeed: two observers of one key
    // must put the same shape in the cache or one of them breaks. The
    // module already unwraps to the alerts array.
    queryFn: listFamilyAlerts,
    refetchInterval,
    enabled: !!user,
  });
  const keyholderAsksQuery = useQuery({
    queryKey: ['passon-asked-of-me'],
    // Array-guarded, exactly like KeyholderAsk (shared cache key, one shape).
    queryFn: async () => {
      const rows = await listKeyholderAsksOfMe();
      return Array.isArray(rows) ? rows : [];
    },
    refetchInterval,
    enabled: !!user,
  });
  const reviewsQuery = useQuery({
    queryKey: ['reviews-mine'],
    queryFn: listMyReviews,
    refetchInterval,
    enabled: !!user && !isFamily,
  });

  // Each query is enabled for some roles and not others, so the aggregate must
  // fold in ONLY the ones this role actually runs. A disabled query never
  // fetches and never errors, and counting it would be harmless today and
  // wrong the moment react-query changes what a disabled query reports.
  const enabledQueries = [
    [true, connectionsQuery],
    [isElderSeat, needsMineQuery],
    [isHelperSeat, applicationsQuery],
    [true, familyAlertsQuery],
    [true, keyholderAsksQuery],
    [!isFamily, reviewsQuery],
  ]
    .filter(([runs]) => !!user && runs)
    .map(([, query]) => query);

  // `some`, not `every`: the screen must never dress a dropped request up as
  // "Nothing new right now". One source failing means the feed is incomplete,
  // and the person is told so rather than told there is nothing.
  const isLoading = enabledQueries.some((query) => query.isLoading);
  const isError = enabledQueries.some((query) => query.isError);

  const connections = connectionsQuery.data;
  const needsMine = needsMineQuery.data;
  const applications = applicationsQuery.data;
  const familyAlerts = familyAlertsQuery.data;
  const keyholderAsks = keyholderAsksQuery.data;
  const reviews = reviewsQuery.data;

  // Memoized on the six query results, never rebuilt on a bare re-render.
  // An unmemoized buildFeed handed the Updates screen a new `items` array on
  // every render, which changed the identity of the useCallback it feeds to
  // useFocusEffect (app/updates.jsx), so that effect re-ran on every render
  // rather than once per focus. React Query keeps these references stable
  // while the data is unchanged, so this is stable too.
  const items = useMemo(
    () => buildFeed({ connections, needsMine, applications, familyAlerts, keyholderAsks, reviews, isFamily }),
    [connections, needsMine, applications, familyAlerts, keyholderAsks, reviews, isFamily]
  );
  // On a new phone everything that already happened counts as seen, except what still waits for an answer.
  const isPending = !enabledQueries.length || enabledQueries.some((query) => query.isPending);
  const firstSeen = isPending
    ? FIRST_SEEN_WAITS
    : items.filter((i) => !WAITS_FOR_ME.has(i.kind)).map((i) => i.token);
  const unseen = useUnseenBadge(userId, UPDATES_CATEGORY, items.map((i) => i.token), { firstSeen });

  return { items, unseen, firstSeen, isLoading, isError };
}

/**
 * Mark ONE update as seen: its row drops the "new" wash and the bell's count
 * falls by one. Called when the person taps that row (owner call 2026-08-28:
 * "it should only disappear if they click that update, not just by opening
 * the updates"). Persists like every other seen mark.
 * @param {string} userId
 * @param {{ token: string }} item  the update row that was tapped
 * @returns {Promise<void>}
 */
export function markUpdateSeen(userId, item) {
  return markSeen(seenKey(userId, UPDATES_CATEGORY), [item.token]);
}
