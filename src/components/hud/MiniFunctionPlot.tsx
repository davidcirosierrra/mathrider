import { useText } from '../../i18n';
import { clamp } from '../../core/math';
import { useMemo } from 'react';
import { evaluateSegments, type SegmentDef } from '../../core/piecewise';

interface MiniFunctionPlotProps {
  segments: SegmentDef[];
  selectedSegmentIndex: number;
  domain: [number, number];
}

export function MiniFunctionPlot({
  segments,
  selectedSegmentIndex,
  domain,
}: MiniFunctionPlotProps) {
  const text = useText();
  const { paths, dividers, yMin, yMax } = useMemo(() => {
    const evaluated = evaluateSegments(segments);
    const [xMin, xMax] = domain;
    const width = 180;
    const height = 64;
    const padX = 8;
    const padY = 8;

    const segSamples: { index: number; pts: { x: number; y: number }[] }[] = [];
    let minY = -1;
    let maxY = 2.5;

    for (const item of evaluated) {
      if (item.segment.kind === 'gap') {
        segSamples.push({ index: item.index, pts: [] });
        continue;
      }
      const pts: { x: number; y: number }[] = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x =
          item.segment.xStart + t * (item.segment.xEnd - item.segment.xStart);
        const raw = item.evaluate(x);
        if (raw !== null && Number.isFinite(raw)) {
          const y = clamp(raw, -6, 7);
          pts.push({ x, y });
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      segSamples.push({ index: item.index, pts });
    }

    const toSvgX = (x: number) =>
      padX + ((x - xMin) / (xMax - xMin || 1)) * (width - padX * 2);
    const toSvgY = (y: number) =>
      height - padY - ((y - minY) / (maxY - minY || 1)) * (height - padY * 2);

    const outPaths = segSamples.map(({ index, pts }) => {
      if (pts.length < 2) return { index, d: '' };
      const d = pts
        .map(
          (p, i) =>
            `${i === 0 ? 'M' : 'L'} ${toSvgX(p.x).toFixed(1)} ${toSvgY(p.y).toFixed(1)}`
        )
        .join(' ');
      return { index, d };
    });

    const outDividers = evaluated
      .slice(0, -1)
      .map((item) => toSvgX(item.segment.xEnd));

    return {
      paths: outPaths,
      dividers: outDividers,
      yMin: minY,
      yMax: maxY,
    };
  }, [segments, domain]);

  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between text-[9px] font-bold tracking-wider text-amber-300/80 uppercase">
        <span>{text.segment.profile}</span>
        <span className="text-yellow-300">
          {text.segment.letter}
          {selectedSegmentIndex + 1}
        </span>
      </div>
      <div className="relative border border-amber-800/70 bg-[#0d0805]">
        <svg viewBox="0 0 180 64" className="h-[64px] w-full">
          {dividers.map((x, idx) => (
            <line
              key={idx}
              x1={x}
              y1={0}
              x2={x}
              y2={64}
              stroke="#78350f"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
          ))}
          {paths.map(({ index, d }) =>
            d ? (
              <path
                key={index}
                d={d}
                fill="none"
                stroke={index === selectedSegmentIndex ? '#fde047' : '#d97706'}
                strokeWidth={index === selectedSegmentIndex ? 2.4 : 1.5}
                strokeLinecap="round"
              />
            ) : null
          )}
        </svg>
      </div>
      <div className="mt-0.5 flex justify-between font-mono text-[8px] text-amber-400/75">
        <span>{domain[0].toFixed(1)}</span>
        <span>
          y:[{yMin.toFixed(1)}, {yMax.toFixed(1)}]
        </span>
        <span>{domain[1].toFixed(1)}</span>
      </div>
    </div>
  );
}
