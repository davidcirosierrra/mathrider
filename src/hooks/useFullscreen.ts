import { useSyncExternalStore } from 'react';

// Se mira al arrancar: la PWA instalada ya se abre a pantalla completa y ahí el
// botón sobra. En iOS la API no existe.
const available =
  document.fullscreenEnabled === true &&
  !window.matchMedia('(display-mode: fullscreen)').matches;

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}

async function toggle() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    // El navegador puede denegarlo; no hay nada que deshacer
  }
}

export function useFullscreen() {
  const isFullscreen = useSyncExternalStore(
    subscribe,
    () => document.fullscreenElement !== null
  );
  return { available, isFullscreen, toggle };
}
