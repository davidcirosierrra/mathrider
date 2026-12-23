import { useSyncExternalStore } from 'react';

/** Abierta desde su icono, no en una pestaña del navegador. */
const isInstalled = window.matchMedia(
  '(display-mode: fullscreen), (display-mode: standalone)'
).matches;

// En iOS la API no existe. Instalada se pone sola (keepFullscreen) y el botón sobra
const available = document.fullscreenEnabled === true && !isInstalled;

function isSystemBarVisible(): boolean {
  return window.innerHeight < window.screen.height - 1;
}

/**
 * Android no siempre oculta la barra de estado aunque el manifiesto lo pida, o
 * la instalación es de cuando no lo pedía: se corrige con el primer toque.
 */
export function keepFullscreen(): void {
  if (!isInstalled || document.fullscreenEnabled !== true) return;
  window.addEventListener(
    'pointerup',
    () => {
      // Con el teclado abierto la ventana también es más baja
      const isTyping =
        document.activeElement instanceof HTMLInputElement &&
        document.activeElement.type === 'text';
      if (document.fullscreenElement || isTyping || !isSystemBarVisible())
        return;
      void toggle();
    },
    { capture: true }
  );
}

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}

async function toggle() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else
      await document.documentElement.requestFullscreen({
        navigationUI: 'hide',
      });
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
