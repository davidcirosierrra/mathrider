import { decodeSharedBridge, SHARE_PREFIX } from './core/sharedBridge';
import { useGameStore } from './store/gameStore';

/** Si la dirección trae un puente, lo abre y la deja limpia. */
export function openSharedLink(): void {
  const { hash, pathname } = window.location;
  if (!hash.startsWith(SHARE_PREFIX)) return;
  // Limpia: al recargar se empieza como siempre, sin volver a perder lo editado
  window.history.replaceState(null, '', pathname);
  const shared = decodeSharedBridge(hash);
  if (!shared) return;
  const { openSharedBridge, setScreen, screen } = useGameStore.getState();
  openSharedBridge(shared);
  // Al arrancar, la splash ya lleva a la partida
  if (screen !== 'splash') setScreen('game');
}
