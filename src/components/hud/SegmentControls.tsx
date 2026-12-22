import { getBridgeDomain } from '../../core/launchPad';
import { getLevelByIndex } from '../../core/levels';
import {
  canShift,
  fmtSigned,
  getOrigin,
  getShiftLimit,
  HEIGHT_SLIDER,
  SEGMENT_META,
  type EvaluatedSegment,
} from '../../core/piecewise';
import { useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';

export function CompactSlider({
  label,
  value,
  min,
  max,
  step,
  decimals,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="min-w-[90px] flex-1 space-y-0.5 md:min-w-[120px] md:space-y-1">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase md:text-[10px]">
        <span className="truncate text-amber-200/90">{label}</span>
        <span className="ml-1 shrink-0 text-yellow-300">
          {value.toFixed(decimals)}
          {unit}
        </span>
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

export function DualRangeSlider({
  label,
  min,
  max,
  start,
  end,
  step = 0.01,
  onStartChange,
  onEndChange,
}: {
  label: string;
  min: number;
  max: number;
  start: number;
  end: number;
  step?: number;
  onStartChange: (val: number) => void;
  onEndChange: (val: number) => void;
}) {
  const span = Math.max(0.01, max - min);
  const leftPct = Math.max(0, Math.min(100, ((start - min) / span) * 100));
  const rightPct = Math.max(0, Math.min(100, ((end - min) / span) * 100));

  return (
    <div className="min-w-[140px] flex-[1.3] space-y-0.5 md:min-w-[180px] md:space-y-1">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase md:text-[10px]">
        <span className="truncate text-amber-200/90">{label}</span>
        <span className="ml-1 shrink-0 font-mono text-yellow-300">
          [{start.toFixed(1)}, {end.toFixed(1)}]
        </span>
      </div>
      <div className="relative flex h-4 items-center">
        <div className="h-2 w-full border border-[#8c5d23] bg-[#2b1b10]" />
        <div
          className="pointer-events-none absolute h-2 bg-amber-500/80"
          style={{
            left: `${leftPct}%`,
            width: `${Math.max(0, rightPct - leftPct)}%`,
          }}
        />
        <input
          aria-label="Inicio X del tramo"
          type="range"
          min={min}
          max={max}
          step={step}
          value={start}
          onChange={(e) => onStartChange(parseFloat(e.target.value))}
          className="mr-dual-slider"
          style={{ zIndex: start > (min + max) / 2 ? 4 : 3 }}
        />
        <input
          aria-label="Fin X del tramo"
          type="range"
          min={min}
          max={max}
          step={step}
          value={end}
          onChange={(e) => onEndChange(parseFloat(e.target.value))}
          className="mr-dual-slider"
          style={{ zIndex: 3 }}
        />
      </div>
    </div>
  );
}

/** Botones Recta / Seno / Coseno... del tramo elegido. */
export function KindButtons({
  item,
  className = '',
  buttonClassName = '',
}: {
  item: EvaluatedSegment;
  className?: string;
  buttonClassName?: string;
}) {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const setSegmentKind = useGameStore((s) => s.setSegmentKind);
  const level = getLevelByIndex(currentLevelIndex);

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {level.allowedKinds.map((kind) => {
        const active = item.segment.kind === kind;
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={active}
            onClick={() => {
              playClickSound(audioEnabled);
              setSegmentKind(item.index, kind);
            }}
            className={`shrink-0 cursor-pointer border text-[10px] font-bold uppercase transition ${buttonClassName} ${
              active
                ? 'border-yellow-400 bg-[#4a2d16] text-yellow-300'
                : 'border-amber-900/70 bg-[#120c08] text-amber-300/75 hover:border-amber-600'
            }`}
          >
            {SEGMENT_META[kind].label}
          </button>
        );
      })}
    </div>
  );
}

/** Campo de texto de la función Libre. */
export function CustomExprInput({ item }: { item: EvaluatedSegment }) {
  const setSegmentCustomExpr = useGameStore((s) => s.setSegmentCustomExpr);

  return (
    <div className="flex min-w-[180px] flex-1 items-center gap-1.5">
      <span className="shrink-0 font-mono text-[11px] font-bold text-amber-400">
        f(x)=
      </span>
      <input
        aria-label="Ecuación libre del tramo"
        type="text"
        value={item.segment.customExpr}
        onChange={(e) => setSegmentCustomExpr(item.index, e.target.value)}
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        className={`min-w-0 flex-1 border bg-[#0d0805] px-2 py-0.5 font-mono text-xs font-bold text-yellow-300 outline-none short:py-1.5 ${
          item.error
            ? 'border-red-500'
            : 'border-amber-700/80 focus:border-yellow-400'
        }`}
        placeholder="0.5 * sin(x) + 1.2"
      />
      <span className="shrink-0 font-mono text-[11px] font-bold text-amber-400">
        {fmtSigned(item.anchorY)}
      </span>
    </div>
  );
}

/** Todos los sliders del tramo: altura, forma y límites en X. */
export function SegmentSliders({
  item,
  isVertical = false,
}: {
  item: EvaluatedSegment;
  isVertical?: boolean;
}) {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const segments = useGameStore((s) => s.segments);
  const setSegmentParam = useGameStore((s) => s.setSegmentParam);
  const setSegmentBounds = useGameStore((s) => s.setSegmentBounds);
  const setSegmentOrigin = useGameStore((s) => s.setSegmentOrigin);

  const { segment, index } = item;
  const level = getLevelByIndex(currentLevelIndex);
  const [domainMin, domainMax] = getBridgeDomain(level);
  const shiftLimit = getShiftLimit(level.domain);
  const sliders = item.needsAnchorSlider
    ? [HEIGHT_SLIDER, ...SEGMENT_META[segment.kind].sliders]
    : SEGMENT_META[segment.kind].sliders;

  return (
    <div
      className={`flex ${
        isVertical
          ? 'flex-col items-stretch gap-2.5'
          : 'flex-wrap items-center gap-2.5 md:gap-4'
      }`}
    >
      {sliders.map((spec) => (
        <CompactSlider
          key={spec.key}
          label={spec.label}
          value={segment[spec.key]}
          min={spec.min}
          max={spec.max}
          step={spec.step}
          decimals={spec.decimals}
          onChange={(v) => setSegmentParam(index, spec.key, v)}
        />
      ))}
      {canShift(item) && (
        <CompactSlider
          label="Desplazar"
          value={-getOrigin(segment)}
          min={-shiftLimit}
          max={shiftLimit}
          step={0.1}
          decimals={1}
          onChange={(n) => setSegmentOrigin(index, -n)}
        />
      )}
      {segment.kind !== 'gap' && (
        <DualRangeSlider
          label="Tramo X"
          min={segments[index - 1]?.xEnd ?? domainMin}
          max={segments[index + 1]?.xStart ?? domainMax}
          start={segment.xStart}
          end={segment.xEnd}
          onStartChange={(v) => setSegmentBounds(index, 'xStart', v)}
          onEndChange={(v) => setSegmentBounds(index, 'xEnd', v)}
        />
      )}
    </div>
  );
}
