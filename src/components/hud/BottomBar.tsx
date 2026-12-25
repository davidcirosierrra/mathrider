import { explainSegmentError, useText } from '../../i18n';
import { getBridgeDomain } from '../../core/launchPad';
import { evaluateSegments, formatSegmentFormula } from '../../core/piecewise';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { Button } from '../ui/Button';
import { StopIcon, UndoIcon } from '../ui/icons';
import { MiniFunctionPlot } from './MiniFunctionPlot';
import {
  CustomExprInput,
  KindButtons,
  SegmentSliders,
} from './SegmentControls';

export function BottomBar() {
  const text = useText();
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const equationError = useGameStore((s) => s.equationError);
  const status = useGameStore((s) => s.status);
  const selectSegment = useGameStore((s) => s.selectSegment);
  const canUndo = useGameStore((s) => s.segmentHistory.length > 0);
  const undoSegments = useGameStore((s) => s.undoSegments);
  const resetRun = useGameStore((s) => s.resetRun);

  const level = useCurrentLevel();

  const evaluated = evaluateSegments(segments);
  const activeEval = evaluated[selectedSegmentIndex] ?? evaluated[0];
  const activeSeg = activeEval?.segment;

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-1.5 pb-1 md:px-3 md:pb-3">
      <div className="retro-box pointer-events-auto w-full max-w-4xl">
        {/* Top Dock Strip: Tabs + Segment Selector + Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-amber-800/70 bg-[#1a110a] px-2 py-1 md:gap-2 md:px-3 md:py-1.5">
          <div className="flex items-center gap-1">
            <span className="px-1 text-[11px] font-bold tracking-wider text-amber-300/90 uppercase">
              {text.segment.tabs}
            </span>

            <div className="ml-1 flex items-center gap-1.5 border-l border-amber-800/70 pl-1.5">
              {segments.map((seg, idx) => (
                <Button
                  key={seg.id}
                  size="sm"
                  isSelected={idx === selectedSegmentIndex}
                  onClick={() => selectSegment(idx)}
                >
                  {text.segment.letter}
                  {idx + 1}
                  <span className="ml-1 hidden text-[9px] font-normal text-amber-200/80 sm:inline">
                    {text.kinds[seg.kind].short}
                  </span>
                </Button>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
            <Button
              icon={UndoIcon}
              size="sm"
              isDisabled={!canUndo}
              onClick={undoSegments}
            >
              {text.hud.undo}
            </Button>

            {status === 'running' ? (
              <Button icon={StopIcon} size="sm" isPrimary onClick={resetRun}>
                {text.hud.stop}
              </Button>
            ) : (
              <span className="px-1 text-[10px] font-bold tracking-wider text-amber-300/90 uppercase md:text-[11px]">
                {text.hud.pullToLaunch}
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
                  <KindButtons item={activeEval} className="flex-wrap" />

                  {activeSeg.kind === 'custom' ? (
                    <CustomExprInput item={activeEval} />
                  ) : (
                    <div className="ml-auto hidden items-center gap-1.5 border border-amber-900/60 bg-[#0d0805] px-2 py-0.5 font-mono text-[11px] text-yellow-300/95 sm:flex">
                      <span className="text-amber-400">
                        {text.segment.letter}
                        {selectedSegmentIndex + 1}:
                      </span>
                      <span>
                        {formatSegmentFormula(
                          activeSeg,
                          activeEval.anchorY,
                          text.segment.gapFormula
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {equationError && (
                  <p className="text-[10px] font-bold text-red-400">
                    {explainSegmentError(text, equationError)}
                  </p>
                )}

                {/* Segment-specific sliders + X bounds for independent gaps */}
                <SegmentSliders item={activeEval} />
                {activeSeg.kind === 'gap' && (
                  <p className="text-[10px] text-amber-200/75">
                    {text.segment.gapHint}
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
