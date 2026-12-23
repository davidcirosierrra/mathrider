import { useEffect, type RefObject } from 'react';

const PX_PER_SECOND = 42;
const FAST_FACTOR = 6;
/** Lo que se queda quieta la felicitación; acelerar también se lo salta. */
const START_DELAY_MS = 5000;

/**
 * Sube el contenido solo, como unos créditos. Se puede arrastrar mientras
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
      pending += seconds * PX_PER_SECOND * (isFast ? FAST_FACTOR : 1);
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
