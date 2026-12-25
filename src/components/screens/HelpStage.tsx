import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  getHelpFrame,
  helpSeconds,
  helpStillAt,
  type HelpFrame,
  type HelpPage,
  type HelpStepId,
} from '../../core/help';
import {
  bounceVector,
  gravityVector,
  launchVector,
} from '../../core/physicsControls';
import { formatSegmentFormula } from '../../core/piecewise';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { useShortScreen } from '../../hooks/useShortScreen';
import { FormulaText, RangeText } from '../ui/FormulaText';
import { VectorFormula } from '../ui/VectorFormula';
import type { HelpInput } from '../scene/helpPointers';

// Three.js va en su chunk, que ya se precarga con la portada
const HelpScene = lazy(async () => ({
  default: (await import('../scene/HelpScene')).HelpScene,
}));

/** Alto en px de la cabecera y de los textos y botones de abajo. */
const INSETS = {
  short: { top: 46, bottom: 126 },
  tall: { top: 96, bottom: 210 },
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function getInput(step: HelpStepId, isTouch: boolean): HelpInput {
  if (isTouch) return 'touch';
  if (step === 'shape' || step === 'width') return 'wheel';
  return step === 'frequency' ? 'none' : 'mouse';
}

/** Una demostración en marcha y, debajo, lo que está cambiando. */
export function HelpStage({
  page,
  step,
  onEnd,
}: {
  page: HelpPage['id'];
  step: HelpStepId;
  /** Al acabar cada vuelta. */
  onEnd: () => void;
}) {
  const isShort = useShortScreen();
  const isTouch = useCoarsePointer();
  const [frame, setFrame] = useState(() => getHelpFrame(step, 0));

  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);

  useEffect(() => {
    const show = (t: number) => setFrame(getHelpFrame(step, t));
    let request = 0;
    if (reducedMotion.matches) {
      request = requestAnimationFrame(() => show(helpStillAt(step)));
      return () => cancelAnimationFrame(request);
    }
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const t = (now - start) / 1000;
      request = requestAnimationFrame(tick);
      if (t < helpSeconds(step)) {
        show(t);
        return;
      }
      start = now;
      onEndRef.current();
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [step]);

  return (
    <>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <Suspense fallback={null}>
          <HelpScene
            page={page}
            frame={frame}
            input={getInput(step, isTouch)}
            insets={isShort ? INSETS.short : INSETS.tall}
          />
        </Suspense>
      </div>
      <div
        className="over-image relative flex h-8 items-center justify-center gap-3 text-xl font-bold whitespace-nowrap text-cyan-200 italic"
        style={{ fontFamily: 'var(--font-math)' }}
      >
        <Readout step={step} frame={frame} />
      </div>
    </>
  );
}

function Readout({ step, frame }: { step: HelpStepId; frame: HelpFrame }) {
  const { launch, gravity, restitution, segment, field } = frame;
  if (step === 'pull') {
    return launch && <VectorFormula name="v" vector={launchVector(launch)} />;
  }
  if (step === 'gravity') {
    return (
      <span className="text-orange-300">
        <VectorFormula name="g" vector={gravityVector(gravity)} />
      </span>
    );
  }
  if (step === 'bounce') {
    return <VectorFormula name="r" vector={bounceVector(restitution)} />;
  }
  return (
    <>
      <span>
        <FormulaText
          text={formatSegmentFormula(segment, segment.y0)}
          field={field}
        />
      </span>
      <span className="text-xs font-normal not-italic opacity-80">
        <RangeText segment={segment} field={field} />
      </span>
    </>
  );
}
