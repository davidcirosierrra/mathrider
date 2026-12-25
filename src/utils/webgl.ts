let isSupported: boolean | null = null;

/** Hay móviles y navegadores sin 3D, o que lo tienen desactivado. */
export function hasWebgl(): boolean {
  if (isSupported === null) {
    const context = document.createElement('canvas').getContext('webgl2');
    isSupported = context !== null;
    // Los navegadores limitan cuántos puede haber a la vez
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return isSupported;
}
