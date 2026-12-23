import { useLayoutEffect, useState, type RefObject } from 'react';
import type { LevelMapSize } from '../core/levelMap';

/** Tamaño del mapa; los márgenes de la cámara llegan como padding del CSS. */
export function useMapSize(
  ref: RefObject<HTMLElement | null>
): LevelMapSize | null {
  const [size, setSize] = useState<LevelMapSize | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const style = getComputedStyle(element);
      setSize({
        width: element.clientWidth,
        height: element.clientHeight,
        insetLeft: parseFloat(style.paddingLeft),
        insetRight: parseFloat(style.paddingRight),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}
