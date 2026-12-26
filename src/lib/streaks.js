import { dateLocale, tr } from '../i18n';
export function buildWeek(streak, now = new Date()) {
  const dayWord = (d, weekday) => d.toLocaleDateString(dateLocale('en-US'), { weekday });
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const current = streak?.currentStreak ?? 0;
  const last = streak?.lastCheckinDate ? new Date(`${streak.lastCheckinDate}T00:00:00`) : null;
  let runStart = null;
  if (last && current > 0) {
    runStart = new Date(last);
    runStart.setDate(last.getDate() - (current - 1));
  }

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const isToday = i === 6;
    const done = !!(runStart && last && d >= runStart && d <= last);
    return { label: dayWord(d, 'narrow'), name: dayWord(d, 'long'), done, today: isToday && !done, future: false };
  });
}

// Ported verbatim from Towinly/frontend/src/pages/Streaks.jsx: age from date
// of birth — total days lived plus a years/months/days breakdown. Returns
// null without a date of birth. `now` is injectable for tests only.
export function computeAge(dobStr, now = new Date()) {
  if (!dobStr) return null;
  const dob = new Date(`${String(dobStr).slice(0, 10)}T00:00:00`);

  const dayNumber = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / (1000 * 60 * 60 * 24);
  const totalDays = dayNumber(now) - dayNumber(dob);

  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  let days = now.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { totalDays, years, months, days };
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return tr('Good morning');
  if (h < 18) return tr('Good afternoon');
  return tr('Good evening');
}
