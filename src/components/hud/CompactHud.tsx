import { useText } from '../../i18n';
import { evaluateSegments } from '../../core/piecewise';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { Button, IconButton } from '../ui/Button';
import { PapyrusEquation } from '../ui/PapyrusEquation';
import { MenuIcon, StopIcon, UndoIcon } from '../ui/icons';
import { RunTime } from './RunTime';
import { SideMenu } from './SideMenu';

/** HUD para móvil en horizontal: la escena ocupa todo y el resto flota encima. */
export function CompactHud() {
  const text = useText();
  const status = useGameStore((s) => s.status);
  const isPulling = useGameStore((s) => s.slingshotPull !== null);
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const canUndo = useGameStore((s) => s.segmentHistory.length > 0);
  const undoSegments = useGameStore((s) => s.undoSegments);
  const resetRun = useGameStore((s) => s.resetRun);

  const setMenuOpen = useGameStore((s) => s.setMenuOpen);

  const evaluated = evaluateSegments(segments);
  const active = evaluated[selectedSegmentIndex] ?? evaluated[0];
  const isRunning = status === 'running';

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-1.5 pr-[calc(6px+var(--safe-right))] pl-[calc(6px+var(--safe-left))]">
        {/* Rodando no: si el orbe falla, el resultado lo cerraría */}
        {!isRunning && (
          <IconButton
            label={text.hud.menu}
            isFloating
            onClick={() => setMenuOpen(true)}
          >
            <MenuIcon />
          </IconButton>
        )}

        {/* A la derecha: a la izquierda, el orbe y su botón llegan hasta arriba */}
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <StageStatus />
          {isRunning ? (
            <Button
              icon={StopIcon}
              isPrimary
              className="pointer-events-auto"
              onClick={resetRun}
            >
              {text.hud.stop}
            </Button>
          ) : (
            <IconButton
              label={text.hud.undo}
              isFloating
              isDisabled={!canUndo}
              onClick={undoSegments}
            >
              <UndoIcon />
            </IconButton>
          )}
        </div>
      </div>

      {!isRunning && !isPulling && active && <SideMenu item={active} />}
    </>
  );
}

function StageStatus() {
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const isRunning = useGameStore((s) => s.status === 'running');
  const level = useCurrentLevel();

  return (
    <div className="flex items-center gap-2 text-base">
      {!isRunning && (
        <span className="font-bold text-amber-200 [text-shadow:0_1px_3px_#000]">
          {String(level.number).padStart(2, '0')}
        </span>
      )}
      <PapyrusEquation level={level} found={collectedRelics} isLanding />
      {isRunning && (
        <span className="arcade-score">
          <RunTime />
        </span>
      )}
    </div>
  );
}
