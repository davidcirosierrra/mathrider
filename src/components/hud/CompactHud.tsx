import { useState } from 'react';
import { LEVELS } from '../../core/levels';
import { evaluateSegments } from '../../core/piecewise';
import { TUTORIAL_LABELS } from '../../core/tutorial';
import { useFullscreen } from '../../hooks/useFullscreen';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { restartTutorial } from '../../store/tutorial';
import { getTotalScore } from '../../core/progress';
import { Button, IconButton } from '../ui/Button';
import {
  CloseIcon,
  FullscreenIcon,
  HelpIcon,
  HomeIcon,
  LevelsIcon,
  MenuIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
  StopIcon,
  UndoIcon,
  WindowIcon,
} from '../ui/icons';
import { RunTime } from './RunTime';
import { SideMenu } from './SideMenu';

/** HUD para móvil en horizontal: la escena ocupa todo y el resto flota encima. */
export function CompactHud() {
  const status = useGameStore((s) => s.status);
  const isPulling = useGameStore((s) => s.slingshotPull !== null);
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const canUndo = useGameStore((s) => s.segmentHistory.length > 0);
  const undoSegments = useGameStore((s) => s.undoSegments);
  const resetRun = useGameStore((s) => s.resetRun);

  const [menuOpen, setMenuOpen] = useState(false);

  const evaluated = evaluateSegments(segments);
  const active = evaluated[selectedSegmentIndex] ?? evaluated[0];
  const isRunning = status === 'running';

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-1.5 pr-[calc(6px+var(--safe-right))] pl-[calc(6px+var(--safe-left))]">
        <div className="flex shrink-0 items-center gap-2">
          <IconButton label="Menú" isFloating onClick={() => setMenuOpen(true)}>
            <MenuIcon />
          </IconButton>
          <StageStatus />
        </div>

        {isRunning ? (
          <Button
            icon={StopIcon}
            isPrimary
            className="pointer-events-auto"
            onClick={resetRun}
          >
            Parar
          </Button>
        ) : (
          <IconButton
            label="Deshacer"
            isFloating
            isDisabled={!canUndo}
            onClick={undoSegments}
          >
            <UndoIcon />
          </IconButton>
        )}
      </div>

      {!isRunning && !isPulling && active && <SideMenu item={active} />}

      {menuOpen && <GameMenu onClose={() => setMenuOpen(false)} />}
    </>
  );
}

function StageStatus() {
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const isRunning = useGameStore((s) => s.status === 'running');
  const isRingOpen = useGameStore((s) => s.physicsOpen);
  const level = useCurrentLevel();

  // El aro del rebote sube hasta aquí
  if (isRingOpen) return null;

  return (
    <div className="flex items-center gap-2 text-base">
      {!isRunning && (
        <span className="font-bold text-amber-200 [text-shadow:0_1px_3px_#000]">
          {String(level.number).padStart(2, '0')}
        </span>
      )}
      <StarIcon className="h-4 w-4 fill-yellow-400 text-yellow-400" />
      <span className="arcade-score">
        {collectedRelics.filter(Boolean).length}/{level.collectibles.length}
      </span>
      {isRunning && (
        <span className="arcade-score">
          <RunTime />
        </span>
      )}
    </div>
  );
}

function GameMenu({ onClose }: { onClose: () => void }) {
  const attempts = useGameStore((s) => s.attempts);
  const progress = useGameStore((s) => s.progress);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const toggleAudio = useGameStore((s) => s.toggleAudio);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const fullscreen = useFullscreen();

  const level = useCurrentLevel();
  const stats: [string, string | number][] = [
    ['PUNTOS', getTotalScore(progress)],
    ['INTENTOS', attempts],
    ['RÉCORD', formatRecordTime(progress[level.id]?.time)],
  ];

  return (
    <div className="fixed inset-0 veil z-30" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menú"
        onClick={(e) => e.stopPropagation()}
        className="retro-box absolute top-1.5 left-[calc(6px+var(--safe-left))] flex max-h-[calc(100dvh-12px)] w-80 max-w-[calc(100vw-12px)] flex-col gap-2 overflow-y-auto p-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-xs font-bold text-amber-200 uppercase">
            FASE {String(level.number).padStart(2, '0')}/{LEVELS.length} ·{' '}
            <span className="text-amber-400">{level.name}</span>
          </p>
          <IconButton label="Cerrar menú" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center">
          {stats.map(([label, value]) => (
            <div
              key={label}
              className="border border-amber-800/60 bg-[#120c08] p-1"
            >
              <div className="text-[9px] font-bold text-amber-400/80">
                {label}
              </div>
              <div className="arcade-score text-base">{value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 [&>button]:px-2">
          <Button
            icon={LevelsIcon}
            onClick={() => {
              onClose();
              setLevelSelectorOpen(true);
            }}
          >
            Fases
          </Button>
          <Button
            icon={HomeIcon}
            onClick={() => {
              resetRun();
              setScreen('home');
            }}
          >
            Inicio
          </Button>
          <Button
            icon={audioEnabled ? SoundOnIcon : SoundOffIcon}
            onClick={toggleAudio}
          >
            {audioEnabled ? 'Sonido: sí' : 'Sonido: no'}
          </Button>
          <Button
            icon={HelpIcon}
            onClick={() => {
              onClose();
              restartTutorial();
            }}
          >
            {TUTORIAL_LABELS.replay}
          </Button>
          {fullscreen.available && (
            <Button
              icon={fullscreen.isFullscreen ? WindowIcon : FullscreenIcon}
              onClick={() => void fullscreen.toggle()}
            >
              {fullscreen.isFullscreen ? 'Ventana' : 'Pantalla'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
