import { useGameStore } from '../store/gameStore';

/** Safari no lo tiene. */
export const canVibrate = 'vibrate' in navigator;

/** Sin un gesto reciente, el navegador lo ignora. */
export function vibrate(pattern: number[]): void {
  if (!canVibrate || !useGameStore.getState().vibrationEnabled) return;
  navigator.vibrate(pattern);
}
