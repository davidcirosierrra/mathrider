import { useGameStore } from '../../store/gameStore';

/** Cronómetro. Va aparte para que solo se repinte él. */
export function RunTime() {
  return `${useGameStore((s) => s.elapsedTime).toFixed(1)}s`;
}
