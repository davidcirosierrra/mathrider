import type { ReactNode } from 'react';

/** Título de los diálogos; el color lo pone `indy-title` o `defeat-title`. */
export const OVERLAY_TITLE =
  'text-6xl leading-tight font-black uppercase italic short:text-4xl short:leading-tight';

/** Diálogo sin recuadro: el contenido, suelto sobre la escena oscurecida. */
export function Overlay({
  label,
  isShaking = false,
  actions,
  children,
}: {
  label: string;
  isShaking?: boolean;
  /** Botones, fuera del scroll para que siempre se vean. */
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="veil home-enter fixed inset-0 z-40 pr-[calc(16px+var(--safe-right))] pl-[calc(16px+var(--safe-left))]"
    >
      <div
        className={`over-image flex h-full flex-col items-center justify-center gap-7 py-4 short:gap-3 short:py-2 ${isShaking ? 'defeat-shake' : ''}`}
      >
        <div className="flex min-h-0 max-w-full flex-col items-center gap-6 overflow-y-auto p-1 short:gap-2.5">
          {children}
        </div>
        {actions}
      </div>
    </div>
  );
}

/** Fila de botones de un diálogo. */
export function Actions({ children }: { children: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-wrap justify-center gap-2.5">
      {children}
    </div>
  );
}

/** Datos en una línea, como el marcador de la portada. */
export function Stats({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-center gap-x-7 text-xs font-bold tracking-wider uppercase short:gap-x-5">
      {children}
    </div>
  );
}

export function Stat({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <p>
      <span className="text-amber-300">{label} </span>
      <span className="arcade-score text-2xl short:text-xl">{children}</span>
    </p>
  );
}
