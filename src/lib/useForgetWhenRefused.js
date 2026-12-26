import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

const REFUSED = [403, 404, 409];

/** True when the server answered that this person may no longer read this. */
export const wasRefused = (error) => REFUSED.includes(error?.response?.status);

/** Drops what a page had loaded once the server refuses it, so no later failure can show it again. */
export function useForgetWhenRefused(queryKey, error) {
  const queryClient = useQueryClient();
  const refused = wasRefused(error);
  const key = JSON.stringify(queryKey);
  useEffect(() => {
    if (!refused) return;
    queryClient.getQueryCache().find({ queryKey: JSON.parse(key), exact: true })?.setState({ data: undefined, dataUpdatedAt: 0 });
  }, [refused, key, queryClient]);
}
