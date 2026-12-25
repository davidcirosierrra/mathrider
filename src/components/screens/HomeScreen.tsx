import { useText } from '../../i18n';
import { useEffect, useState } from 'react';
import { LEVELS, WORLD_ORDER, type WorldId } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { getTotalScore } from '../../core/progress';
import { Button } from '../ui/Button';
import {
  AboutIcon,
  HelpIcon,
  LevelsIcon,
  SettingsIcon,
  StartIcon,
} from '../ui/icons';
import { ShareButton } from '../ui/ShareButton';
import { WorldBackdrop } from '../ui/WorldBackdrop';

export function HomeScreen() {
  const text = useText();
  const progress = useGameStore((s) => s.progress);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);

  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setAboutOpen = useGameStore((s) => s.setAboutOpen);
  const openHelp = useGameStore((s) => s.openHelp);

  const [worldId, setWorldId] = useState<WorldId>('sine-temple');

  useEffect(() => {
    const interval = window.setInterval(() => {
      setWorldId(
        (id) =>
          WORLD_ORDER[(WORLD_ORDER.indexOf(id) + 1) % WORLD_ORDER.length] ?? id
      );
    }, 4500);
    return () => window.clearInterval(interval);
  }, []);

  const completedCount = Object.keys(progress).length;
  const times = Object.values(progress).map(({ time }) => time);
  const bestOverall = times.length > 0 ? Math.min(...times) : undefined;

  const totalScore = getTotalScore(progress);

  return (
    <div className="home-enter relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#120c08] text-[#f5e6c8]">
      <WorldBackdrop worldId={worldId} fadeMs={2000} />

      {/* Marcador, suelto sobre la imagen */}
      <header className="over-image absolute inset-x-0 top-0 z-10 flex items-center justify-between py-2.5 pr-[calc(24px+var(--safe-right))] pl-[calc(24px+var(--safe-left))] text-xs font-bold tracking-wider uppercase">
        <div className="flex items-center gap-6">
          <div>
            <span className="text-amber-300">{text.home.score} </span>
            <span className="arcade-score text-lg">
              {String(totalScore).padStart(7, '0')}
            </span>
          </div>
          <div>
            <span className="text-amber-300">{text.common.levels} </span>
            <span className="arcade-score text-lg">
              {String(completedCount).padStart(2, '0')}/{LEVELS.length}
            </span>
          </div>
        </div>
        <div>
          <span className="text-amber-300">{text.common.record} </span>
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
          <Button
            icon={StartIcon}
            size="lg"
            isPrimary
            onClick={() => setScreen('game')}
          >
            {text.home.start}
          </Button>
          <Button
            icon={LevelsIcon}
            size="lg"
            onClick={() => setLevelSelectorOpen(true)}
          >
            {text.common.levels}
          </Button>
          <Button icon={HelpIcon} size="lg" onClick={openHelp}>
            {text.common.help}
          </Button>
        </div>
        <div className="mt-3 flex gap-3">
          <Button icon={SettingsIcon} onClick={() => setSettingsOpen(true)}>
            {text.common.settings}
          </Button>
          <Button icon={AboutIcon} onClick={() => setAboutOpen(true)}>
            {text.about.title}
          </Button>
          <ShareButton message={text.share.game} />
        </div>
      </main>
    </div>
  );
}
