// Landing story copy — VERBATIM from the website's landingContent.jsx
// (Towinly/frontend/src/data/landingContent.jsx). Do not reword: the handoff
// locks this text. Rendering lives in app/(auth)/landing.jsx; this module is
// plain data so the copy is testable and the screen stays layout-only.
import { tr } from '../i18n';

export const CHAPTERS = [
  { n: 1, key: 'welcome', get label() { return tr('Welcome'); } },
  { n: 2, key: 'trust', get label() { return tr('Trust Score'); } },
  { n: 3, key: 'rooting', get label() { return tr('One step at a time'); } },
  { n: 4, key: 'family', get label() { return tr('Family stays close'); } },
];

// The 7 Rooting stages — each step is worth +1 trust score.
// The seven names are re-exported from src/lib/trustStages.js rather than
// retyped (HARD-110, 2026-08-22). The words are byte-identical to the ones
// this file carried before, so the handoff's verbatim lock still holds; what
// changed is that the landing story and the privacy policy can no longer
// drift apart.
export { FULL_STAGES as STAGES } from '../lib/trustStages';

export const COPY = {
  welcome: {
    // Tagline "It takes two To Win." renders in the screen with "two" italic.
    get lead() { return tr('Connecting generations, building trust.'); },
    get body() { return tr('A place where elders connect with younger people for company and daily help, with a *trust score* and *trust ladder* that keeps every connection safe.'); },
  },
  trust: {
    // Title renders as gold "Trust" + " is earned, not given"
    get lead() { return tr('Letting someone new into your life is a big step. So every member has a Trust Score, visible to elders before they ever say yes.'); },
    get note() { return tr('Each person you help can earn you a maximum of 15 points, so your score grows with every help you finish.'); },
    cards: [
      { get title() { return tr('Profile'); }, badge: '+3', get body() { return tr('A photo, a checked phone number, and an ID our team reviews.'); } },
      {
        get title() { return tr('Trust Ladder'); },
        badge: '+7',
        get body() { return tr('With each new person you climb the same seven steps, points earned as that friendship grows.'); },
      },
      {
        get title() { return tr('Review'); },
        badge: '+5',
        stars: true,
        get body() { return tr('Star ratings from the people they have already helped.'); },
      },
    ],
    total: { formula: '3 + 7 + 5 =', score: '15', get caption() { return tr('points per connection'); } },
  },
  rooting: {
    // Title renders as "Rooting (Trust Ladder): how trust grows" with gold "Trust"
    get motto() { return tr('Slow is smooth and smooth is fast.'); },
    get lead() { return tr('Like a tree growing roots, every friendship on Towinly grows slowly, through 7 simple stages.'); },
    get note() { return tr('Both people must agree to every step. Nothing personal, like a phone number, is shared until trust has grown.'); },
  },
  family: {
    get title() { return tr('Family can watch over'); },
    get lead() { return tr('An elder can invite up to five family members to stay close and step in if they are ever needed.'); },
    cards: [
      { get title() { return tr('See the journey'); }, get body() { return tr('Watch each friendship climb its seven steps.'); } },
      { get title() { return tr('Hear right away'); }, get body() { return tr('Alerts the moment something needs attention.'); } },
      { get title() { return tr('Help decide'); }, get body() { return tr('Look at a new helper and share their view.'); } },
    ],
    get note() { return tr('The elder is always in charge. One switch turns family sharing on or off, at any time.'); },
  },
};
