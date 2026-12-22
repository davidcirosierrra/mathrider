import { SEGMENT_META } from '../../core/piecewise';
import { useEditFeedback } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';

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
    <div className="pointer-events-none fixed top-36 left-1/2 z-20 -translate-x-1/2 border border-yellow-400/80 bg-black/80 px-3 py-1 text-sm font-bold whitespace-nowrap text-yellow-300 short:top-2">
      {text}
    </div>
  );
}
