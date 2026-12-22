import { pullToLaunch } from '../../core/physicsControls';
import { formatShift, SEGMENT_META } from '../../core/piecewise';
import { useEditFeedback } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';

const BOX =
  'pointer-events-none fixed top-36 left-1/2 z-20 -translate-x-1/2 border bg-black/80 px-3 py-1 text-sm font-bold whitespace-nowrap short:top-2';

/** Fuerza y ángulo del tiro que se está apuntando, lejos del dedo. */
export function LaunchReadout() {
  const pull = useGameStore((s) => s.slingshotPull);
  if (!pull) return null;

  const launch = pullToLaunch(pull.dx, pull.dy);
  const degrees = launch ? Math.round((launch.angle * 180) / Math.PI) : 0;
  return (
    <div className={`${BOX} border-cyan-300/80 text-cyan-200`}>
      {launch
        ? `${launch.speed.toFixed(1)} m/s${degrees ? ` · ${degrees}°` : ''}`
        : 'Soltar = cancelar'}
    </div>
  );
}

/** Gravedad o rebote mientras se mueve la pesa o el aro. */
export function PhysicsReadout() {
  const physics = useEditFeedback((s) => s.physics);
  const value = useGameStore((s) => (physics ? s[physics] : 0));
  if (!physics) return null;

  return (
    <div className={`${BOX} border-yellow-400/80 text-yellow-300`}>
      {physics === 'gravity'
        ? `g = ${value.toFixed(1)}`
        : `Rebote ${value.toFixed(2)}`}
    </div>
  );
}

/** Rótulo breve con lo que está cambiando el dedo. */
export function EditReadout() {
  const edit = useEditFeedback((s) => s.edit);
  const segment = useGameStore((s) =>
    edit ? s.segments[edit.index] : undefined
  );
  if (!edit || !segment) return null;

  const { field } = edit;
  let text: string;
  if (field === 'y0') {
    text = `Altura ${segment.y0.toFixed(1)}`;
  } else if (field === 'kind') {
    text = SEGMENT_META[segment.kind].label;
  } else if (field === 'x0') {
    text = formatShift(segment);
  } else if (field === 'a' || field === 'b') {
    const spec = SEGMENT_META[segment.kind].sliders.find(
      (s) => s.key === field
    );
    if (!spec) return null;
    text = `${spec.label} ${segment[field].toFixed(spec.decimals)}`;
  } else if (field === 'range') {
    text = `Ancho ${(segment.xEnd - segment.xStart).toFixed(1)}`;
  } else {
    text = `${field === 'xStart' ? 'Inicio' : 'Fin'} x = ${segment[field].toFixed(1)}`;
  }

  return (
    <div className={`${BOX} border-yellow-400/80 text-yellow-300`}>
      {text}
    </div>
  );
}
