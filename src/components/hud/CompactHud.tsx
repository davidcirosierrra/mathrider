import { useMemo, useState, type ReactNode } from 'react';
import {
  Hand,
  Home,
  Layers,
  Maximize2,
  Menu,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getLevelByIndex } from '../../core/levels';
import {
  buildEvaluatedSegments,
  formatSegmentFormula,
  SEGMENT_META,
  type EvaluatedSegment,
} from '../../core/piecewise';
import { useFullscreen } from '../../hooks/useFullscreen';
import { formatRecordTime, useGameStore } from '../../store/gameStore';
import { getTotalScore } from '../../utils/score';
import { playClickSound } from '../../utils/sound';
import { GestureHints } from './GestureHints';
import {
  CompactSlider,
  CustomExprInput,
  KindButtons,
  SegmentSliders,
} from './SegmentControls';

const HINTS_KEY = 'mathrider-gestures-seen';

function hintsSeen(): boolean {
  try {
    return window.localStorage.getItem(HINTS_KEY) === '1';
  } catch {
    return false;
  }
}

function markHintsSeen() {
  try {
    window.localStorage.setItem(HINTS_KEY, '1');
  } catch {
    // Sin almacenamiento (modo privado): se volverán a mostrar
  }
}

/** HUD para móvil en horizontal: la escena ocupa todo y el resto flota encima. */
export function CompactHud() {
  const status = useGameStore((s) => s.status);
  const isPulling = useGameStore((s) => s.slingshotPull !== null);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const canUndo = useGameStore((s) => s.segmentHistory.length > 0);
  const undoSegments = useGameStore((s) => s.undoSegments);
  const resetRun = useGameStore((s) => s.resetRun);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showHints, setShowHints] = useState(() => !hintsSeen());

  const evaluated = useMemo(() => buildEvaluatedSegments(segments), [segments]);
  const active = evaluated[selectedSegmentIndex] ?? evaluated[0];
  const isRunning = status === 'running';

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-1.5">
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Menú"
            aria-expanded={menuOpen}
            onClick={() => {
              playClickSound(audioEnabled);
              setMenuOpen(true);
            }}
            className="retro-btn pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center"
          >
            <Menu className="h-5 w-5" />
          </button>
          <StageStatus />
        </div>

        {!isRunning && active && (
          <FormulaReadout items={evaluated} active={active} />
        )}

        {isRunning ? (
          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              resetRun();
            }}
            className="retro-btn-primary pointer-events-auto flex h-10 shrink-0 cursor-pointer items-center gap-1.5 px-3 text-xs font-black tracking-wider uppercase"
          >
            <RotateCcw className="h-4 w-4" /> PARAR
          </button>
        ) : (
          <button
            type="button"
            aria-label="Deshacer"
            disabled={!canUndo}
            onClick={() => {
              playClickSound(audioEnabled);
              undoSegments();
            }}
            className="retro-btn pointer-events-auto flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center disabled:opacity-40"
          >
            <Undo2 className="h-5 w-5" />
          </button>
        )}
      </div>

      {!isRunning && !isPulling && active && <SegmentStrip item={active} />}

      {menuOpen && (
        <GameMenu
          onClose={() => setMenuOpen(false)}
          onShowHints={() => {
            setMenuOpen(false);
            setShowHints(true);
          }}
        />
      )}

      {showHints && (
        <GestureHints
          onClose={() => {
            markHintsSeen();
            setShowHints(false);
          }}
        />
      )}
    </>
  );
}

function StageStatus() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const isRunning = useGameStore((s) => s.status === 'running');
  const level = getLevelByIndex(currentLevelIndex);

  return (
    <div className="flex items-baseline gap-2 text-base">
      {!isRunning && (
        <span className="font-bold text-amber-200 [text-shadow:0_1px_3px_#000]">
          {String(level.number).padStart(2, '0')}
        </span>
      )}
      <span className="arcade-score">
        ★ {collectedRelics.filter(Boolean).length}/{level.collectibles.length}
      </span>
      {isRunning && (
        <span className="arcade-score">{elapsedTime.toFixed(1)}s</span>
      )}
    </div>
  );
}

