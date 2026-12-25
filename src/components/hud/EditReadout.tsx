import { useText } from '../../i18n';
import {
  bounceVector,
  gravityVector,
  launchVector,
  pullToLaunch,
} from '../../core/physicsControls';
import { formatShift, SEGMENT_META } from '../../core/piecewise';
import { useEditFeedback } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';
import { VectorFormula } from '../ui/VectorFormula';

const BOX =
  'hud-surface pointer-events-none fixed top-36 left-1/2 z-20 -translate-x-1/2 px-3 py-1 text-sm font-bold whitespace-nowrap short:top-2';

/** Fuerza y ángulo del tiro que se está apuntando, lejos del dedo. */
export function LaunchReadout() {
  const text = useText();
  const pull = useGameStore((s) => s.slingshotPull);
  if (!pull) return null;

  const launch = pullToLaunch(pull.dx, pull.dy);
  return (
    <div className={`${BOX} text-cyan-200`}>
      {launch ? (
        <VectorFormula isLarge name="v" vector={launchVector(launch)} />
      ) : (
        text.hud.cancelShot
      )}
    </div>
  );
}

/** Gravedad o rebote mientras se mueve la pesa o el aro. */
export function PhysicsReadout() {
  const physics = useEditFeedback((s) => s.physics);
  const value = useGameStore((s) => (physics ? s[physics] : 0));
  if (!physics) return null;

  return (
    <div className={`${BOX} text-yellow-300`}>
      {physics === 'gravity' ? (
        <VectorFormula isLarge name="g" vector={gravityVector(value)} />
      ) : (
        <VectorFormula isLarge name="r" vector={bounceVector(value)} />
      )}
    </div>
  );
}

/** Rótulo breve con lo que está cambiando el dedo. */
export function EditReadout() {
  const text = useText();
  const edit = useEditFeedback((s) => s.edit);
  const segment = useGameStore((s) =>
    edit ? s.segments[edit.index] : undefined
  );
  if (!edit || !segment) return null;

  const { field } = edit;
  let shown: string;
  if (field === 'y0') {
    shown = `${text.segment.height} ${segment.y0.toFixed(1)}`;
  } else if (field === 'kind') {
    shown = text.kinds[segment.kind].name;
  } else if (field === 'x0') {
    shown = formatShift(segment);
  } else if (field === 'a' || field === 'b') {
    const spec = SEGMENT_META[segment.kind].sliders.find(
      (s) => s.key === field
    );
    if (!spec) return null;
    shown = `${text.kinds[segment.kind][field]} ${segment[field].toFixed(spec.decimals)}`;
  } else if (field === 'range') {
    shown = `${text.segment.width} ${(segment.xEnd - segment.xStart).toFixed(1)}`;
  } else {
    shown = `${field === 'xStart' ? text.segment.start : text.segment.end} x = ${segment[field].toFixed(1)}`;
  }

  return <div className={`${BOX} text-yellow-300`}>{shown}</div>;
}
