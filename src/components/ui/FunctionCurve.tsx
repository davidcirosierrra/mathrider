const SAMPLES = 80;

/** Línea dorada de las curvas del juego. */
export function CurveLine({ path }: { path: string }) {
  return (
    <path
      d={path}
      pathLength={1}
      className="curve-line"
      fill="none"
      stroke="#d99b26"
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  );
}

/** Bola que corre por la curva; `distance`, de 0 a 1, es dónde se queda. */
export function CurveBall({
  path,
  radius = 5,
  distance = 1,
}: {
  path: string;
  radius?: number;
  distance?: number;
}) {
  return (
    <circle
      r={radius}
      className="curve-ball"
      style={{
        offsetPath: `path('${path}')`,
        offsetDistance: `${distance * 100}%`,
      }}
      fill="#fef08a"
    />
  );
}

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
      <CurveLine path={path} />
      <CurveBall path={path} />
    </>
  );
}
