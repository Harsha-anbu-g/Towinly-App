import * as Store from './storage';
import { aiConsentKey, blockedKey, checkinPromptedKey, locationKey, seenKey } from './storageKeys';
import { TRUST_STEPS_CATEGORY } from './trustStepBadges';
import { UPDATES_CATEGORY } from './updatesFeed';

/** Clear what this phone kept for one account, after that account was deleted. */
export async function forgetPerson(userId) {
  if (!userId) return;
  const keys = [
    blockedKey(userId),
    locationKey(userId),
    aiConsentKey(userId),
    checkinPromptedKey(userId),
    ...['connections', TRUST_STEPS_CATEGORY, UPDATES_CATEGORY].map((c) => seenKey(userId, c)),
  ];
  await Promise.all(keys.map((key) => Store.deleteItemAsync(key).catch(() => {})));
}
