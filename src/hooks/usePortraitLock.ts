import { useSyncExternalStore } from 'react';

const query = window.matchMedia(
  '(orientation: portrait) and (max-width: 1023px)'
);

function subscribe(onChange: () => void) {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Móvil o tableta en vertical: el juego no cabe y hay que girarlo. */
export function usePortraitLock(): boolean {
  return useSyncExternalStore(subscribe, () => query.matches);
}
