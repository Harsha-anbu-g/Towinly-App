// Forgiving date input (rulebook §16, Postel's Law): elders type dates the
// way they think of them — "14 May 1953", "1953-05-14", "14/05/1953". Accept
// every UNAMBIGUOUS reasonable form and normalize to YYYY-MM-DD; refuse the
// genuinely ambiguous (04/05/1953 means April in the US and May in India)
// rather than guess someone's birthday wrong.
import { tr } from '../i18n';
const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

// French and Tamil months, matched whole: "juin" and "juillet" start alike.
const OTHER_MONTHS = {
  janvier: 1, janv: 1, fevrier: 2, fevr: 2, mars: 3, avril: 4, avr: 4, mai: 5, juin: 6,
  juillet: 7, juil: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
  'ஜனவரி': 1, 'பிப்ரவரி': 2, 'மார்ச்': 3, 'ஏப்ரல்': 4, 'மே': 5, 'ஜூன்': 6,
  'ஜூலை': 7, 'ஆகஸ்ட்': 8, 'ஆகஸ்டு': 8, 'செப்டம்பர்': 9, 'அக்டோபர்': 10, 'நவம்பர்': 11, 'டிசம்பர்': 12,
};

const monthOf = (typed) => {
  const word = typed.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  return OTHER_MONTHS[word] ?? MONTHS[word.slice(0, 4)] ?? MONTHS[word.slice(0, 3)];
};

const pad = (n) => String(n).padStart(2, '0');

const valid = (y, m, d) => {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return `${y}-${pad(m)}-${pad(d)}`;
};

const checked = (y, m, d) => {
  const value = valid(y, m, d);
  return value ? { value } : { error: tr('That date does not exist. Please check it.') };
};

/**
 * @param {string} input free-typed date
 * @returns {{ value: string } | { error: string } | null} null for empty input
 */
export function parseFlexibleDate(input) {
  const s = String(input ?? '').trim();
  if (!s) return null;

  // ISO-like: 1953-05-14 / 1953/5/14 / 1953.05.14
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) return checked(+m[1], +m[2], +m[3]);

  // Month written out, either order: "14 May 1953" / "May 14, 1953"
  m =
    s.match(/^(\d{1,2})(?:er|st|nd|rd|th)?\s+([\p{L}\p{M}]+)\.?,?\s+(\d{4})$/iu) ||
    s.match(/^([\p{L}\p{M}]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/iu);
  if (m) {
    const first = m[1];
    const second = m[2];
    const y = +m[3];
    const day = Number.isNaN(+first) ? +second : +first;
    const monthWord = Number.isNaN(+first) ? first : second;
    const month = monthOf(monthWord);
    if (!month) return { error: tr("We couldn't read the month. Try like 14 May 1953.") };
    return checked(y, month, day);
  }

  // Numeric day-first / month-first: only when unambiguous (one part > 12)
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) {
    const a = +m[1];
    const b = +m[2];
    const y = +m[3];
    if (a === b || (a > 12 && b <= 12)) return checked(y, b, a); // day first
    if (b > 12 && a <= 12) return checked(y, a, b); // month first
    if (a > 12 && b > 12) return { error: tr('That date does not exist. Please check it.') };
    return { error: tr('That date reads two ways. Please write the month, like 14 May 1953.') };
  }

  return { error: tr("We couldn't read that date. Try like 1953-05-14 or 14 May 1953.") };
}
