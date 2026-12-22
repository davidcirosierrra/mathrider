import {
  CircleHelp,
  Home,
  Layers,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLevelByIndex } from '../../core/levels';
import { TUTORIAL_LABELS } from '../../core/tutorial';
import { useFullscreen } from '../../hooks/useFullscreen';
import { formatRecordTime, useGameStore } from '../../store/gameStore';
import { restartTutorial } from '../../store/tutorial';
import { getTotalScore } from '../../utils/score';

export function TopBar() {
  const levels = useGameStore((s) => s.levels);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const attempts = useGameStore((s) => s.attempts);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const status = useGameStore((s) => s.status);
  const bestRecords = useGameStore((s) => s.bestRecords);
  const completedLevels = useGameStore((s) => s.completedLevels);
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const toggleAudio = useGameStore((s) => s.toggleAudio);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const fullscreen = useFullscreen();

  const level = getLevelByIndex(currentLevelIndex);
  const bestTime = bestRecords[level.id];

  const totalScore = getTotalScore(levels, completedLevels, bestRecords);

  return (
    <header className="retro-hud-bar pointer-events-auto fixed inset-x-0 top-0 z-20 flex h-10 items-center justify-between gap-3 px-2.5 text-xs uppercase md:h-12 md:px-4">
      {/* Left: Title + Stage */}
      <div className="flex min-w-0 items-center gap-2.5 md:gap-4">
        <span className="indy-title text-base font-black italic md:text-xl">
          MATHRIDER
        </span>
        <span className="hidden truncate border-l border-amber-800/70 pl-2.5 font-bold tracking-wider text-amber-200 sm:inline md:pl-3">
          FASE {String(level.number).padStart(2, '0')}/{levels.length} ·{' '}
          <span className="text-amber-400">{level.name}</span>
        </span>
      </div>

      {/* Center: Classic Arcade Numeric Counters */}
      <div className="flex shrink-0 items-center gap-3 md:gap-5">
        <div className="flex items-baseline gap-1">
          <span className="text-[10px] font-bold text-yellow-400">★</span>
          <span className="arcade-score text-sm md:text-lg">
            {collectedRelics.filter(Boolean).length}/{level.collectibles.length}
          </span>
        </div>

        <div className="flex items-baseline gap-1">
          <span className="text-[10px] font-bold text-amber-400/80">PTS</span>
          <span className="arcade-score text-sm md:text-lg">
            {String(totalScore).padStart(6, '0')}
          </span>
        </div>

        <div className="hidden items-baseline gap-1 md:flex">
          <span className="text-[10px] font-bold text-amber-400/80">INT</span>
          <span className="arcade-score text-sm md:text-lg">
            {String(attempts).padStart(2, '0')}
          </span>
        </div>

        <div className="hidden items-baseline gap-1 sm:flex">
          <span className="text-[10px] font-bold text-amber-400/80">
            {status === 'running' ? 'TIEMPO' : 'RÉCORD'}
          </span>
          <span className="arcade-score text-sm md:text-lg">
            {status === 'running'
              ? `${elapsedTime.toFixed(1)}s`
              : formatRecordTime(bestTime)}
          </span>
        </div>
      </div>

      {/* Right: Compact Retro Icon Buttons */}
      <div className="flex shrink-0 items-center gap-1 md:gap-1.5">
        <button
          type="button"
          onClick={() => setLevelSelectorOpen(true)}
          title="Seleccionar fase"
          className="retro-btn flex h-7 cursor-pointer items-center gap-1 px-2 text-[10px] font-bold md:h-8 md:gap-1.5 md:px-2.5 md:text-[11px]"
        >
          <Layers className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">FASES</span>
        </button>

        <button
          type="button"
          onClick={() => {
            resetRun();
            setScreen('home');
          }}
          title="Volver al inicio"
          className="retro-btn flex h-7 w-7 cursor-pointer items-center justify-center md:h-8 md:w-8"
        >
          <Home className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={restartTutorial}
          title={TUTORIAL_LABELS.replay}
          aria-label={TUTORIAL_LABELS.replay}
          className="retro-btn flex h-7 w-7 cursor-pointer items-center justify-center md:h-8 md:w-8"
        >
          <CircleHelp className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={toggleAudio}
          title={audioEnabled ? 'Silenciar audio' : 'Activar audio'}
          className="retro-btn flex h-7 w-7 cursor-pointer items-center justify-center md:h-8 md:w-8"
        >
          {audioEnabled ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
        </button>

        {fullscreen.available && (
          <button
            type="button"
            onClick={() => void fullscreen.toggle()}
            title={
              fullscreen.isFullscreen
                ? 'Salir de pantalla completa'
                : 'Pantalla completa'
            }
            className="retro-btn flex h-7 w-7 cursor-pointer items-center justify-center md:h-8 md:w-8"
          >
            {fullscreen.isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>
    </header>
  );
}
