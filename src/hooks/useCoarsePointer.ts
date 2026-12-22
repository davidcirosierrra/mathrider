import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(pointer: coarse)');

function subscribe(onChange: () => void) {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Se juega con el dedo y no con ratón. */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribe, () => query.matches);
}
