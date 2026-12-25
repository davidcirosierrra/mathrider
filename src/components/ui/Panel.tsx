import type { ReactNode } from 'react';
import { useText } from '../../i18n';
import { useCurrentLevel } from '../../store/gameStore';
import { IconButton } from './Button';
import { CloseIcon } from './icons';
import { WorldBackdrop } from './WorldBackdrop';

/** Pantalla que se abre encima de otra y se cierra con el aspa. */
export function Panel({
  title,
  onClose,
  actions,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Botones de abajo, si los lleva. */
  actions?: ReactNode;
  children: ReactNode;
}) {
  const text = useText();
  const { worldId } = useCurrentLevel();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="home-enter fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#120c08] text-[#f5e6c8]"
    >
      <WorldBackdrop worldId={worldId} fadeMs={600} />

      <header className="relative flex shrink-0 items-center justify-between pt-3 pr-[calc(16px+var(--safe-right))] pl-[calc(24px+var(--safe-left))] short:pt-1.5">
        <h2 className="indy-title text-4xl leading-normal font-black uppercase italic short:text-2xl short:leading-normal">
          {title}
        </h2>
        <IconButton label={text.common.close} isFloating onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </header>

      <div className="over-image relative flex min-h-0 flex-1 flex-col overflow-y-auto pr-[calc(24px+var(--safe-right))] pl-[calc(24px+var(--safe-left))]">
        <div className="m-auto w-full max-w-2xl py-2 short:py-0">
          {children}
        </div>
      </div>

      {actions && (
        <footer className="relative flex shrink-0 flex-wrap justify-center gap-2.5 pt-1 pb-6 short:pb-2.5">
          {actions}
        </footer>
      )}
    </div>
  );
}
