import { useText } from '../../i18n';
import { useEffect, type CSSProperties } from 'react';
import { useGameStore } from '../../store/gameStore';
import { FunctionCurve } from '../ui/FunctionCurve';

const SPLASH_MS = 2400;

export function SplashScreen() {
  const text = useText();
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    // Quien llega con un puente compartido va derecho a él
    const leave = () =>
      setScreen(useGameStore.getState().sharedSegments ? 'game' : 'home');
    const timer = window.setTimeout(leave, SPLASH_MS);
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
        — {text.home.tagline} —
      </p>

      <h1 className="indy-title text-6xl font-black uppercase italic sm:text-8xl short:text-6xl">
        MATHRIDER
      </h1>

      <svg
        viewBox="-8 -28 320 56"
        className="mt-8 w-72 shrink-0 overflow-visible short:mt-5"
        aria-hidden="true"
      >
        <FunctionCurve width={304} amplitude={18} />
      </svg>
    </div>
  );
}
