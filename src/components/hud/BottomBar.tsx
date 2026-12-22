import { useMemo } from 'react';
import { getBridgeDomain } from '../../core/launchPad';
import { getLevelByIndex } from '../../core/levels';
import {
  buildEvaluatedSegments,
  formatSegmentFormula,
  SEGMENT_META,
} from '../../core/piecewise';
import { useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';
import { MiniFunctionPlot } from './MiniFunctionPlot';
import {
  CustomExprInput,
  KindButtons,
  SegmentSliders,
} from './SegmentControls';

export function BottomBar() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const equationError = useGameStore((s) => s.equationError);
  const status = useGameStore((s) => s.status);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const selectSegment = useGameStore((s) => s.selectSegment);
  const canUndo = useGameStore((s) => s.segmentHistory.length > 0);
  const undoSegments = useGameStore((s) => s.undoSegments);
  const resetRun = useGameStore((s) => s.resetRun);

  const level = getLevelByIndex(currentLevelIndex);

  const evaluated = useMemo(() => buildEvaluatedSegments(segments), [segments]);
  const activeEval = evaluated[selectedSegmentIndex] ?? evaluated[0];
  const activeSeg = activeEval?.segment;

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-1.5 pb-1 md:px-3 md:pb-3">
      <div className="retro-box pointer-events-auto w-full max-w-4xl">
        {/* Top Dock Strip: Tabs + Segment Selector + Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-amber-800/70 bg-[#1a110a] px-2 py-1 md:gap-2 md:px-3 md:py-1.5">
          <div className="flex items-center gap-1">
            <span className="border border-yellow-400 bg-[#3d2514] px-2 py-0.5 text-[10px] font-black tracking-wider text-yellow-300 uppercase md:px-3 md:py-1 md:text-[11px]">
              TRAMOS f(x)
            </span>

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

            {status === 'running' ? (
              <button
                type="button"
                onClick={() => {
                  playClickSound(audioEnabled);
                  resetRun();
                }}
                className="retro-btn-primary cursor-pointer px-3 py-0.5 text-[10px] font-black tracking-wider uppercase md:px-5 md:py-1.5 md:text-xs"
              >
                ↺ PARAR
              </button>
            ) : (
              <span className="px-1 text-[10px] font-bold tracking-wider text-amber-300/90 uppercase md:text-[11px]">
                Tira del orbe para lanzar
              </span>
            )}
          </div>
        </div>

        {/* Active Tab Body */}
        <div className="px-2 py-1.5 md:px-3.5 md:py-2.5">
          {activeSeg && activeEval && (
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
              <div className="flex-1 space-y-1.5 md:space-y-2">
                {/* Function Kind Selector + Formula Display/Input */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <KindButtons
                    item={activeEval}
                    className="flex-wrap"
                    buttonClassName="px-2 py-0.5"
                  />

                  {activeSeg.kind === 'custom' ? (
                    <CustomExprInput item={activeEval} />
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
                <SegmentSliders item={activeEval} />
                {activeSeg.kind === 'gap' && (
                  <p className="text-[10px] text-amber-200/75">
                    Este tramo queda completamente abierto para saltar sobre
                    trampas.
                  </p>
                )}
              </div>

              <div className="hidden w-[180px] shrink-0 border-l border-amber-800/60 pl-3 lg:block">
                <MiniFunctionPlot
                  segments={segments}
                  selectedSegmentIndex={selectedSegmentIndex}
                  domain={getBridgeDomain(level)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
