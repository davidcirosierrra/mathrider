import { Star } from 'lucide-react';
import { getLevelByIndex } from '../../core/levels';
import { formatRecordTime, useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';

export function ResultOverlay() {
  const status = useGameStore((s) => s.status);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const levels = useGameStore((s) => s.levels);
  const lastWinTime = useGameStore((s) => s.lastWinTime);
  const lastWinScore = useGameStore((s) => s.lastWinScore);
  const lastWinStars = useGameStore((s) => s.lastWinStars);
  const lastWinRelics = useGameStore((s) => s.lastWinRelics);
  const isNewRecord = useGameStore((s) => s.isNewRecord);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const nextLevel = useGameStore((s) => s.nextLevel);
  const resetRun = useGameStore((s) => s.resetRun);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);

  if (status !== 'won' && status !== 'failed') return null;

  const level = getLevelByIndex(currentLevelIndex);
  const isLastLevel = currentLevelIndex === levels.length - 1;

  if (status === 'failed') {
    return (
      <div className="pointer-events-auto fixed top-16 left-1/2 z-30 -translate-x-1/2">
        <div className="retro-box flex items-center gap-4 px-5 py-3">
          <div className="text-xs font-bold uppercase text-amber-100">
            <span className="text-red-400">¡CAÍDA! </span>
            Ajusta <span className="text-yellow-300">f(x)</span> y vuelve a intentarlo.
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              resetRun();
            }}
            className="retro-btn-primary cursor-pointer px-3 py-1.5 text-xs font-black uppercase"
          >
            ↺ REINICIAR
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="retro-box w-full max-w-md p-6 text-center">
        {/* Header Banner */}
        <p className="text-xs font-bold tracking-[0.28em] text-emerald-400 uppercase">
          ¡ENHORABUENA, EXPLORADOR!
        </p>
        <h2 className="indy-title mt-1 text-4xl font-black uppercase italic">
          ¡FASE COMPLETA!
        </h2>
        <p className="mt-1 text-xs font-bold tracking-wider text-amber-300 uppercase">
          FASE {String(level.number).padStart(2, '0')} · {level.name}
        </p>

        {/* Angry Birds-style 3 Stars */}
        <div className="my-5 flex items-center justify-center gap-4">
          {[1, 2, 3].map((starIdx) => {
            const earned = starIdx <= lastWinStars;
            return (
              <div
                key={starIdx}
                className={`flex h-14 w-14 items-center justify-center border-2 ${
                  starIdx === 2 ? '-mt-4 h-16 w-16' : ''
                } ${
                  earned
                    ? 'border-yellow-300 bg-[#3d2514] shadow-[3px_3px_0_#000]'
                    : 'border-amber-900/60 bg-[#120c08] opacity-40'
                }`}
              >
                <Star
                  className={`${starIdx === 2 ? 'h-9 w-9' : 'h-7 w-7'} ${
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
          <div className="mb-4 inline-block bg-yellow-400 px-3 py-0.5 text-xs font-black tracking-widest text-[#120c08] uppercase">
            ★ ¡NUEVO RÉCORD DE TIEMPO! ★
          </div>
        )}

        {/* Score, Attempts & Time Breakdown */}
        <div className="grid grid-cols-3 gap-2 border-y border-amber-800/70 py-4">
          <div className="bg-[#120c08] p-2.5 border border-amber-800/60">
            <div className="text-[10px] font-bold tracking-wider text-amber-400/80 uppercase">
              PUNTOS
            </div>
            <div className="arcade-score mt-0.5 text-2xl">
              +{lastWinScore}
            </div>
          </div>

          <div className="bg-[#120c08] p-2.5 border border-amber-800/60">
            <div className="text-[10px] font-bold tracking-wider text-amber-400/80 uppercase">
              RELIQUIAS
            </div>
            <div className="arcade-score mt-0.5 text-2xl">
              {lastWinRelics}/{level.collectibles.length}
            </div>
          </div>

          <div className="bg-[#120c08] p-2.5 border border-amber-800/60">
            <div className="text-[10px] font-bold tracking-wider text-amber-400/80 uppercase">
              TIEMPO
            </div>
            <div className="arcade-score mt-0.5 text-2xl">
              {formatRecordTime(lastWinTime ?? undefined)}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              resetRun();
            }}
            className="retro-btn cursor-pointer px-4 py-2.5 text-xs font-bold tracking-wider uppercase"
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
            className="retro-btn cursor-pointer px-4 py-2.5 text-xs font-bold tracking-wider uppercase"
          >
            FASES
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              nextLevel();
            }}
            className="retro-btn-primary cursor-pointer px-5 py-2.5 text-xs font-black tracking-wider uppercase"
          >
            {isLastLevel ? 'FASE 01 ▶' : 'SIGUIENTE ▶'}
          </button>
        </div>
      </div>
    </div>
  );
}
