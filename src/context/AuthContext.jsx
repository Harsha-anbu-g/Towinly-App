// Mirrors Towinly/frontend/src/context/AuthContext.jsx for mobile.
// Only the token is persisted (src/lib/storage — the phone keychain, encrypted;
// localStorage in the browser build, which is NOT encrypted); role, userId and
// emailVerified are ALWAYS derived from the signed JWT — never from writable
// storage. An expired token at boot is treated as logged out from the start,
// so pages never render broken and silently empty. Absent `ev` claim
// (old/grandfathered tokens) = verified.
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as Store from '../lib/storage';
import { setOnSessionExpired, setTokenGetter } from '../api/client';
import { clearDrafts } from '../lib/chatDrafts';
import { unregisterPushAsync } from '../lib/pushNotifications';
import { parseJwtPayload } from '../lib/jwt';
import { KEYS } from '../lib/storageKeys';
import {
  clearWebsiteToken,
  readWebsiteToken,
  subscribeSessionChanges,
  takeWebsiteTab,
  writeWebsiteToken,
} from '../lib/webSession';

const KEY = KEYS.authToken;
const AuthContext = createContext(null);

export function userFromToken(token) {
  const payload = parseJwtPayload(token);
  if (!payload) return null;
  if (payload.exp && payload.exp * 1000 < Date.now()) return null;
  return {
    token,
    role: payload.role,
    userId: payload.sub,
    emailVerified: payload.ev !== false,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booted, setBooted] = useState(false); // don't route until restore finishes
  // Set when a 401 bounced the user out (expired session) — Login explains why
  // they're back there instead of leaving them guessing (web: sessionStorage flag).
  const [sessionExpired, setSessionExpired] = useState(false);
  // Goes up when another person signs in on this browser, so every screen starts empty for them.
  const [personCount, setPersonCount] = useState(0);
  const userRef = useRef(null);
  const lastUserId = useRef(null); // kept through a log-out
  userRef.current = user;
  // The first screens ask the server before the saved log-in is read back, so their requests wait for it.
  const [letRequestsGo] = useState(() => {
    let finish;
    let restoring = new Promise((resolve) => {
      finish = resolve;
    });
    const readToken = () => userRef.current?.token ?? restoring;
    setTokenGetter(readToken);
    return () => {
      restoring = null;
      finish(readToken());
    };
  });
  const queryClient = useQueryClient();

  const logout = useCallback(async () => {
    userRef.current = null;
    setUser(null);
    // The next account on this phone must not see this account's cached
    // private data (chats, connections, profile) — wipe the query cache and
    // any unsent chat drafts.
    queryClient.clear();
    clearDrafts();
    // Web build only: the website shares this origin, so leaving its token
    // behind would keep a shared phone signed in on towinly.com after the
    // person pressed "Log out" here. Cleared FIRST, and outside the try, so a
    // failure to reach the app's own store can never skip it.
    clearWebsiteToken();
    try {
      await Store.deleteItemAsync(KEY);
    } catch {
      // storage unavailable — in-memory logout still holds for this session
    }
    // Silence this phone for the account that left. AFTER the keychain
    // delete above settles, so logout never runs two keychain operations
    // concurrently (defensive: first TestFlight build reported a hang on
    // logout, and mixed concurrent keychain access is the one native-side
    // suspect this path controls). The DELETE itself needs no session:
    // holding the push token is the proof, so an expired session works too.
    // Fire-and-forget past this line; a failed goodbye is retried by
    // PushRegistrar on the next signed-out start.
    unregisterPushAsync();
  }, [queryClient]);

  const login = useCallback(async (token) => {
    const next = userFromToken(token);
    if (!next) return false;
    setSessionExpired(false);
    // Somebody else than the last person on this phone: nothing of the first
    // one stays, the open pages included. The same person keeps the page.
    if (lastUserId.current && lastUserId.current !== next.userId) {
      queryClient.clear();
      clearDrafts();
      setPersonCount((n) => n + 1);
    }
    lastUserId.current = next.userId;
    userRef.current = next;
    setUser(next);
    // Web build only: one sign-in, one session — the marketing pages of the
    // same site should not greet a signed-in person as a stranger.
    writeWebsiteToken(token);
    try {
      await Store.setItemAsync(KEY, token);
    } catch {
      // not persisted — user stays logged in for this session only
    }
    return true;
  }, [queryClient]);

  useEffect(() => {
    setOnSessionExpired(() => {
      setSessionExpired(true);
      logout();
    });
    (async () => {
      takeWebsiteTab();
      try {
        const stored = await Store.getItemAsync(KEY);
        if (stored) {
          const restored = userFromToken(stored);
          if (restored) {
            lastUserId.current = restored.userId;
            userRef.current = restored;
            setUser(restored);
          } else await Store.deleteItemAsync(KEY);
        } else {
          // Web build only: someone who signed in on the website and then
          // opened the app half of the same site is already signed in. An
          // expired one is ignored rather than deleted — that token belongs to
          // the website and it clears its own.
          const adopted = readWebsiteToken();
          if (adopted && userFromToken(adopted)) await login(adopted);
        }
      } catch {
        // unreadable storage — start logged out
      }
      letRequestsGo();
      setBooted(true);
    })();
  }, [logout, login, letRequestsGo]);

  // Web build only: another tab — the website itself, or a second app tab —
  // signing in or out must take this one with it. The browser never fires
  // `storage` in the tab that wrote, so this can't loop.
  useEffect(
    () =>
      subscribeSessionChanges((token) => {
        if (!token) {
          if (userRef.current) logout();
          return;
        }
        if (token === userRef.current?.token) return;
        login(token);
      }),
    [login, logout]
  );

  // Stable value — useAuth() consumers span the whole app; don't re-render them
  // all just because the provider re-rendered.
  const value = useMemo(
    () => ({ user, booted, login, logout, sessionExpired }),
    [user, booted, login, logout, sessionExpired]
  );

  return (
    <AuthContext.Provider value={value}>
      <Fragment key={personCount}>{children}</Fragment>
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
