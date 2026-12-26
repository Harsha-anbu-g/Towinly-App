// The session bridge between the app's web build and the Towinly website.
//
// On towinly.com/app/ the two are the SAME ORIGIN, so they share one
// localStorage — and today they keep two different tokens in it: the website
// under 'token', the app under 'towin-token'. Left alone that means signing in
// on a phone leaves the marketing pages thinking you're a stranger, and worse,
// tapping "Log out" in the app leaves the website session wide open on a
// shared phone. That last one is a safety fault, not a convenience gap.
//
// So: read the website's token when the app has none, keep it in step on
// sign-in, delete it on sign-out, and listen for the browser's `storage`
// event so another tab (or the website itself) signing out takes this tab with
// it.
//
// On a phone every function here is a no-op — the keychain is the only store
// and there is no second product sharing it.
import { Platform } from 'react-native';
import { GOOGLE_START, KEYS, SHARED_SESSION_TOKEN } from './storageKeys';

const isWeb = Platform.OS === 'web';

// The website keeps who each tab belongs to here (frontend/src/lib/session.js).
const WEBSITE_TAB_PERSON = 'tab-person';

// Keys whose change means "the signed-in session changed somewhere else".
const SESSION_KEYS = [SHARED_SESSION_TOKEN, KEYS.authToken];

/**
 * The website's stored JWT, or null when absent, unreadable, or on native.
 * @returns {string|null}
 */
export function readWebsiteToken() {
  if (!isWeb) return null;
  try {
    return window.localStorage.getItem(SHARED_SESSION_TOKEN);
  } catch {
    // private mode / storage blocked — behave as if signed out
    return null;
  }
}

/** This tab shows the app's person now, whoever the website showed in it before. */
export function takeWebsiteTab() {
  if (!isWeb) return;
  try {
    window.sessionStorage.removeItem(WEBSITE_TAB_PERSON);
  } catch {
    return;
  }
}

/**
 * Sign the website in alongside the app.
 * @param {string} token
 */
export function writeWebsiteToken(token) {
  if (!isWeb) return;
  takeWebsiteTab();
  try {
    window.localStorage.setItem(SHARED_SESSION_TOKEN, token);
  } catch {
    // storage blocked — the app session still holds for this tab
  }
}

/** Tell the website's return page that this browser started the Google sign-in. */
export function markGoogleStart() {
  if (!isWeb) return;
  try {
    window.localStorage.setItem(GOOGLE_START, String(Date.now()));
  } catch {
    return;
  }
}

/** Sign the website out alongside the app. Never skipped on logout. */
export function clearWebsiteToken() {
  if (!isWeb) return;
  takeWebsiteTab();
  try {
    window.localStorage.removeItem(SHARED_SESSION_TOKEN);
  } catch {
    // storage blocked — nothing was persisted to clear
  }
}

/**
 * Hear about sign-in/sign-out that happened in ANOTHER tab or document of this
 * origin (the browser never fires `storage` in the tab that did the writing), or
 * while this page sat in the browser's Back button memory, where it hears nothing.
 *
 * @param {(token: string|null) => void} handler called with the new token, or
 *   null when the session was cleared elsewhere
 * @returns {() => void} unsubscribe
 */
export function subscribeSessionChanges(handler) {
  if (!isWeb) return () => {};
  const onStorage = (event) => {
    // key === null means localStorage.clear() — nothing specific to react to.
    if (event.key === null) return;
    if (!SESSION_KEYS.includes(event.key)) return;
    handler(event.newValue ?? null);
  };
  const onReturn = (event) => {
    if (!event.persisted) return;
    try {
      handler(window.localStorage.getItem(KEYS.authToken) ?? readWebsiteToken());
    } catch {
      handler(null);
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onReturn);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onReturn);
  };
}
