import { useEffect, type RefObject } from 'react';
import { getCreditsSpeed } from '../core/creditsPace';

/** Lo que se queda quieta la felicitación; acelerar también se lo salta. */
const START_DELAY_MS = 5000;

/** Altos de pantalla del centro al `[data-focus]` más cercano. */
function getFocusDistance(container: HTMLElement): number {
  const box = container.getBoundingClientRect();
  const middle = box.top + box.height / 2;
  const distances = [
    ...container.querySelectorAll<HTMLElement>('[data-focus]'),
  ].map((element) => {
    const { top, height } = element.getBoundingClientRect();
    return Math.abs(top + height / 2 - middle) / box.height;
  });
  return Math.min(...distances);
}

/**
 * Sube el contenido solo, como unos créditos, y frena en cada `[data-focus]`. Se puede arrastrar mientras
 * tanto, y con animaciones reducidas se queda quieto.
 */
export function useAutoScroll(
  ref: RefObject<HTMLElement | null>,
  isFast: boolean
): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    let last = performance.now();
    // scrollTop se redondea: la fracción de píxel se guarda aparte
    let pending = 0;
    const step = (now: number) => {
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      const speed = getCreditsSpeed(
        isFast ? 0 : getFocusDistance(element),
        isFast
      );
      pending += seconds * speed * element.clientHeight;
      const whole = Math.floor(pending);
      if (whole > 0) {
        element.scrollTop += whole;
        pending -= whole;
      }
      frame = requestAnimationFrame(step);
    };
    const isWaiting = element.scrollTop === 0 && !isFast;
    const timer = setTimeout(
      () => {
        last = performance.now();
        frame = requestAnimationFrame(step);
      },
      isWaiting ? START_DELAY_MS : 0
    );
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [ref, isFast]);
}
