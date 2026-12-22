import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';

export function SplashScreen() {
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setScreen('home');
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [setScreen]);

  return (
    <div
      onClick={() => setScreen('home')}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') setScreen('home');
      }}
      className="flex h-dvh w-full cursor-pointer flex-col items-center justify-center bg-[#120c08] p-6 text-center"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 45%, #3a2312 0%, #160d07 65%, #090503 100%)',
      }}
    >
      <div className="flex flex-col items-center">
        <p className="mb-3 text-xs font-bold tracking-[0.35em] text-amber-400/80 uppercase">
          — UNA AVENTURA MATEMÁTICA —
        </p>

        <h1 className="indy-title text-6xl font-black uppercase italic sm:text-8xl short:text-6xl">
          MATHRIDER
        </h1>

        {/* Retro loading bar */}
        <div className="mt-10 h-3 shrink-0 short:mt-6 w-64 border-2 border-[#c98f3a] bg-[#0a0604] p-0.5 shadow-[3px_3px_0_#000]">
          <div className="h-full w-full animate-pulse bg-gradient-to-r from-amber-600 via-yellow-400 to-orange-500" />
        </div>

        <p className="mt-6 animate-pulse text-xs font-bold tracking-[0.25em] text-amber-300 uppercase">
          PULSA PARA CONTINUAR
        </p>
      </div>
    </div>
  );
}
