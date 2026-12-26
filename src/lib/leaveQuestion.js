import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

const inBrowser = Platform.OS === 'web' && typeof window !== 'undefined';
let screen = null;

// A browser calls these in the order they were added, so this one is added when the app
// loads, before the router's own. Added later, the router leaves the page first.
if (inBrowser) window.addEventListener('popstate', (event) => screen?.onBrowserBack(event), true);

/**
 * Asks before half-written words are dropped by the arrow at the top, the phone's Back
 * button, or a browser's Back button, reload or closed tab.
 * @param {() => boolean} isWriting whether there is something to lose right now
 * @param {() => Promise<boolean>} ask shows the question, true when they agree to leave
 * @returns {() => Promise<void>} what the screen's own back arrow does
 */
export function useLeaveQuestion(isWriting, ask) {
  const router = useRouter();
  const latest = useRef({ isWriting, ask, router });
  useEffect(() => {
    latest.current = { isWriting, ask, router };
  });
  const asking = useRef(false);
  const leaving = useRef(false);

  const leave = useCallback(async (go) => {
    if (asking.current) return;
    if (latest.current.isWriting()) {
      asking.current = true;
      const agreed = await latest.current.ask();
      asking.current = false;
      if (!agreed) return;
    }
    leaving.current = true;
    go();
  }, []);

  const goBack = useCallback(
    () => leave(() => (latest.current.router.canGoBack() ? latest.current.router.back() : latest.current.router.replace('/'))),
    [leave]
  );

  useFocusEffect(
    useCallback(() => {
      if (!inBrowser) {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
          if (!latest.current.isWriting()) return false;
          goBack();
          return true;
        });
        return () => sub.remove();
      }

      let here = { state: window.history.state, url: window.location.href };
      const remember = () => {
        here = { state: window.history.state, url: window.location.href };
      };
      const touched = ['input', 'click', 'keydown'];
      touched.forEach((name) => document.addEventListener(name, remember, true));

      const onClose = (event) => {
        if (latest.current.isWriting() && !leaving.current) event.preventDefault();
      };
      window.addEventListener('beforeunload', onClose);

      const mine = {
        onBrowserBack: (event) => {
          if (leaving.current) {
            leaving.current = false;
            return;
          }
          if (!latest.current.isWriting()) return;
          event.stopImmediatePropagation();
          window.history.pushState(here.state, '', here.url);
          leave(() => window.history.back());
        },
      };
      screen = mine;
      return () => {
        touched.forEach((name) => document.removeEventListener(name, remember, true));
        window.removeEventListener('beforeunload', onClose);
        if (screen === mine) screen = null;
      };
    }, [goBack, leave])
  );

  return goBack;
}
