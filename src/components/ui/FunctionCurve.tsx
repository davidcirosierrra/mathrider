const SAMPLES = 80;

interface FunctionCurveProps {
  width: number;
  /** Altura de la onda en su extremo derecho, por encima del eje. */
  amplitude: number;
}

/**
 * Onda que crece hacia la derecha, con una bola en la punta. Va dentro de un
 * SVG y empieza en el origen; quien la usa decide la animación de
 * `curve-line` y `curve-ball` en index.css.
 */
export function FunctionCurve({ width, amplitude }: FunctionCurveProps) {
  const path = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const t = i / SAMPLES;
    const y = -amplitude * (1 / 3 + (2 / 3) * t) * Math.sin(t * 4 * Math.PI);
    return `${i === 0 ? 'M' : 'L'}${(t * width).toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  return (
    <>
      <path
        d={path}
        pathLength={1}
        className="curve-line"
        fill="none"
        stroke="#d99b26"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle
        r={5}
        className="curve-ball"
        style={{ offsetPath: `path('${path}')` }}
        fill="#fef08a"
      />
    </>
  );
}
