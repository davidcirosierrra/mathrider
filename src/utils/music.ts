import trackUrl from '../assets/cathedral-in-the-forest.mp3';
import {
  MUSIC_FADE_S,
  MUSIC_LOOP,
  MUSIC_VOLUME,
  shouldPlayMusic,
} from '../core/music';
import { useGameStore } from '../store/gameStore';
import { getAudioContext, suspendAudio } from './sound';

const CACHE = 'mathrider-music';
const RETRY_MS = 30_000;

let hasInteracted = false;
let isLoading = false;
let retryAt = 0;
let player: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

const isWanted = () =>
  shouldPlayMusic({
    musicEnabled: useGameStore.getState().musicEnabled,
    hasInteracted,
    isHidden: document.hidden,
  });

/**
 * Guardada a mano y no con lo demás de la PWA: así no la descarga quien tiene
 * la música quitada, y queda desde la primera visita.
 */
async function fetchTrack(): Promise<ArrayBuffer> {
  // Sin https no hay caché
  const cache = 'caches' in window ? await caches.open(CACHE) : null;
  const saved = await cache?.match(trackUrl);
  if (saved) return saved.arrayBuffer();

  const response = await fetch(trackUrl);
  if (!response.ok) throw new Error(`Música: ${response.status}`);
  if (cache) {
    const copy = response.clone();
    try {
      // La de una versión anterior ya no sirve
      for (const old of await cache.keys()) await cache.delete(old);
      await cache.put(trackUrl, copy);
    } catch {
      // Sin espacio: suena igual, pero no quedará guardada
    }
  }
  return response.arrayBuffer();
}

async function play(): Promise<void> {
  const ctx = getAudioContext();
  if (!ctx || player || isLoading || Date.now() < retryAt) return;
  isLoading = true;
  try {
    const buffer = await ctx.decodeAudioData(await fetchTrack());
    // Mientras cargaba la han podido quitar. Oculta sí se prepara: está en pausa
    if (!useGameStore.getState().musicEnabled) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = MUSIC_LOOP.start;
    source.loopEnd = MUSIC_LOOP.start + MUSIC_LOOP.duration;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(
      MUSIC_VOLUME,
      ctx.currentTime + MUSIC_FADE_S
    );
    source.connect(gain).connect(ctx.destination);
    source.start(0, MUSIC_LOOP.start);
    player = { source, gain };
  } catch {
    // Sin red: el juego sigue en silencio y se reintenta más tarde
    retryAt = Date.now() + RETRY_MS;
  } finally {
    isLoading = false;
  }
}

function stop(): void {
  if (!player) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const { source, gain } = player;
  player = null;
  const now = ctx.currentTime;
  const current = gain.gain.value;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(current, now);
  gain.gain.linearRampToValueAtTime(0, now + MUSIC_FADE_S);
  source.stop(now + MUSIC_FADE_S);
}

function update(): void {
  // En pausa y no parada: al volver sigue por donde iba
  if (document.hidden) suspendAudio();
  else if (isWanted()) void play();
  else stop();
}

/** Una sola pista para todo el juego, de la portada al final. */
export function startMusic(): void {
  // En cada toque y no solo en el primero: iOS corta el audio tras una llamada
  const onInteraction = () => {
    hasInteracted = true;
    if (!isWanted()) return;
    // Reanuda el audio si estaba parado
    getAudioContext();
    if (!player) void play();
  };
  // Captura: los gestos de la escena se quedan con el toque
  window.addEventListener('pointerup', onInteraction, { capture: true });
  window.addEventListener('keydown', onInteraction, { capture: true });
  document.addEventListener('visibilitychange', () => {
    update();
    if (isWanted()) getAudioContext();
  });
  useGameStore.subscribe((state, previous) => {
    if (state.musicEnabled !== previous.musicEnabled) update();
  });
}
