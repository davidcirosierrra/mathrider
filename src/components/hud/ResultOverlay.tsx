import { useEffect, type ReactNode } from 'react';
import { LEVELS } from '../../core/levels';
import { findPendingLevel } from '../../core/progress';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import type { WinSummary } from '../../store/slices/runSlice';
import { formatRecordTime } from '../../utils/format';
import { Button } from '../ui/Button';
import { LevelsIcon, NextIcon, RetryIcon, StarIcon } from '../ui/icons';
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
  const level = useCurrentLevel();
  const attempts = useGameStore((s) => s.attempts);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const relics = useGameStore((s) => s.collectedRelics.filter(Boolean).length);
  const failedIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const resetRun = useGameStore((s) => s.resetRun);

  useEffect(() => {
    // Safari no lo tiene, y sin un gesto reciente se ignora
    if ('vibrate' in navigator) navigator.vibrate([80, 40, 120]);
  }, []);

  return (
    <Result
      isShaking
      title={<h2 className={`defeat-title ${TITLE}`}>¡DERROTA!</h2>}
      failedIndex={failedIndex}
      stats={
        <>
          <Stat label="Intentos">{attempts}</Stat>
          <Stat label="Reliquias">
            {relics}/{level.collectibles.length}
          </Stat>
          <Stat label="Tiempo">{formatRecordTime(elapsedTime)}</Stat>
        </>
      }
    >
      <LevelsButton />
      <Button icon={RetryIcon} isPrimary onClick={resetRun}>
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
      title={
        <>
          <h2 className={`indy-title ${TITLE}`}>¡FASE COMPLETA!</h2>
          <Stars earned={win.stars} />
        </>
      }
      stats={
        <>
          <Stat label="Puntos">+{win.score}</Stat>
          <Stat label="Reliquias">
            {win.relics}/{level.collectibles.length}
          </Stat>
          <Stat label="Tiempo">{formatRecordTime(win.time)}</Stat>
          {win.isNewRecord && <span className="text-yellow-300">¡Récord!</span>}
        </>
      }
    >
      <Button icon={RetryIcon} onClick={resetRun}>
        Repetir
      </Button>
      <LevelsButton />
      <Button
        icon={NextIcon}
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

const TITLE =
  'text-6xl leading-tight font-black uppercase italic short:text-4xl short:leading-tight';

/** Lo común a ganar y perder: la jugada entera, suelta sobre la escena. */
function Result({
  title,
  stats,
  failedIndex,
  isShaking = false,
  children,
}: {
  title: ReactNode;
  stats: ReactNode;
  failedIndex?: number | null;
  isShaking?: boolean;
  /** Botones, fuera del scroll para que siempre se vean. */
  children: ReactNode;
}) {
  const level = useCurrentLevel();
  const segments = useGameStore((s) => s.segments);
  const speed = useGameStore((s) => s.initialSpeed);
  const angle = useGameStore((s) => s.launchAngle);
  const gravity = useGameStore((s) => s.gravity);
  const restitution = useGameStore((s) => s.restitution);

  return (
    <div className="veil home-enter fixed inset-0 z-40 pr-[calc(16px+var(--safe-right))] pl-[calc(16px+var(--safe-left))]">
      <div
        className={`over-image flex h-full flex-col items-center justify-center gap-7 py-4 short:gap-3 short:py-2 ${isShaking ? 'defeat-shake' : ''}`}
      >
        <div className="flex min-h-0 max-w-full flex-col items-center gap-6 overflow-y-auto p-1 short:gap-2.5">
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

          <div className="flex flex-wrap items-baseline justify-center gap-x-7 text-xs font-bold tracking-wider uppercase short:gap-x-5">
            {stats}
          </div>
        </div>

        <div className="flex shrink-0 justify-center gap-2.5">{children}</div>
      </div>
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p>
      <span className="text-amber-300">{label} </span>
      <span className="arcade-score text-2xl short:text-xl">{children}</span>
    </p>
  );
}

function Stars({ earned }: { earned: number }) {
  return (
    <div
      className="flex gap-1"
      role="img"
      aria-label={`${earned} de 3 estrellas`}
    >
      {[1, 2, 3].map((star) => (
        <StarIcon
          key={star}
          aria-hidden="true"
          className={`h-9 w-9 drop-shadow-[0_2px_2px_#000] short:h-7 short:w-7 ${
            star <= earned
              ? 'fill-yellow-400 text-yellow-400'
              : 'fill-black/60 text-amber-700'
          }`}
        />
      ))}
    </div>
  );
}

function LevelsButton() {
  const resetRun = useGameStore((s) => s.resetRun);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  return (
    <Button
      icon={LevelsIcon}
      onClick={() => {
        resetRun();
        setLevelSelectorOpen(true);
      }}
    >
      Fases
    </Button>
  );
}
