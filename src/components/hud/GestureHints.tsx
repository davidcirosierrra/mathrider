import { playClickSound } from '../../utils/sound';
import { useGameStore } from '../../store/gameStore';

const HINTS: [string, string][] = [
  ['Tira del orbe y suelta', 'Lanzar'],
  ['Toca el orbe', 'Gravedad, rebote y fricción'],
  ['Arrastra un tramo arriba o abajo', 'Cambiar su altura'],
  ['Arrastra un tramo a los lados', 'Mover su extremo'],
  ['Gira dos dedos sobre el tramo', 'Pendiente o amplitud'],
  ['Pellizca el tramo', 'Alargar o acortar'],
  ['Doble toque en el tramo', 'Cambiar de función'],
];

export function GestureHints({ onClose }: { onClose: () => void }) {
  const audioEnabled = useGameStore((s) => s.audioEnabled);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2"
      role="dialog"
      aria-modal="true"
      aria-label="Gestos del juego"
    >
      <div className="retro-box flex max-h-full w-full max-w-lg flex-col p-3">
        <h2 className="indy-title self-center text-2xl font-black uppercase italic">
          SE JUEGA CON LOS DEDOS
        </h2>
        <dl className="mt-2 min-h-0 flex-1 overflow-y-auto border-y border-amber-800/70 py-1 text-xs">
          {HINTS.map(([gesture, effect]) => (
            <div key={gesture} className="flex justify-between gap-3 px-1 py-1">
              <dt className="font-bold text-amber-100">{gesture}</dt>
              <dd className="text-right text-yellow-300">{effect}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => {
            playClickSound(audioEnabled);
            onClose();
          }}
          className="retro-btn-primary mt-2.5 shrink-0 cursor-pointer self-center px-6 py-2 text-xs font-black tracking-wider uppercase"
        >
          ENTENDIDO
        </button>
      </div>
    </div>
  );
}
