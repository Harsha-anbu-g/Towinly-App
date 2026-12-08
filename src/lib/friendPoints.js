// A friendship adds points once a help between the two is finished (trust
// tiers step 1). Until then the server sends `counted: false` with every point
// at 0; an older server sends no `counted` and the card counts as it always
// did. Wherever a friendship's points show, a waiting one says when they
// arrive instead of a bare "0/15" (UI/UX audit 2026-11-17).
import { tr } from '../i18n';

export const isWaiting = (card) => card?.counted === false;

export const waitingLine = () => tr('Counts after a help is finished');

/** The points part of a friend row's spoken label, '' when there is no card. */
export function spokenPoints(card) {
  if (!card) return '';
  if (isWaiting(card)) return `. ${waitingLine()}`;
  return tr('. {total} of {totalMax} points', { total: card.total, totalMax: card.totalMax });
}
