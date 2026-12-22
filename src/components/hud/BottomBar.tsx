import { useMemo, useState } from 'react';
import { getLevelByIndex } from '../../core/levels';
import {
  buildEvaluatedSegments,
  fmtSigned,
  formatSegmentFormula,
  HEIGHT_SLIDER,
  SEGMENT_META,
} from '../../core/piecewise';
import { useGameStore } from '../../store/gameStore';
import { playClickSound, playLaunchSound } from '../../utils/sound';
import { MiniFunctionPlot } from './MiniFunctionPlot';

type DockTab = 'equation' | 'physics';

function CompactSlider({
  label,
  value,
  min,
  max,
  step,
  decimals,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="min-w-[90px] flex-1 space-y-0.5 md:min-w-[120px] md:space-y-1">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase md:text-[10px]">
        <span className="truncate text-amber-200/90">{label}</span>
        <span className="ml-1 shrink-0 text-yellow-300">
          {value.toFixed(decimals)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mr-slider"
      />
    </div>
  );
}

function DualRangeSlider({
  label,
  min,
  max,
  start,
  end,
  step = 0.1,
  onStartChange,
  onEndChange,
}: {
  label: string;
  min: number;
  max: number;
  start: number;
  end: number;
  step?: number;
  onStartChange: (val: number) => void;
  onEndChange: (val: number) => void;
}) {
  const span = Math.max(0.01, max - min);
  const leftPct = Math.max(0, Math.min(100, ((start - min) / span) * 100));
  const rightPct = Math.max(0, Math.min(100, ((end - min) / span) * 100));

  return (
    <div className="min-w-[140px] flex-[1.3] space-y-0.5 md:min-w-[180px] md:space-y-1">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase md:text-[10px]">
        <span className="truncate text-amber-200/90">{label}</span>
        <span className="ml-1 shrink-0 font-mono text-yellow-300">
          [{start.toFixed(1)}, {end.toFixed(1)}]
        </span>
      </div>
      <div className="relative flex h-4 items-center">
        <div className="h-2 w-full border border-[#8c5d23] bg-[#2b1b10]" />
        <div
          className="pointer-events-none absolute h-2 bg-amber-500/80"
          style={{
            left: `${leftPct}%`,
            width: `${Math.max(0, rightPct - leftPct)}%`,
          }}
        />
        <input
          aria-label="Inicio X del tramo"
          type="range"
          min={min}
          max={max}
          step={step}
          value={start}
          onChange={(e) => onStartChange(parseFloat(e.target.value))}
          className="mr-dual-slider"
          style={{ zIndex: start > (min + max) / 2 ? 4 : 3 }}
        />
        <input
          aria-label="Fin X del tramo"
          type="range"
          min={min}
          max={max}
          step={step}
          value={end}
          onChange={(e) => onEndChange(parseFloat(e.target.value))}
          className="mr-dual-slider"
          style={{ zIndex: 3 }}
        />
      </div>
    </div>
  );
}

export function BottomBar() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const equationError = useGameStore((s) => s.equationError);
  const gravity = useGameStore((s) => s.gravity);
  const friction = useGameStore((s) => s.friction);
  const restitution = useGameStore((s) => s.restitution);
  const initialSpeed = useGameStore((s) => s.initialSpeed);
  const status = useGameStore((s) => s.status);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const selectSegment = useGameStore((s) => s.selectSegment);
  const setSegmentKind = useGameStore((s) => s.setSegmentKind);
  const setSegmentParam = useGameStore((s) => s.setSegmentParam);
  const setSegmentBounds = useGameStore((s) => s.setSegmentBounds);
  const setSegmentCustomExpr = useGameStore((s) => s.setSegmentCustomExpr);
  const canUndo = useGameStore((s) => s.segmentHistory.length > 0);
  const undoSegments = useGameStore((s) => s.undoSegments);
  const setPhysics = useGameStore((s) => s.setPhysics);
  const startRun = useGameStore((s) => s.startRun);
  const resetRun = useGameStore((s) => s.resetRun);

  const [activeTab, setActiveTab] = useState<DockTab>('equation');
  const level = getLevelByIndex(currentLevelIndex);

  const evaluated = useMemo(() => buildEvaluatedSegments(segments), [segments]);
  const activeEval = evaluated[selectedSegmentIndex] ?? evaluated[0];
  const activeSeg = activeEval?.segment;
  const activeMeta = activeSeg ? SEGMENT_META[activeSeg.kind] : null;
  const minXBound =
    selectedSegmentIndex > 0
      ? segments[selectedSegmentIndex - 1]!.xEnd
      : level.domain[0];
  const maxXBound =
    selectedSegmentIndex < segments.length - 1
      ? segments[selectedSegmentIndex + 1]!.xStart
      : level.domain[1];

  const sliders = useMemo(() => {
    if (!activeEval || !activeMeta) return [];
    const list = [...activeMeta.sliders];
    if (activeEval.needsAnchorSlider) {
      list.unshift(HEIGHT_SLIDER);
    }
    return list;
  }, [activeEval, activeMeta]);

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-1.5 pb-1 md:px-3 md:pb-3">
      <div className="retro-box pointer-events-auto w-full max-w-4xl">
        {/* Top Dock Strip: Tabs + Segment Selector + Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-amber-800/70 bg-[#1a110a] px-2 py-1 md:gap-2 md:px-3 md:py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                playClickSound(audioEnabled);
                setActiveTab('equation');
              }}
              className={`cursor-pointer border px-2 py-0.5 text-[10px] font-black tracking-wider uppercase transition md:px-3 md:py-1 md:text-[11px] ${
                activeTab === 'equation'
                  ? 'border-yellow-400 bg-[#3d2514] text-yellow-300'
                  : 'border-amber-900/70 bg-[#120c08] text-amber-300/75 hover:border-amber-600'
              }`}
            >
              TRAMOS f(x)
            </button>

            <button
              type="button"
              onClick={() => {
                playClickSound(audioEnabled);
                setActiveTab('physics');
              }}
              className={`cursor-pointer border px-2 py-0.5 text-[10px] font-black tracking-wider uppercase transition md:px-3 md:py-1 md:text-[11px] ${
                activeTab === 'physics'
                  ? 'border-yellow-400 bg-[#3d2514] text-yellow-300'
                  : 'border-amber-900/70 bg-[#120c08] text-amber-300/75 hover:border-amber-600'
              }`}
            >
              FÍSICA
            </button>

            {activeTab === 'equation' && (
              <div className="ml-1 flex items-center gap-1 border-l border-amber-800/70 pl-1.5">
                {segments.map((seg, idx) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      playClickSound(audioEnabled);
                      selectSegment(idx);
                    }}
                    className={`cursor-pointer border px-2 py-0.5 text-[10px] font-black uppercase transition md:px-2.5 md:py-1 ${
                      idx === selectedSegmentIndex
                        ? 'border-yellow-300 bg-amber-600/35 text-yellow-200'
                        : 'border-amber-900/70 bg-[#120c08] text-amber-400/75 hover:border-amber-600'
                    }`}
                  >
                    T{idx + 1}
                    <span className="ml-1 hidden text-[9px] font-normal text-amber-200/80 sm:inline">
                      {SEGMENT_META[seg.kind].shortLabel}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
            <button
              type="button"
              aria-label="Deshacer"
              disabled={!canUndo}
              onClick={() => {
                playClickSound(audioEnabled);
                undoSegments();
              }}
              className="retro-btn cursor-pointer px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase disabled:cursor-not-allowed disabled:opacity-40 md:px-3.5 md:py-1.5 md:text-xs"
            >
              ↶ <span className="hidden lg:inline">DESHACER</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClickSound(audioEnabled);
                resetRun();
              }}
              className="retro-btn cursor-pointer px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase md:px-3.5 md:py-1.5 md:text-xs"
            >
              ↺ <span className="hidden sm:inline">REINICIAR</span>
            </button>

            <button
              type="button"
              disabled={Boolean(equationError)}
              onClick={() => {
                playLaunchSound(audioEnabled);
                startRun();
              }}
              className="retro-btn-primary cursor-pointer px-3 py-0.5 text-[10px] font-black tracking-[0.12em] uppercase disabled:cursor-not-allowed disabled:opacity-50 md:px-5 md:py-1.5 md:text-xs md:tracking-[0.18em]"
            >
              {status === 'running' ? '↺ REINTENTAR' : '▶ EJECUTAR'}
            </button>
          </div>
        </div>

        {/* Active Tab Body */}
        <div className="px-2 py-1.5 md:px-3.5 md:py-2.5">
          {activeTab === 'equation' && activeSeg && activeEval ? (
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
              <div className="flex-1 space-y-1.5 md:space-y-2">
                {/* Function Kind Selector + Formula Display/Input */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {level.allowedKinds.map((kind) => {
                      const meta = SEGMENT_META[kind];
                      const active = activeSeg.kind === kind;
                      return (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => {
                            playClickSound(audioEnabled);
                            setSegmentKind(selectedSegmentIndex, kind);
                          }}
                          className={`cursor-pointer border px-2 py-0.5 text-[10px] font-bold uppercase transition ${
                            active
                              ? 'border-yellow-400 bg-[#4a2d16] text-yellow-300'
                              : 'border-amber-900/70 bg-[#120c08] text-amber-300/75 hover:border-amber-600'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>

                  {activeSeg.kind === 'custom' ? (
                    <div className="flex min-w-[180px] flex-1 items-center gap-1.5">
                      <span className="shrink-0 font-mono text-[11px] font-bold text-amber-400">
                        f(x)=
                      </span>
                      <input
                        aria-label="Ecuación libre del tramo"
                        type="text"
                        value={activeSeg.customExpr}
                        onChange={(e) =>
                          setSegmentCustomExpr(
                            selectedSegmentIndex,
                            e.target.value
                          )
                        }
                        spellCheck={false}
                        className={`min-w-0 flex-1 border bg-[#0d0805] px-2 py-0.5 font-mono text-xs font-bold text-yellow-300 outline-none ${
                          activeEval.error
                            ? 'border-red-500'
                            : 'border-amber-700/80 focus:border-yellow-400'
                        }`}
                        placeholder="0.5 * sin(x) + 1.2"
                      />
                      <span className="shrink-0 font-mono text-[11px] font-bold text-amber-400">
                        {fmtSigned(activeEval.anchorY)}
                      </span>
                    </div>
                  ) : (
                    <div className="ml-auto hidden items-center gap-1.5 border border-amber-900/60 bg-[#0d0805] px-2 py-0.5 font-mono text-[11px] text-yellow-300/95 sm:flex">
                      <span className="text-amber-400">
                        T{selectedSegmentIndex + 1}:
                      </span>
                      <span>
                        {formatSegmentFormula(activeSeg, activeEval.anchorY)}
                      </span>
                    </div>
                  )}
                </div>

                {equationError && (
                  <p className="text-[10px] font-bold text-red-400">
                    {equationError}
                  </p>
                )}

                {/* Segment-specific sliders + X bounds for independent gaps */}
                <div className="flex flex-wrap items-center gap-2.5 md:gap-4">
                  {sliders.map((spec) => (
                    <CompactSlider
                      key={spec.key}
                      label={spec.label}
                      value={activeSeg[spec.key]}
                      min={spec.min}
                      max={spec.max}
                      step={spec.step}
                      decimals={spec.decimals}
                      onChange={(v) =>
                        setSegmentParam(selectedSegmentIndex, spec.key, v)
                      }
                    />
                  ))}
                  {activeSeg.kind !== 'gap' && (
                    <DualRangeSlider
                      label="Tramo X"
                      min={minXBound}
                      max={maxXBound}
                      start={activeSeg.xStart}
                      end={activeSeg.xEnd}
                      onStartChange={(v) =>
                        setSegmentBounds(selectedSegmentIndex, 'xStart', v)
                      }
                      onEndChange={(v) =>
                        setSegmentBounds(selectedSegmentIndex, 'xEnd', v)
                      }
                    />
                  )}
                </div>
                {activeSeg.kind === 'gap' && (
                  <p className="text-[10px] text-amber-200/75">
                    Este tramo queda completamente abierto para saltar sobre trampas.
                  </p>
                )}
              </div>

              <div className="hidden w-[180px] shrink-0 border-l border-amber-800/60 pl-3 lg:block">
                <MiniFunctionPlot
                  segments={segments}
                  selectedSegmentIndex={selectedSegmentIndex}
                  domain={level.domain}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2.5 md:gap-4">
              <CompactSlider
                label="Impulso"
                value={initialSpeed}
                min={1.0}
                max={9.0}
                step={0.1}
                decimals={1}
                unit=" m/s"
                onChange={(v) => setPhysics('initialSpeed', v)}
              />
              <CompactSlider
                label="Gravedad"
                value={gravity}
                min={2}
                max={20}
                step={0.1}
                decimals={2}
                onChange={(v) => setPhysics('gravity', v)}
              />
              <CompactSlider
                label="Fricción"
                value={friction}
                min={0}
                max={1.2}
                step={0.05}
                decimals={2}
                onChange={(v) => setPhysics('friction', v)}
              />
              <CompactSlider
                label="Rebote"
                value={restitution}
                min={0}
                max={0.95}
                step={0.05}
                decimals={2}
                onChange={(v) => setPhysics('restitution', v)}
              />
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
