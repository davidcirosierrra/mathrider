/**
 * El archivo repite medio segundo de la pista a cada lado: cualquier trozo que
 * dure justo una vuelta enlaza consigo mismo. Así da igual cuánto silencio
 * añada el MP3 al principio, que cada navegador recorta a su manera.
 */
export const MUSIC_LOOP = {
  start: 0.5,
  /** Muestras de la pista original, a 44,1 kHz. */
  duration: 6040568 / 44100,
};

/** Muy por debajo de los efectos, que son los que informan. */
export const MUSIC_VOLUME = 0.2;
export const MUSIC_FADE_S = 1.2;

export interface MusicConditions {
  musicEnabled: boolean;
  /** Sin un toque, el navegador no deja sonar nada. */
  hasInteracted: boolean;
  isHidden: boolean;
}

export function shouldPlayMusic({
  musicEnabled,
  hasInteracted,
  isHidden,
}: MusicConditions): boolean {
  return musicEnabled && hasInteracted && !isHidden;
}
