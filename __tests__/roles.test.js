import { centerActionFor, helpTabFor, homeTabFor } from '../src/lib/roles';

// Redesign nav: elder FAB posts help, helper FAB browses needs.
// HARD-110 renamed the elder's from "Post Help", which sat two characters from
// the "Posted Help" tab beside it. The pair is Ask Help / Offer Help now.
test('elders (and BOTH) get "Ask Help" — asking for a hand is their main job', () => {
  expect(centerActionFor('ELDER').label).toBe('Ask Help');
  expect(centerActionFor('BOTH').label).toBe('Ask Help');
});

test('helpers get "Offer Help"', () => {
  expect(centerActionFor('HELPER').label).toBe('Offer Help');
});

test('unknown/missing role falls back to the elder action (safe default)', () => {
  expect(centerActionFor(undefined).label).toBe('Ask Help');
});

// Redesign 2026-11-15 (owner pick "Four tabs"): one word per tab, the same
// for every seat. The screen's own heading still names the hub.
test('first tab is People for every seat', () => {
  expect(homeTabFor().label).toBe('People');
});

test('Help tab: the elder sees posted requests, the helper sees requests to offer on', () => {
  expect(helpTabFor('ELDER')).toEqual({ name: 'posted-help', label: 'Help' });
  expect(helpTabFor('BOTH')).toEqual({ name: 'posted-help', label: 'Help' });
  expect(helpTabFor('HELPER')).toEqual({ name: 'action', label: 'Help' });
  expect(helpTabFor(undefined)).toEqual({ name: 'posted-help', label: 'Help' });
});

// family-in-trust (2026-07-19): FAMILY watches over a parent — no posting,
// no offering, no second tab. Their first tab is the parents hub.
test('FAMILY gets no action and no Help tab', () => {
  expect(centerActionFor('FAMILY')).toBeNull();
  expect(helpTabFor('FAMILY')).toBeNull();
});
