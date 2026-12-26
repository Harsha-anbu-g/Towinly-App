import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';

/** useMutation that ignores a second tap until the first one is answered. */
export function useOneAtATime(options) {
  const sending = useRef(false);
  const mutation = useMutation({
    ...options,
    onSettled: (...args) => {
      sending.current = false;
      return options.onSettled?.(...args);
    },
  });
  const mutate = (variables, callbacks) => {
    if (sending.current) return;
    sending.current = true;
    mutation.mutate(variables, callbacks);
  };
  return { ...mutation, mutate };
}
