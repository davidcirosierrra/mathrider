import type { ReactNode } from 'react';
import { playClickSound } from '../../utils/sound';
import type { Icon } from './icons';

function withSound(onClick: () => void, playSound = playClickSound) {
  return () => {
    playSound();
    onClick();
  };
}

const SIZES = {
  sm: 'h-8 px-2.5 text-[11px]',
  md: 'h-10 px-4 text-xs',
  lg: 'h-12 px-6 text-sm short:px-5 short:max-sm:px-3',
};

/** Botón con texto, casi siempre con icono. `isPrimary`: la acción principal, una por pantalla. */
export function Button({
  icon: ButtonIcon,
  children,
  onClick,
  isPrimary = false,
  /** Solo para avanzar: el icono señala hacia delante. */
  isForward = false,
  isSelected,
  isDisabled = false,
  size = 'md',
  isCompact = false,
  className = '',
}: {
  icon?: Icon;
  children: ReactNode;
  onClick: () => void;
  isPrimary?: boolean;
  isForward?: boolean;
  isSelected?: boolean;
  isDisabled?: boolean;
  size?: keyof typeof SIZES;
  /** En los móviles más estrechos se queda en el icono. */
  isCompact?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      disabled={isDisabled}
      onClick={withSound(onClick)}
      className={`flex shrink-0 cursor-pointer items-center justify-center gap-2 font-bold tracking-wider whitespace-nowrap uppercase disabled:cursor-not-allowed disabled:opacity-40 ${
        isPrimary ? 'retro-btn-primary' : 'retro-btn'
      } ${isForward ? 'flex-row-reverse' : ''} ${SIZES[size]} ${className}`}
    >
      {ButtonIcon && (
        <ButtonIcon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
      )}
      <span className={`translate-y-px ${isCompact ? 'max-sm:sr-only' : ''}`}>
        {children}
      </span>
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
  playSound,
  size = 'md',
  className = '',
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  isSelected?: boolean;
  isDisabled?: boolean;
  isFloating?: boolean;
  /** Por defecto, el clic de todos los botones. */
  playSound?: () => void;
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
      onClick={withSound(onClick, playSound)}
      className={`retro-btn pointer-events-auto flex shrink-0 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-40 ${
        isFloating ? 'is-floating' : ''
      } ${size === 'sm' ? 'h-8 w-8 [&>svg]:h-4 [&>svg]:w-4' : 'h-10 w-10 [&>svg]:h-5 [&>svg]:w-5'} ${className}`}
    >
      {children}
    </button>
  );
}

/** Opción de una lista corta, solo texto: sin recuadro, la elegida en amarillo. */
export function TextButton({
  children,
  onClick,
  isSelected,
}: {
  children: ReactNode;
  onClick: () => void;
  isSelected: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={withSound(onClick)}
      className={`h-11 shrink-0 cursor-pointer font-bold tracking-wider max-sm:tracking-normal whitespace-nowrap uppercase transition-colors ${
        isSelected ? 'text-yellow-300' : 'text-amber-100/70'
      }`}
    >
      <span
        className={`border-b-2 pb-1 ${isSelected ? 'border-yellow-300' : 'border-transparent'}`}
      >
        {children}
      </span>
    </button>
  );
}
