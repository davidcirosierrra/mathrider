import { useEffect, type CSSProperties } from 'react';
import { useGameStore } from '../../store/gameStore';

const SPLASH_MS = 2400;

const CURVE_WIDTH = 320;
const CURVE_HEIGHT = 56;

/** Onda que crece hacia la derecha, en coordenadas del SVG. */
const CURVE_PATH = Array.from({ length: 81 }, (_, i) => {
  const t = i / 80;
  const x = 8 + t * (CURVE_WIDTH - 16);
  const y = CURVE_HEIGHT / 2 - (6 + 12 * t) * Math.sin(t * 4 * Math.PI);
  return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
}).join(' ');

export function SplashScreen() {
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    const timer = window.setTimeout(() => setScreen('home'), SPLASH_MS);
    return () => window.clearTimeout(timer);
  }, [setScreen]);

  return (
    <div
      className="splash flex h-dvh w-full flex-col items-center justify-center p-6 text-center"
      style={
        {
          '--splash-ms': `${SPLASH_MS}ms`,
          backgroundImage:
            'radial-gradient(circle at 50% 45%, #3a2312 0%, #160d07 65%, #090503 100%)',
        } as CSSProperties
      }
    >
      <p className="mb-3 text-xs font-bold tracking-[0.35em] text-amber-400/80 uppercase">
        — UNA AVENTURA MATEMÁTICA —
      </p>

      <h1 className="indy-title text-6xl font-black uppercase italic sm:text-8xl short:text-6xl">
        MATHRIDER
      </h1>

      <svg
        viewBox={`0 0 ${CURVE_WIDTH} ${CURVE_HEIGHT}`}
        className="mt-8 w-72 shrink-0 overflow-visible short:mt-5"
        aria-hidden="true"
      >
        <path
          d={CURVE_PATH}
          pathLength={1}
          className="splash-curve"
          fill="none"
          stroke="#d99b26"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <circle
          r={5}
          className="splash-ball"
          style={{ offsetPath: `path('${CURVE_PATH}')` }}
          fill="#fef08a"
        />
      </svg>
    </div>
  );
}
