import { getLevelByIndex } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';

function VerticalTranslucentSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  onReset,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  onReset: () => void;
}) {
  return (
    <div
      onDoubleClick={onReset}
      className="flex flex-col items-center gap-1.5 border border-amber-500/45 bg-black/45 px-2 py-2 short:gap-1 short:py-1 backdrop-blur-[2px] select-none"
      title="Doble toque para restaurar"
    >
      <span className="text-[9px] font-black tracking-wider text-amber-200/90 uppercase">
        {label}
      </span>
      <div className="relative flex h-28 w-6 items-center justify-center sm:h-36 short:h-24">
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="mr-slider w-28! shrink-0 -rotate-90 sm:w-36! short:w-24!"
        />
      </div>
      <span className="font-mono text-[10px] font-bold text-yellow-300">
        {value.toFixed(2)}
      </span>
    </div>
  );
}

export function PhysicsSliders() {
  const physicsOpen = useGameStore((s) => s.physicsOpen);
  const status = useGameStore((s) => s.status);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const friction = useGameStore((s) => s.friction);
  const restitution = useGameStore((s) => s.restitution);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const setPhysics = useGameStore((s) => s.setPhysics);

  if (!physicsOpen || status === 'running' || status === 'won') return null;

  const level = getLevelByIndex(currentLevelIndex);

  return (
    <aside className="pointer-events-auto fixed top-14 left-3 z-20 flex gap-2 sm:top-16 sm:left-4 short:top-13 short:right-[calc(8px+var(--safe-right))] short:left-auto">
      <VerticalTranslucentSlider
        label="Rebote"
        value={restitution}
        min={0}
        max={0.95}
        step={0.05}
        onChange={(v) => setPhysics('restitution', v)}
        onReset={() => {
          playClickSound(audioEnabled);
          setPhysics('restitution', level.defaultPhysics.restitution);
        }}
      />
      <VerticalTranslucentSlider
        label="Fricción"
        value={friction}
        min={0}
        max={1.2}
        step={0.05}
        onChange={(v) => setPhysics('friction', v)}
        onReset={() => {
          playClickSound(audioEnabled);
          setPhysics('friction', level.defaultPhysics.friction);
        }}
      />
    </aside>
  );
}
