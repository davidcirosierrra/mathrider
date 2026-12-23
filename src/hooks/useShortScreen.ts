import { useSyncExternalStore } from 'react';

/** Mismo corte que la variante `short:` de Tailwind (index.css). */
export const SHORT_SCREEN_PX = 500;

const query = window.matchMedia(`(max-height: ${SHORT_SCREEN_PX}px)`);

function subscribe(onChange: () => void) {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Móvil en horizontal: poco alto, se usa el HUD compacto. */
export function useShortScreen(): boolean {
  return useSyncExternalStore(subscribe, () => query.matches);
}
