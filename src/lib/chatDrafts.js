// In-memory chat drafts, keyed per conversation — they survive navigation for
// the app session but must NOT survive logout: an unsent draft is one
// account's private text (AuthContext clears them alongside the query cache).
const drafts = new Map();

export const getDraft = (connectionId) => drafts.get(connectionId);

export const setDraft = (connectionId, text) => {
  // Empty drafts are deleted (not stored as '') so the Map doesn't grow one
  // stale entry per conversation for the life of the app session.
  if (text) drafts.set(connectionId, text);
  else drafts.delete(connectionId);
};

const listeners = new Set();

/** Put words that could not be sent in front of a kept draft, and tell an open chat about them. */
export const addToDraft = (key, words) => {
  const joined = [words, drafts.get(key)].filter(Boolean).join('\n');
  setDraft(key, joined);
  listeners.forEach((l) => l(key, joined));
};

/** Hear about words added to a draft from outside its own message box. Returns the way to stop. */
export const onDraftAdded = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const clearDrafts = () => drafts.clear();
