import { useGameStore } from '../store/gameStore';

let audioCtx: AudioContext | null = null;

/** El mismo para efectos y música. Se reanuda si estaba parado. */
export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state !== 'running') {
    void audioCtx.resume();
  }
  return audioCtx;
}

/** Con la app oculta no suena nada, ni gasta batería. */
export function suspendAudio(): void {
  if (audioCtx?.state === 'running') void audioCtx.suspend();
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue = 0.08,
  delay = 0
): void {
  // Oculta tampoco: reanudaría la música que se ha puesto en pausa
  if (!useGameStore.getState().audioEnabled || document.hidden) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playLaunchSound(): void {
  playTone(330, 0.12, 'triangle', 0.07, 0);
  playTone(494, 0.16, 'triangle', 0.07, 0.06);
}

export function playVictorySound(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(freq, 0.24, 'triangle', 0.09, idx * 0.09);
  });
}

export function playFailSound(): void {
  playTone(260, 0.18, 'sine', 0.07, 0);
  playTone(180, 0.26, 'sine', 0.07, 0.12);
}

/** Golpe seco contra una trampa; la derrota suena después. */
export function playCrashSound(): void {
  playTone(95, 0.16, 'square', 0.09, 0);
  playTone(58, 0.24, 'triangle', 0.16, 0.02);
}

export function playClickSound(): void {
  playTone(580, 0.06, 'sine', 0.04, 0);
}

export function playRelicSound(): void {
  playTone(659.25, 0.1, 'triangle', 0.07, 0);
  playTone(987.77, 0.16, 'triangle', 0.08, 0.06);
}
