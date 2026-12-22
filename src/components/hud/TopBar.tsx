import { getLevelByIndex } from '../../core/levels';
import { TUTORIAL_LABELS } from '../../core/tutorial';
import { useFullscreen } from '../../hooks/useFullscreen';
import { formatRecordTime, useGameStore } from '../../store/gameStore';
import { restartTutorial } from '../../store/tutorial';
import { getTotalScore } from '../../utils/score';
import { Button, IconButton } from '../ui/Button';
import {
  FullscreenIcon,
  HelpIcon,
  HomeIcon,
  LevelsIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
  WindowIcon,
} from '../ui/icons';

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
    <header className="retro-hud-bar pointer-events-auto fixed inset-x-0 top-0 z-20 flex h-12 items-center justify-between gap-3 px-2.5 text-xs uppercase md:px-4">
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
          <StarIcon className="h-3.5 w-3.5 self-center fill-yellow-400 text-yellow-400" />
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
        <Button
          icon={LevelsIcon}
          size="sm"
          onClick={() => setLevelSelectorOpen(true)}
        >
          Fases
        </Button>
        <IconButton
          label="Volver al inicio"
          size="sm"
          onClick={() => {
            resetRun();
            setScreen('home');
          }}
        >
          <HomeIcon />
        </IconButton>
        <IconButton
          label={TUTORIAL_LABELS.replay}
          size="sm"
          onClick={restartTutorial}
        >
          <HelpIcon />
        </IconButton>
        <IconButton
          label={audioEnabled ? 'Silenciar audio' : 'Activar audio'}
          size="sm"
          onClick={toggleAudio}
        >
          {audioEnabled ? <SoundOnIcon /> : <SoundOffIcon />}
        </IconButton>
        {fullscreen.available && (
          <IconButton
            label={
              fullscreen.isFullscreen
                ? 'Salir de pantalla completa'
                : 'Pantalla completa'
            }
            size="sm"
            onClick={() => void fullscreen.toggle()}
          >
            {fullscreen.isFullscreen ? <WindowIcon /> : <FullscreenIcon />}
          </IconButton>
        )}
      </div>
    </header>
  );
}
