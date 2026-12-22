import type { ReactNode } from 'react';
import { useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';
import type { Icon } from './icons';

function useClick(onClick: () => void) {
  return () => {
    playClickSound(useGameStore.getState().audioEnabled);
    onClick();
  };
}

const SIZES = {
  sm: 'h-8 px-2.5 text-[11px]',
  md: 'h-10 px-4 text-xs',
  lg: 'h-12 px-6 text-sm short:px-5',
};

/** Botón con icono y texto. `isPrimary`: la acción principal, una por pantalla. */
export function Button({
  icon: ButtonIcon,
  children,
  onClick,
  isPrimary = false,
  /** Solo para avanzar: el icono señala hacia delante. */
  isForward = false,
  isDisabled = false,
  size = 'md',
  className = '',
}: {
  icon: Icon;
  children: ReactNode;
  onClick: () => void;
  isPrimary?: boolean;
  isForward?: boolean;
  isDisabled?: boolean;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={useClick(onClick)}
      className={`flex shrink-0 cursor-pointer items-center justify-center gap-2 font-bold tracking-wider whitespace-nowrap uppercase disabled:cursor-not-allowed disabled:opacity-40 ${
        isPrimary ? 'retro-btn-primary' : 'retro-btn'
      } ${isForward ? 'flex-row-reverse' : ''} ${SIZES[size]} ${className}`}
    >
      <ButtonIcon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
      <span className="translate-y-px">{children}</span>
    </button>
  );
}

/** Botón de solo icono. `isFloating`: va suelto sobre la escena. */
export function IconButton({
  label,
  children,
  onClick,
  isSelected,
  isDisabled = false,
  isFloating = false,
  size = 'md',
  className = '',
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  isSelected?: boolean;
  isDisabled?: boolean;
  isFloating?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={isSelected}
      disabled={isDisabled}
      onClick={useClick(onClick)}
      className={`retro-btn pointer-events-auto flex shrink-0 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-40 ${
        isFloating ? 'is-floating' : ''
      } ${size === 'sm' ? 'h-8 w-8 [&>svg]:h-4 [&>svg]:w-4' : 'h-10 w-10 [&>svg]:h-5 [&>svg]:w-5'} ${className}`}
    >
      {children}
    </button>
  );
}
