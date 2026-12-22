import { useGameStore } from '../../store/gameStore';
import { playClickSound, playLaunchSound } from '../../utils/sound';

function PhysicsSlider({
  label,
  value,
  min,
  max,
  step,
  decimals,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-bold uppercase">
        <span className="text-amber-200/90">{label}</span>
        <span className="text-yellow-300">{value.toFixed(decimals)}</span>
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

export function RightPanel() {
  const gravity = useGameStore((s) => s.gravity);
  const friction = useGameStore((s) => s.friction);
  const restitution = useGameStore((s) => s.restitution);
  const equationError = useGameStore((s) => s.equationError);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const setPhysics = useGameStore((s) => s.setPhysics);
  const startRun = useGameStore((s) => s.startRun);
  const resetRun = useGameStore((s) => s.resetRun);

  return (
    <aside className="retro-box pointer-events-auto fixed top-16 right-3 z-20 hidden w-[204px] flex-col gap-3 p-3 md:flex">
      <div>
        <div className="mb-2 border-b border-amber-700/60 pb-1 text-[11px] font-bold tracking-widest text-amber-400 uppercase">
          FÍSICA
        </div>
        <div className="space-y-2.5">
          <PhysicsSlider
            label="Gravedad"
            value={gravity}
            min={2}
            max={20}
            step={0.1}
            decimals={2}
            onChange={(v) => setPhysics('gravity', v)}
          />
          <PhysicsSlider
            label="Fricción"
            value={friction}
            min={0}
            max={1.2}
            step={0.05}
            decimals={2}
            onChange={(v) => setPhysics('friction', v)}
          />
          <PhysicsSlider
            label="Restitución"
            value={restitution}
            min={0}
            max={0.95}
            step={0.05}
            decimals={2}
            onChange={(v) => setPhysics('restitution', v)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-amber-800/60 pt-2.5">
        <button
          type="button"
          disabled={Boolean(equationError)}
          onClick={() => {
            playLaunchSound(audioEnabled);
            startRun();
          }}
          className="retro-btn-primary w-full cursor-pointer py-2 text-xs font-black tracking-widest uppercase disabled:cursor-not-allowed disabled:opacity-50"
        >
          ▶ EJECUTAR
        </button>

        <button
          type="button"
          onClick={() => {
            playClickSound(audioEnabled);
            resetRun();
          }}
          className="retro-btn w-full cursor-pointer py-1.5 text-xs font-bold tracking-wider uppercase"
        >
          ↺ REINICIAR
        </button>
      </div>
    </aside>
  );
}
