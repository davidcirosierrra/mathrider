import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useEditFeedback } from '../../store/editFeedback';

/** Lo que espera quieta tras el último cambio, para no bailar al editar. */
const SETTLE_MS = 300;

/**
 * Centra su contenido en `className`, que es el ancho disponible, y lo encoge
 * si no cabe. Mientras se edita, el borde izquierdo no se mueve: se vuelve a
 * centrar al levantar el dedo.
 */
export function CentredFormula({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);

  const centre = () => {
    const area = areaRef.current;
    const block = blockRef.current;
    if (!area || !block) return;
    const width = block.offsetWidth;
    const scale = Math.min(1, area.clientWidth / width);
    block.style.transform = `translateX(${(-width * scale) / 2}px) scale(${scale})`;
  };

  // Antes de pintar: al aparecer ya sale centrada
  useLayoutEffect(centre, []);

  useEffect(() => {
    let timer = 0;
    const settle = () => {
      window.clearTimeout(timer);
      if (useEditFeedback.getState().isTouching) return;
      timer = window.setTimeout(centre, SETTLE_MS);
    };
    const observer = new ResizeObserver(settle);
    observer.observe(areaRef.current!);
    observer.observe(blockRef.current!);
    const unsubscribe = useEditFeedback.subscribe((state, previous) => {
      if (state.isTouching !== previous.isTouching) settle();
    });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      unsubscribe();
    };
  }, []);

  return (
    <div
      ref={areaRef}
      className={`pointer-events-none select-none ${className}`}
    >
      <div
        ref={blockRef}
        className="relative left-1/2 flex w-max origin-bottom-left items-center gap-2 transition-transform duration-200 motion-reduce:transition-none md:gap-3"
        style={{ fontFamily: 'var(--font-math)' }}
      >
        {children}
      </div>
    </div>
  );
}
