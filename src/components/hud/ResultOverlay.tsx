import { useEffect, type ReactNode } from 'react';
import { LEVELS } from '../../core/levels';
import { findPendingLevel } from '../../core/progress';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import type { WinSummary } from '../../store/slices/runSlice';
import { formatRecordTime } from '../../utils/format';
import { Button } from '../ui/Button';
import { LevelsIcon, NextIcon, RetryIcon, StarIcon } from '../ui/icons';
import { EquationBlock } from './EquationBlock';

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
  const resetRun = useGameStore((s) => s.resetRun);

  useEffect(() => {
    // Safari no lo tiene, y sin un gesto reciente se ignora
    if ('vibrate' in navigator) navigator.vibrate([80, 40, 120]);
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-center veil justify-center p-2 sm:p-4 short:p-2">
      <div className="retro-box defeat-shake flex max-h-full w-full max-w-md flex-col p-3.5 text-center sm:p-6 short:max-w-lg short:p-3">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <p className="text-[10px] font-bold tracking-[0.26em] text-red-400 uppercase sm:text-xs [@media(max-height:340px)]:hidden">
            ¡CAMINO FALLIDO!
          </p>
          <h2 className="defeat-title mt-0.5 text-3xl font-black uppercase italic sm:mt-1 sm:text-4xl short:mt-0 short:text-2xl">
            ¡DERROTA!
          </h2>
          <p className="mt-0.5 text-[10px] font-bold tracking-wider text-amber-300 uppercase sm:mt-1 sm:text-xs short:mt-0">
            FASE {String(level.number).padStart(2, '0')} · {level.name}
          </p>

          <EquationBlock result="failed" />

          <div className="grid grid-cols-3 gap-2 border-y border-amber-800/70 py-2 sm:py-3.5 short:py-1.5">
            <Stat label="INTENTOS" isCompact>
              {attempts}
            </Stat>
            <Stat label="RELIQUIAS" isCompact>
              {relics}/{level.collectibles.length}
            </Stat>
            <Stat label="TIEMPO" isCompact>
              {formatRecordTime(elapsedTime)}
            </Stat>
          </div>
        </div>

        <Actions className="mt-3 sm:mt-5">
          <LevelsButton />
          <Button icon={RetryIcon} isPrimary onClick={resetRun}>
            Reintentar
          </Button>
        </Actions>
      </div>
    </div>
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
    <div className="fixed inset-0 z-40 flex items-center veil justify-center p-4 short:p-2">
      <div className="retro-box flex max-h-full w-full max-w-lg flex-col p-6 text-center short:max-w-lg short:p-3">
        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* En móvil, título y estrellas van en la misma fila */}
          <div className="short:flex short:items-center short:justify-between short:gap-4 short:px-1">
            <div className="short:text-left">
              <p className="text-xs font-bold tracking-[0.28em] text-emerald-400 uppercase short:text-[10px] [@media(max-height:340px)]:hidden">
                ¡ENHORABUENA, EXPLORADOR!
              </p>
              <h2 className="indy-title mt-1 text-4xl font-black uppercase italic short:mt-0 short:text-2xl">
                ¡FASE COMPLETA!
              </h2>
              <p className="mt-1 text-xs font-bold tracking-wider text-amber-300 uppercase short:mt-0 short:text-[10px]">
                FASE {String(level.number).padStart(2, '0')} · {level.name}
              </p>
            </div>
            <Stars earned={win.stars} />
          </div>

          {win.isNewRecord && (
            <div className="inline-block short:hidden bg-yellow-400 px-3 py-0.5 text-xs font-black tracking-widest text-[#120c08] uppercase">
              ¡NUEVO RÉCORD DE TIEMPO!
            </div>
          )}

          <EquationBlock result="won" />

          <div className="grid grid-cols-3 gap-2 border-y border-amber-800/70 py-4 short:py-1.5">
            <Stat label="PUNTOS">+{win.score}</Stat>
            <Stat label="RELIQUIAS">
              {win.relics}/{level.collectibles.length}
            </Stat>
            <Stat
              label="TIEMPO"
              badge={
                win.isNewRecord && (
                  <span className="ml-1.5 hidden bg-yellow-400 px-1 text-[#120c08] short:inline">
                    ¡RÉCORD!
                  </span>
                )
              }
            >
              {formatRecordTime(win.time)}
            </Stat>
          </div>
        </div>

        <Actions className="mt-5">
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
        </Actions>
      </div>
    </div>
  );
}

function Stat({
  label,
  badge,
  isCompact = false,
  children,
}: {
  label: string;
  badge?: ReactNode;
  /** Menos aire y letra menor en pantallas estrechas. */
  isCompact?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`border border-amber-800/60 bg-[#120c08] short:p-1 ${isCompact ? 'p-1.5 sm:p-2.5' : 'p-2.5'}`}
    >
      <div
        className={`font-bold tracking-wider text-amber-400/80 uppercase ${isCompact ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'}`}
      >
        {label}
        {badge}
      </div>
      <div
        className={`arcade-score mt-0.5 short:mt-0 short:text-lg ${isCompact ? 'text-lg sm:text-2xl' : 'text-2xl'}`}
      >
        {children}
      </div>
    </div>
  );
}

function Stars({ earned }: { earned: number }) {
  return (
    <div className="my-4 flex items-center justify-center gap-4 short:my-0 short:gap-2">
      {[1, 2, 3].map((star) => {
        const isEarned = star <= earned;
        const isMiddle = star === 2;
        return (
          <div
            key={star}
            className={`flex items-center justify-center border-2 ${
              isMiddle
                ? '-mt-4 h-16 w-16 short:mt-0 short:h-9 short:w-9'
                : 'h-14 w-14 short:h-8 short:w-8'
            } ${
              isEarned
                ? 'border-yellow-300 bg-[#3d2514] shadow-[3px_3px_0_#000]'
                : 'border-amber-900/60 bg-[#120c08] opacity-40'
            }`}
          >
            <StarIcon
              className={`${isMiddle ? 'h-9 w-9 short:h-6 short:w-6' : 'h-7 w-7 short:h-5 short:w-5'} ${
                isEarned ? 'fill-yellow-400 text-yellow-300' : 'text-amber-800'
              }`}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Botones, fuera del scroll para que siempre se vean. */
function Actions({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex shrink-0 justify-center gap-2.5 short:mt-2.5 ${className}`}
    >
      {children}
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
