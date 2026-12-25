import { useEffect, useState } from 'react';

/** El móvil suele devolver el contexto enseguida: antes de esto no se avisa. */
const PATIENCE_MS = 4000;

/** El navegador ha quitado el 3D (falta de memoria) y no lo devuelve. */
export function useContextLost(canvas: HTMLCanvasElement | null): boolean {
  const [isLost, setIsLost] = useState(false);

  useEffect(() => {
    if (!canvas) return;
    let timer = 0;
    const onLost = () => {
      timer = window.setTimeout(() => setIsLost(true), PATIENCE_MS);
    };
    const onRestored = () => {
      window.clearTimeout(timer);
      setIsLost(false);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    return () => {
      window.clearTimeout(timer);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [canvas]);

  return isLost;
}
