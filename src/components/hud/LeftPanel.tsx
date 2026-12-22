import { useState } from 'react';
import { getLevelByIndex } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
import { MiniFunctionPlot } from './MiniFunctionPlot';

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-bold uppercase">
        <span className="text-amber-200/90">{label}</span>
        <span className="text-yellow-300">{value.toFixed(1)}</span>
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

export function LeftPanel() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const equation = useGameStore((s) => s.equation);
  const equationError = useGameStore((s) => s.equationError);
  const amplitude = useGameStore((s) => s.amplitude);
  const frequency = useGameStore((s) => s.frequency);
  const offset = useGameStore((s) => s.offset);
  const setEquation = useGameStore((s) => s.setEquation);
  const setParam = useGameStore((s) => s.setParam);

  const [showHelp, setShowHelp] = useState(false);
  const level = getLevelByIndex(currentLevelIndex);

  return (
    <aside className="retro-box pointer-events-auto fixed top-16 left-3 z-20 max-h-[calc(100vh-132px)] w-[248px] overflow-y-auto p-3">
      {/* Section Header */}
      <div className="mb-2 flex items-center justify-between border-b border-amber-700/60 pb-1">
        <label
          htmlFor="equation-input"
          className="text-[11px] font-bold tracking-widest text-amber-400 uppercase"
        >
          ECUACIÓN f(x)
        </label>
        <button
          type="button"
          onClick={() => setShowHelp((prev) => !prev)}
          className="cursor-pointer px-1 text-[10px] font-bold text-amber-300 hover:text-yellow-200"
        >
          [?]
        </button>
      </div>

      {showHelp && (
        <div className="mb-2 border border-amber-600/60 bg-[#0f0905] p-1.5 text-[10px] leading-snug text-amber-200">
          Usa <strong>x</strong>, sin, cos, tanh, sqrt, abs, exp, x^2, pi.
        </div>
      )}

      <input
        id="equation-input"
        type="text"
        value={equation}
        onChange={(e) => setEquation(e.target.value)}
        spellCheck={false}
        className={`w-full border-2 bg-[#0d0805] px-2 py-1.5 font-mono text-xs font-bold text-yellow-300 outline-none ${
          equationError
            ? 'border-red-500'
            : 'border-amber-700/80 focus:border-yellow-400'
        }`}
        placeholder="sin(x) + 0.5 * cos(2*x)"
      />

      {equationError && (
        <p className="mt-1 text-[10px] font-bold text-red-400">
          {equationError}
        </p>
      )}

      {/* Synced Parameter Sliders */}
      <div className="mt-3 space-y-2">
        <SliderRow
          label="Amplitud"
          value={amplitude}
          min={-2.5}
          max={2.5}
          step={0.1}
          onChange={(v) => setParam('amplitude', v)}
        />
        <SliderRow
          label="Frecuencia"
          value={frequency}
          min={0.1}
          max={2.5}
          step={0.05}
          onChange={(v) => setParam('frequency', v)}
        />
        <SliderRow
          label="Desplazamiento"
          value={offset}
          min={-2.5}
          max={3.0}
          step={0.1}
          onChange={(v) => setParam('offset', v)}
        />
      </div>

      {/* Mini 2D Function Plot */}
      <div className="mt-3 border-t border-amber-800/60 pt-2">
        <MiniFunctionPlot
          segments={useGameStore.getState().segments}
          selectedSegmentIndex={useGameStore.getState().selectedSegmentIndex}
          domain={level.domain}
        />
      </div>
    </aside>
  );
}
