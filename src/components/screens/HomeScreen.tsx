import { useEffect, useState } from 'react';
import { useGameStore, formatRecordTime } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';

const HOME_BACKGROUNDS = [
  '/backgrounds/bg-sine-temple.webp',
  '/backgrounds/bg-fractal-jungle.webp',
  '/backgrounds/bg-gravity-chamber.webp',
  '/backgrounds/bg-infinite-bridge.webp',
  '/backgrounds/bg-chaos-ruins.webp',
];

export function HomeScreen() {
  const levels = useGameStore((s) => s.levels);
  const completedLevels = useGameStore((s) => s.completedLevels);
  const bestRecords = useGameStore((s) => s.bestRecords);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);

  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % HOME_BACKGROUNDS.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, []);

  const completedCount = Object.values(completedLevels).filter(Boolean).length;
  const recordTimes = Object.values(bestRecords).filter(Number.isFinite);
  const bestOverall =
    recordTimes.length > 0 ? Math.min(...recordTimes) : undefined;

  const totalScore = levels.reduce((acc, lvl) => {
    if (!completedLevels[lvl.id]) return acc;
    const t = bestRecords[lvl.id];
    const speedBonus = t !== undefined ? Math.max(0, Math.round((15 - t) * 50)) : 0;
    return acc + 1000 + speedBonus;
  }, 0);

  return (
    <div className="relative flex h-dvh w-full flex-col justify-between overflow-hidden bg-[#120c08] text-[#f5e6c8]">
      {/* Animated Temple Backgrounds Carousel */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {HOME_BACKGROUNDS.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-[2000ms] ease-in-out ${
              idx === bgIndex ? 'scale-105 opacity-100' : 'scale-100 opacity-0'
            }`}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(16, 10, 6, 0.42) 0%, rgba(10, 6, 3, 0.82) 100%)',
          }}
        />
      </div>

      {/* Classic Arcade Top Score Bar */}
      <header className="retro-hud-bar relative z-10 flex items-center justify-between px-6 py-2.5 text-xs font-bold tracking-wider uppercase">
        <div className="flex items-center gap-6">
          <div>
            <span className="text-amber-400/80">PUNTUACIÓN </span>
            <span className="arcade-score text-lg">
              {String(totalScore).padStart(7, '0')}
            </span>
          </div>
          <div>
            <span className="text-amber-400/80">FASES </span>
            <span className="arcade-score text-lg">
              {String(completedCount).padStart(2, '0')}/{levels.length}
            </span>
          </div>
        </div>
        <div>
          <span className="text-amber-400/80">RÉCORD </span>
          <span className="arcade-score text-lg">
            {formatRecordTime(bestOverall)}
          </span>
        </div>
      </header>

      {/* Center Title Screen */}
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center px-6 text-center">
        <h1 className="indy-title text-6xl font-black uppercase italic sm:text-8xl short:text-6xl">
          MATHRIDER
        </h1>

        {/* Arcade Menu Buttons */}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row short:mt-5 short:flex-row">
          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              setScreen('game');
            }}
            className="retro-btn-primary cursor-pointer px-8 py-3 text-sm short:px-5 font-black tracking-[0.18em] uppercase"
          >
            ▶ COMENZAR EXPEDICIÓN
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound(audioEnabled);
              setScreen('game');
              setLevelSelectorOpen(true);
            }}
            className="retro-btn cursor-pointer px-6 py-3 text-sm short:px-5 font-bold tracking-[0.14em] uppercase"
          >
            SELECCIONAR FASE
          </button>
        </div>
      </main>

      {/* Bottom Retro Footer */}
      <footer className="relative z-10 flex items-center justify-end border-t border-amber-900/50 bg-[#120c08]/70 px-6 py-2.5 text-[11px] font-bold tracking-widest text-amber-300/80 uppercase">
        <span>5 MUNDOS · 10 FASES</span>
      </footer>
    </div>
  );
}
