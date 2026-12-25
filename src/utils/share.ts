export type ShareResult = 'shared' | 'copied' | 'failed';

const isCancelled = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

/** Abre el menú de compartir del móvil; donde no lo hay, copia el enlace. */
export async function share(text: string, url: string): Promise<ShareResult> {
  // En escritorio el menú del sistema estorba más de lo que ayuda
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (isTouch && 'share' in navigator) {
    try {
      await navigator.share({ title: 'MathRider', text, url });
      return 'shared';
    } catch (error) {
      if (isCancelled(error)) return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
