import { registerSW } from 'virtual:pwa-register';
import { useGameStore } from './store/gameStore';

/**
 * Una versión nueva recarga la página, y a mitad de partida se perdería el
 * puente: se aplica al volver al inicio o la próxima vez que se abra.
 */
export function registerPwa(): void {
  const update = registerSW({
    immediate: true,
    onNeedRefresh() {
      const isPlaying = () => useGameStore.getState().screen === 'game';
      if (!isPlaying()) {
        void update();
        return;
      }
      const stop = useGameStore.subscribe(() => {
        if (isPlaying()) return;
        stop();
        void update();
      });
    },
  });
}
