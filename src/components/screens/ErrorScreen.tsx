import { Component, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { WORLDS } from '../../core/levels';
import { useText } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { Button } from '../ui/Button';
import { HomeIcon, RetryIcon } from '../ui/icons';

/** En vez de quedarse en negro: qué pasa y cómo salir. */
export function ErrorScreen({
  reason,
  onHome,
}: {
  reason: 'crash' | 'noWebgl' | 'contextLost';
  /** Sin él, solo queda recargar. */
  onHome?: () => void;
}) {
  const text = useText();
  // Fuera de la escena: dentro, los botones de la partida quedarían encima
  return createPortal(
    <div
      role="alert"
      className="over-image fixed inset-0 z-90 flex flex-col items-center justify-center gap-5 bg-[#120c08] p-6 text-center text-[#f5e6c8] short:gap-3"
    >
      <img
        src={WORLDS['chaos-ruins'].background}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="home-veil absolute inset-0" />
      <h2 className="indy-title relative text-5xl leading-tight font-black uppercase italic short:text-4xl">
        {text.failure.title}
      </h2>
      <p className="relative max-w-xl text-base text-balance text-amber-50">
        {text.failure[reason]}
      </p>
      <div className="relative flex flex-wrap justify-center gap-2.5">
        {onHome && (
          <Button icon={HomeIcon} size="lg" onClick={onHome}>
            {text.common.home}
          </Button>
        )}
        <Button
          icon={RetryIcon}
          size="lg"
          isPrimary
          onClick={() => window.location.reload()}
        >
          {text.failure.reload}
        </Button>
      </div>
    </div>,
    document.body
  );
}

/** React solo deja atrapar errores de pintado con una clase. */
export class ErrorBoundary extends Component<
  { children: ReactNode; hasHome?: boolean },
  { hasFailed: boolean }
> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override render() {
    if (!this.state.hasFailed) return this.props.children;
    const goHome = () => {
      const { resetRun, setScreen } = useGameStore.getState();
      resetRun();
      setScreen('home');
    };
    return (
      <ErrorScreen
        reason="crash"
        onHome={this.props.hasHome ? goHome : undefined}
      />
    );
  }
}
