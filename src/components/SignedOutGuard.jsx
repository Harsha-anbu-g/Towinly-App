// Sends a signed-out person to Log in from any page that needs an account.
// The tabs already do this for themselves; this covers every page above them.
import { useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { isPublicRoute } from '../lib/publicRoutes';

export default function SignedOutGuard() {
  const { user, booted } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const ready = Boolean(useRootNavigationState()?.key);
  const mustLeave = ready && booted && !user && !isPublicRoute(segments);

  useEffect(() => {
    if (mustLeave) router.replace('/(auth)/login');
  }, [mustLeave, router]);

  return null;
}
