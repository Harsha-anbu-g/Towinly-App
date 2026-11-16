// Role-aware tab bar slots. Redesign 2026-11-15 (owner pick: "Four tabs, no
// menu"): every seat reads People · Help · Messages · Profile, and the raised
// round button in the middle is gone (owner call the same day).
// Elder (and BOTH): People · Help (their posted requests, with one Ask Help
//                   button at the top) · Messages · Profile
// Helper:           People · Help (requests to offer on) · Messages · Profile
// Family:           People · Messages · Profile (watching over a parent, never
//                   posting or offering, family-in-trust 2026-07-19)
// The verbs keep their settled words: the elder asks ("Ask Help", final owner
// call 2026-08-28), the helper offers ("Offer Help").
import { tr } from '../i18n';
export function centerActionFor(role) {
  if (role === 'FAMILY') return null;
  if (role === 'HELPER') return { key: 'find', label: tr('Offer Help') };
  return { key: 'ask', label: tr('Ask Help') };
}

// The first tab (route stays "home"). One word for every seat; the screen's
// own heading still names the hub (My Helpers / My Elders / My Parents).
export function homeTabFor() {
  return { label: tr('People') };
}

// The Help tab: the elder's posted requests, the helper's requests to offer
// on. Family has none.
export function helpTabFor(role) {
  if (role === 'FAMILY') return null;
  if (role === 'HELPER') return { name: 'action', label: tr('Help') };
  return { name: 'posted-help', label: tr('Help') };
}
