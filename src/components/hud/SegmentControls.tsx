import { useText } from '../../i18n';
import { clamp } from '../../core/math';
import {
  canShift,
  fmtSigned,
  getOrigin,
  getShiftLimit,
  HEIGHT_SLIDER,
  recentre,
  SEGMENT_META,
  type EvaluatedSegment,
} from '../../core/piecewise';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { getSegmentLimits } from '../../store/slices/bridgeSlice';
import { Button } from '../ui/Button';
import { KindIcon } from './KindIcon';

function CompactSlider({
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

function DualRangeSlider({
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
  const text = useText();
  const span = Math.max(0.01, max - min);
  const leftPct = clamp(((start - min) / span) * 100, 0, 100);
  const rightPct = clamp(((end - min) / span) * 100, 0, 100);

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
          aria-label={text.segment.rangeStart}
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
          aria-label={text.segment.rangeEnd}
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
}: {
  item: EvaluatedSegment;
  className?: string;
}) {
  const text = useText();
  const setSegmentKind = useGameStore((s) => s.setSegmentKind);
  const { allowedKinds } = useCurrentLevel();

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {allowedKinds.map((kind) => (
        <Button
          key={kind}
          size="sm"
          isSelected={item.segment.kind === kind}
          onClick={() => setSegmentKind(item.index, kind)}
        >
          <span className="flex items-center gap-1.5 [&>svg]:h-4 [&>svg]:w-4">
            <KindIcon kind={kind} />
            {text.kinds[kind].name}
          </span>
        </Button>
      ))}
    </div>
  );
}

/** Campo de texto de la función Libre. */
export function CustomExprInput({ item }: { item: EvaluatedSegment }) {
  const text = useText();
  const setSegmentCustomExpr = useGameStore((s) => s.setSegmentCustomExpr);

  return (
    <div className="flex min-w-[180px] flex-1 items-center gap-1.5">
      <span className="shrink-0 font-mono text-[11px] font-bold text-amber-400">
        f(x)=
      </span>
      <input
        aria-label={text.segment.customInput}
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
  const text = useText();
  const segments = useGameStore((s) => s.segments);
  const setSegmentHeight = useGameStore((s) => s.setSegmentHeight);
  const setSegmentShape = useGameStore((s) => s.setSegmentShape);
  const setSegmentBounds = useGameStore((s) => s.setSegmentBounds);
  const setSegmentOrigin = useGameStore((s) => s.setSegmentOrigin);

  const { segment, index } = item;
  const level = useCurrentLevel();
  const [min, max] = getSegmentLimits(segments, index, level);
  const shiftLimit = getShiftLimit(level.domain);
  const sliders = item.needsAnchorSlider
    ? [HEIGHT_SLIDER, ...SEGMENT_META[segment.kind].sliders]
    : SEGMENT_META[segment.kind].sliders;
  // La forma se edita desde el centro, y así se enseña
  const centred = recentre(segment);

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
          label={
            spec.key === 'y0'
              ? text.segment.height
              : text.kinds[segment.kind][spec.key]
          }
          value={spec.key === 'y0' ? segment.y0 : centred[spec.key]}
          min={spec.min}
          max={spec.max}
          step={spec.step}
          decimals={spec.decimals}
          onChange={(v) =>
            spec.key === 'y0'
              ? setSegmentHeight(index, v)
              : setSegmentShape(index, spec.key, v)
          }
        />
      ))}
      {canShift(item) && (
        <CompactSlider
          label={text.segment.shift}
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
          label={text.segment.range}
          min={min}
          max={max}
          start={segment.xStart}
          end={segment.xEnd}
          onStartChange={(v) => setSegmentBounds(index, 'xStart', v)}
          onEndChange={(v) => setSegmentBounds(index, 'xEnd', v)}
        />
      )}
    </div>
  );
}