/** Fórmula del tramo elegido; al tocarla se despliegan todas. */
function FormulaReadout({
  items,
  active,
}: {
  items: EvaluatedSegment[];
  active: EvaluatedSegment;
}) {
  const [expanded, setExpanded] = useState(false);
  const selectSegment = useGameStore((s) => s.selectSegment);
  const visible = expanded ? items : [active];

  return (
    <div
      className="pointer-events-auto flex min-w-0 flex-col items-stretch border border-amber-700/50 bg-black/45"
      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
    >
      {visible.map((item) => (
        <button
          key={item.segment.id}
          type="button"
          aria-expanded={expanded}
          onClick={() => {
            selectSegment(item.index);
            setExpanded((prev) => !prev);
          }}
          className={`flex min-h-8 cursor-pointer items-center gap-2 px-2.5 text-left text-sm font-bold italic ${
            item.index === active.index ? 'text-cyan-200' : 'text-amber-100/75'
          }`}
        >
          <span className="shrink-0 text-xs text-amber-300/80">
            f<sub>{item.index + 1}</sub>(x) =
          </span>
          <span className="truncate">
            {formatSegmentFormula(item.segment, item.anchorY)}
          </span>
          {expanded && (
            <span className="ml-auto shrink-0 text-[11px] font-normal not-italic opacity-80">
              x ∈ [{item.segment.xStart.toFixed(1)},{' '}
              {item.segment.xEnd.toFixed(1)}]
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function SegmentStrip({ item }: { item: EvaluatedSegment }) {
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const equationError = useGameStore((s) => s.equationError);
  const setSegmentParam = useGameStore((s) => s.setSegmentParam);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const { segment, index } = item;
  const { sliders } = SEGMENT_META[segment.kind];
  // `b` (frecuencia, inclinación, suavidad) no tiene gesto; la recta solo tiene `a`
  const mainSlider = sliders.find((spec) => spec.key === 'b') ?? sliders[0];

  return (
    <footer className="retro-box fixed inset-x-1.5 bottom-1 z-20">
      {equationError && (
        <p className="px-2 pt-1 text-[11px] font-bold text-red-400">
          {equationError}
        </p>
      )}

      {adjustOpen && segment.kind !== 'gap' && (
        <div className="border-b border-amber-800/70 px-3 pt-1.5 pb-2.5">
          <SegmentSliders item={item} />
        </div>
      )}

      <div className="flex h-11 items-center gap-2 px-1.5">
        <KindButtons
          item={item}
          className={`min-w-0 overflow-x-auto ${
            segment.kind === 'custom' ? 'max-w-[55%]' : ''
          }`}
          buttonClassName="h-8 px-2"
        />

        {segment.kind === 'custom' ? (
          <CustomExprInput item={item} />
        ) : (
          mainSlider &&
          !adjustOpen && (
            <div className="ml-auto flex w-52 min-w-[130px] shrink">
              <CompactSlider
                label={mainSlider.label}
                value={segment[mainSlider.key]}
                min={mainSlider.min}
                max={mainSlider.max}
                step={mainSlider.step}
                decimals={mainSlider.decimals}
                onChange={(v) => setSegmentParam(index, mainSlider.key, v)}
              />
            </div>
          )
        )}

        {segment.kind === 'gap' ? (
          <p className="ml-auto truncate pr-1 text-[11px] text-amber-200/80">
            Hueco para saltar
          </p>
        ) : (
          <button
            type="button"
            aria-label="Ajustar con sliders"
            aria-expanded={adjustOpen}
            onClick={() => {
              playClickSound(audioEnabled);
              setAdjustOpen((prev) => !prev);
            }}
            className={`retro-btn flex h-8 shrink-0 cursor-pointer items-center gap-1.5 px-2.5 text-[10px] font-bold uppercase ${
              adjustOpen ? 'ml-auto' : ''
            }`}
          >
            {adjustOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <SlidersHorizontal className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {adjustOpen ? 'CERRAR' : 'AJUSTAR'}
            </span>
          </button>
        )}
      </div>
    </footer>
  );
}

function GameMenu({
  onClose,
  onShowHints,
}: {
  onClose: () => void;
  onShowHints: () => void;
}) {
  const levels = useGameStore((s) => s.levels);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const attempts = useGameStore((s) => s.attempts);
  const bestRecords = useGameStore((s) => s.bestRecords);
  const completedLevels = useGameStore((s) => s.completedLevels);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const toggleAudio = useGameStore((s) => s.toggleAudio);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const fullscreen = useFullscreen();

  const level = getLevelByIndex(currentLevelIndex);
  const stats: [string, string | number][] = [
    ['PUNTOS', getTotalScore(levels, completedLevels, bestRecords)],
    ['INTENTOS', attempts],
    ['RÉCORD', formatRecordTime(bestRecords[level.id])],
  ];

  return (
    <div className="fixed inset-0 z-30 bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menú"
        onClick={(e) => e.stopPropagation()}
        className="retro-box absolute top-1.5 left-1.5 flex max-h-[calc(100dvh-12px)] w-80 max-w-[calc(100vw-12px)] flex-col gap-2 overflow-y-auto p-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-xs font-bold text-amber-200 uppercase">
            FASE {String(level.number).padStart(2, '0')}/{levels.length} ·{' '}
            <span className="text-amber-400">{level.name}</span>
          </p>
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={onClose}
            className="retro-btn flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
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

        <div className="grid grid-cols-2 gap-2">
          <MenuButton
            icon={<Layers className="h-4 w-4" />}
            label="Fases"
            onClick={() => {
              onClose();
              setLevelSelectorOpen(true);
            }}
          />
          <MenuButton
            icon={<Home className="h-4 w-4" />}
            label="Inicio"
            onClick={() => {
              resetRun();
              setScreen('home');
            }}
          />
          <MenuButton
            icon={
              audioEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )
            }
            label={audioEnabled ? 'Sonido: sí' : 'Sonido: no'}
            onClick={toggleAudio}
          />
          <MenuButton
            icon={<Hand className="h-4 w-4" />}
            label="Gestos"
            onClick={onShowHints}
          />
          {fullscreen.available && (
            <MenuButton
              icon={
                fullscreen.isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )
              }
              label={fullscreen.isFullscreen ? 'Ventana' : 'Pantalla completa'}
              className="col-span-2"
              onClick={() => void fullscreen.toggle()}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function MenuButton({
  icon,
  label,
  className = '',
  onClick,
}: {
  icon: ReactNode;
  label: string;
  className?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`retro-btn flex h-10 cursor-pointer items-center justify-center gap-2 px-2 text-[11px] font-bold uppercase ${className}`}
    >
      {icon}
      {label}
    </button>
  );
}
