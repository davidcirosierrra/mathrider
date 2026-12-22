import { useEffect, useMemo } from 'react';
import { Star } from 'lucide-react';
import { getLevelByIndex } from '../../core/levels';
import {
  buildEvaluatedSegments,
  formatSegmentFormula,
} from '../../core/piecewise';
import { formatRecordTime, useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';

export function ResultOverlay() {
  const status = useGameStore((s) => s.status);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const levels = useGameStore((s) => s.levels);
  const segments = useGameStore((s) => s.segments);
  const activeRunSegmentIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const attempts = useGameStore((s) => s.attempts);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const lastWinTime = useGameStore((s) => s.lastWinTime);
  const lastWinScore = useGameStore((s) => s.lastWinScore);
  const lastWinStars = useGameStore((s) => s.lastWinStars);
  const lastWinRelics = useGameStore((s) => s.lastWinRelics);
  const isNewRecord = useGameStore((s) => s.isNewRecord);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const nextLevel = useGameStore((s) => s.nextLevel);
  const resetRun = useGameStore((s) => s.resetRun);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);

  useEffect(() => {
    if (
      status === 'failed' &&
      typeof navigator !== 'undefined' &&
      'vibrate' in navigator
    ) {
      try {
        navigator.vibrate([80, 40, 120]);
      } catch {
        // Ignore browsers that block vibration without a direct gesture
      }
    }
  }, [status]);

  const evaluatedSegments = useMemo(
    () => buildEvaluatedSegments(segments),
    [segments]
  );

  if (status !== 'won' && status !== 'failed') return null;

  const level = getLevelByIndex(currentLevelIndex);
  const isLastLevel = currentLevelIndex === levels.length - 1;

  if (status === 'failed') {
    const relicsCount = collectedRelics.filter(Boolean).length;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4 short:p-2">
        <div className="retro-box defeat-shake flex max-h-full w-full max-w-md flex-col border-red-500/80 p-3.5 text-center sm:p-6 short:max-w-lg short:p-3">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <p className="text-[10px] font-bold tracking-[0.26em] text-red-400 uppercase sm:text-xs">
              ¡CAMINO FALLIDO!
            </p>
            <h2 className="defeat-title mt-0.5 text-3xl font-black uppercase italic sm:mt-1 sm:text-4xl short:mt-0 short:text-2xl">
              ¡DERROTA!
            </h2>
            <p className="mt-0.5 text-[10px] font-bold tracking-wider text-amber-300 uppercase sm:mt-1 sm:text-xs short:mt-0">
              FASE {String(level.number).padStart(2, '0')} · {level.name}
            </p>

            {/* Crossed-out equation used in this attempt */}
            <div className="relative my-2.5 border border-red-900/80 bg-[#120908] px-3 py-2 text-left sm:my-4 sm:py-3 short:my-2 short:py-1.5">
              <div className="mb-1 text-center text-[9px] font-bold tracking-[0.2em] text-red-400/90 uppercase sm:text-[10px]">
                ECUACIÓN DESCARTADA
              </div>
              <div
                className="flex items-center justify-center gap-2"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                <span className="shrink-0 text-xs font-bold italic text-red-300/75 sm:text-sm">
                  f(x) =
                </span>
                <div className="relative w-3 shrink-0 self-stretch text-red-400/65">
                  <svg
                    viewBox="0 0 18 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full"
                  >
                    <path
                      d="M 16 2 C 8 2, 8 12, 8 26 L 8 40 C 8 47, 5 50, 2 50 C 5 50, 8 53, 8 60 L 8 74 C 8 88, 8 98, 16 98"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  {evaluatedSegments.map((item) => {
                    const failedHere = activeRunSegmentIndex === item.index;
                    return (
                      <div
                        key={item.segment.id}
                        className={`flex flex-wrap items-baseline gap-x-2 text-[11px] font-bold italic line-through decoration-red-500 decoration-2 sm:text-xs ${
                          failedHere ? 'text-red-300' : 'text-amber-100/65'
                        }`}
                      >
                        <span className="whitespace-nowrap">
                          {formatSegmentFormula(item.segment, item.anchorY)}
                        </span>
                        <span className="text-[9px] font-normal not-italic opacity-75 sm:text-[10px]">
                          x ∈ [{item.segment.xStart.toFixed(1)},{' '}
                          {item.segment.xEnd.toFixed(1)}]
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Attempt breakdown */}
            <div className="grid grid-cols-3 gap-2 border-y border-amber-800/70 py-2 sm:py-3.5 short:py-2">
              <div className="border border-amber-800/60 bg-[#120c08] p-1.5 sm:p-2.5 short:p-1">
                <div className="text-[9px] font-bold tracking-wider text-amber-400/80 uppercase sm:text-[10px]">
                  INTENTOS
                </div>
                <div className="arcade-score mt-0.5 text-lg sm:text-2xl short:mt-0 short:text-lg">
                  {attempts}
                </div>
              </div>

              <div className="border border-amber-800/60 bg-[#120c08] p-1.5 sm:p-2.5 short:p-1">
                <div className="text-[9px] font-bold tracking-wider text-amber-400/80 uppercase sm:text-[10px]">
                  RELIQUIAS
                </div>
                <div className="arcade-score mt-0.5 text-lg sm:text-2xl short:mt-0 short:text-lg">
                  {relicsCount}/{level.collectibles.length}
                </div>
              </div>

              <div className="border border-amber-800/60 bg-[#120c08] p-1.5 sm:p-2.5 short:p-1">
                <div className="text-[9px] font-bold tracking-wider text-amber-400/80 uppercase sm:text-[10px]">
                  TIEMPO
                </div>
                <div className="arcade-score mt-0.5 text-lg sm:text-2xl short:mt-0 short:text-lg">
                  {formatRecordTime(elapsedTime)}
                </div>
              </div>
            </div>
          </div>

          {/* Actions: fuera del scroll para que siempre se vean */}
          <div className="mt-3 flex shrink-0 justify-center gap-2.5 sm:mt-5 short:mt-2.5">
            <button
              type="button"
              onClick={() => {
                playClickSound(audioEnabled);
                resetRun();
                setLevelSelectorOpen(true);
              }}
              className="retro-btn cursor-pointer px-4 py-2 text-xs font-bold tracking-wider uppercase sm:py-2.5"
            >
              FASES
            </button>

            <button
              type="button"
              onClick={() => {
                playClickSound(audioEnabled);
                resetRun();
              }}
              className="retro-btn-primary cursor-pointer px-5 py-2 text-xs font-black tracking-wider uppercase sm:py-2.5"
            >
              ↺ REINTENTAR
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 short:p-2">
      <div className="retro-box flex max-h-full w-full max-w-md flex-col p-6 text-center short:max-w-lg short:p-3">
        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Header Banner */}
          <p className="text-xs font-bold tracking-[0.28em] text-emerald-400 uppercase short:text-[10px]">
            ¡ENHORABUENA, EXPLORADOR!
          </p>
          <h2 className="indy-title mt-1 text-4xl font-black uppercase italic short:mt-0 short:text-2xl">
            ¡FASE COMPLETA!
          </h2>
          <p className="mt-1 text-xs font-bold tracking-wider text-amber-300 uppercase short:mt-0 short:text-[10px]">
            FASE {String(level.number).padStart(2, '0')} · {level.name}
          </p>

          {/* Angry Birds-style 3 Stars */}
          <div className="my-5 flex items-center justify-center gap-4 short:my-2 short:gap-3">
            {[1, 2, 3].map((starIdx) => {
              const earned = starIdx <= lastWinStars;
              return (
                <div
                  key={starIdx}
                  className={`flex items-center justify-center border-2 ${
                    starIdx === 2
                      ? '-mt-4 h-16 w-16 short:mt-0 short:h-12 short:w-12'
                      : 'h-14 w-14 short:h-10 short:w-10'
                  } ${
                    earned
                      ? 'border-yellow-300 bg-[#3d2514] shadow-[3px_3px_0_#000]'
                      : 'border-amber-900/60 bg-[#120c08] opacity-40'
                  }`}
                >
                  <Star
                    className={`${starIdx === 2 ? 'h-9 w-9 short:h-7 short:w-7' : 'h-7 w-7 short:h-5 short:w-5'} ${
                      earned
                        ? 'fill-yellow-400 text-yellow-300'
                        : 'text-amber-800'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {isNewRecord && (
            <div className="mb-4 inline-block short:mb-2 bg-yellow-400 px-3 py-0.5 text-xs font-black tracking-widest text-[#120c08] uppercase">
              ★ ¡NUEVO RÉCORD DE TIEMPO! ★
            </div>
          )}

          {/* Score, Attempts & Time Breakdown */}
          <div className="grid grid-cols-3 gap-2 border-y border-amber-800/70 py-4 short:py-2">
            <div className="bg-[#120c08] p-2.5 border border-amber-800/60 short:p-1">
              <div className="text-[10px] font-bold tracking-wider text-amber-400/80 uppercase">
                PUNTOS
              </div>
              <div className="arcade-score mt-0.5 text-2xl short:mt-0 short:text-lg">
                +{lastWinScore}
              </div>
            </div>

            <div className="bg-[#120c08] p-2.5 border border-amber-800/60 short:p-1">
              <div className="text-[10px] font-bold tracking-wider text-amber-400/80 uppercase">
                RELIQUIAS
              </div>
              <div className="arcade-score mt-0.5 text-2xl short:mt-0 short:text-lg">
                {lastWinRelics}/{level.collectibles.length}
              </div>
            </div>

            <div className="bg-[#120c08] p-2.5 border border-amber-800/60 short:p-1">
              <div className="text-[10px] font-bold tracking-wider text-amber-400/80 uppercase">
                TIEMPO
              </div>
              <div className="arcade-score mt-0.5 text-2xl short:mt-0 short:text-lg">
                {formatRecordTime(lastWinTime ?? undefined)}
              </div>
            </div>
          </div>
        </div>

        {/* Actions: fuera del scroll para que siempre se vean */}
        <div className="mt-5 flex shrink-0 flex-col gap-2.5 sm:flex-row sm:justify-center short:mt-2.5 short:flex-row short:justify-center">
          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              resetRun();
            }}
            className="retro-btn cursor-pointer px-4 py-2.5 text-xs short:py-2 font-bold tracking-wider uppercase"
          >
            ↺ REPETIR
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              resetRun();
              setLevelSelectorOpen(true);
            }}
            className="retro-btn cursor-pointer px-4 py-2.5 text-xs short:py-2 font-bold tracking-wider uppercase"
          >
            FASES
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              nextLevel();
            }}
            className="retro-btn-primary cursor-pointer px-5 py-2.5 text-xs short:py-2 font-black tracking-wider uppercase"
          >
            {isLastLevel ? 'FASE 01 ▶' : 'SIGUIENTE ▶'}
          </button>
        </div>
      </div>
    </div>
  );
}
