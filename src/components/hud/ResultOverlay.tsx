import { useEffect, type ReactNode } from 'react';
import { LEVELS } from '../../core/levels';
import { findPendingLevel } from '../../core/progress';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import type { WinSummary } from '../../store/slices/runSlice';
import { formatRecordTime } from '../../utils/format';
import { Button } from '../ui/Button';
import { FamousEquation } from '../ui/FamousEquation';
import { LevelsIcon, NextIcon, RetryIcon } from '../ui/icons';
import { Actions, Overlay, OVERLAY_TITLE, Stat, Stats } from '../ui/Overlay';
import { Stars } from '../ui/Stars';
import { PhysicsVectors } from '../ui/PhysicsVectors';
import { PiecewiseFormula } from '../ui/PiecewiseFormula';

export function ResultOverlay() {
  const status = useGameStore((s) => s.status);
  const lastWin = useGameStore((s) => s.lastWin);

  if (status === 'failed') return <Defeat />;
  if (status === 'won' && lastWin) return <Victory win={lastWin} />;
  return null;
}

function Defeat() {
  const attempts = useGameStore((s) => s.attempts);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const failedIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const resetRun = useGameStore((s) => s.resetRun);

  useEffect(() => {
    // Safari no lo tiene, y sin un gesto reciente se ignora
    if ('vibrate' in navigator) navigator.vibrate([80, 40, 120]);
  }, []);

  return (
    <Result
      label="Derrota"
      isShaking
      title={<h2 className={`defeat-title ${OVERLAY_TITLE}`}>¡DERROTA!</h2>}
      failedIndex={failedIndex}
      stats={
        <>
          <Stat label="Intentos">{attempts}</Stat>
          <Stat label="Tiempo">{formatRecordTime(elapsedTime)}</Stat>
        </>
      }
    >
      <LevelsButton />
      <Button icon={RetryIcon} size="lg" isPrimary onClick={resetRun}>
        Reintentar
      </Button>
    </Result>
  );
}

function Victory({ win }: { win: WinSummary }) {
  const level = useCurrentLevel();
  const nextLevel = useGameStore((s) => s.nextLevel);
  const resetRun = useGameStore((s) => s.resetRun);
  const setScreen = useGameStore((s) => s.setScreen);
  const isAllDone = useGameStore(
    (s) => findPendingLevel(s.progress, LEVELS) === undefined
  );
  const showEnding =
    win.isGameCompleted || (isAllDone && level.number === LEVELS.length);

  return (
    <Result
      label="Fase completa"
      title={
        <>
          <h2 className={`indy-title ${OVERLAY_TITLE}`}>¡FASE COMPLETA!</h2>
          <Stars earned={win.stars} starClass="h-9 w-9 short:h-7 short:w-7" />
        </>
      }
      stats={
        <>
          <Stat label="Puntos">+{win.score}</Stat>
          <Stat label="Tiempo">{formatRecordTime(win.time)}</Stat>
          {win.isNewRecord && <span className="text-yellow-300">¡Récord!</span>}
        </>
      }
    >
      <Button icon={RetryIcon} size="lg" onClick={resetRun}>
        Reintentar
      </Button>
      <LevelsButton />
      <Button
        icon={NextIcon}
        size="lg"
        isPrimary
        isForward
        onClick={() => {
          if (!showEnding) return nextLevel();
          resetRun();
          setScreen('ending');
        }}
      >
        {showEnding ? 'Ver el final' : 'Siguiente'}
      </Button>
    </Result>
  );
}

/** Lo común a ganar y perder: la jugada entera. */
function Result({
  label,
  title,
  stats,
  failedIndex,
  isShaking,
  children,
}: {
  label: string;
  title: ReactNode;
  stats: ReactNode;
  failedIndex?: number | null;
  isShaking?: boolean;
  children: ReactNode;
}) {
  const level = useCurrentLevel();
  const found = useGameStore((s) => s.collectedRelics);
  const segments = useGameStore((s) => s.segments);
  const speed = useGameStore((s) => s.initialSpeed);
  const angle = useGameStore((s) => s.launchAngle);
  const gravity = useGameStore((s) => s.gravity);
  const restitution = useGameStore((s) => s.restitution);

  return (
    <Overlay
      label={label}
      isShaking={isShaking}
      actions={<Actions>{children}</Actions>}
    >
      <div className="text-center">
        <div className="flex items-center justify-center gap-5 short:gap-4">
          {title}
        </div>
        <p className="text-sm font-bold tracking-wider text-amber-300 uppercase short:text-xs">
          Fase {String(level.number).padStart(2, '0')} · {level.name}
        </p>
      </div>

      <div className="flex flex-col gap-3 text-xl font-bold short:gap-1.5 short:text-base">
        <PiecewiseFormula
          bridge={segments}
          failedIndex={failedIndex}
          hasRanges
        />
        <PhysicsVectors launch={{ speed, angle, gravity, restitution }} />
      </div>

      {/* La de los premios: con su nombre solo si está entera */}
      <p className="flex items-center gap-4 text-xs font-bold tracking-wider text-amber-300 uppercase">
        {found.every(Boolean) ? level.equation.name : 'Ecuación'}
        <FamousEquation
          equation={level.equation}
          found={found}
          className="text-2xl tracking-normal normal-case short:text-lg"
        />
      </p>

      <Stats>{stats}</Stats>
    </Overlay>
  );
}

function LevelsButton() {
  const resetRun = useGameStore((s) => s.resetRun);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  return (
    <Button
      icon={LevelsIcon}
      size="lg"
      onClick={() => {
        resetRun();
        setLevelSelectorOpen(true);
      }}
    >
      Fases
    </Button>
  );
}
