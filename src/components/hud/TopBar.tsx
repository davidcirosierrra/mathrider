import { getStageText, useText } from '../../i18n';
import { LEVELS } from '../../core/levels';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { getTotalScore } from '../../core/progress';
import { Button, IconButton } from '../ui/Button';
import { PapyrusEquation } from '../ui/PapyrusEquation';
import { RunTime } from './RunTime';
import { HelpIcon, HomeIcon, LevelsIcon, SettingsIcon } from '../ui/icons';

export function TopBar() {
  const text = useText();
  const attempts = useGameStore((s) => s.attempts);
  const status = useGameStore((s) => s.status);
  const progress = useGameStore((s) => s.progress);
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const openHelp = useGameStore((s) => s.openHelp);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  const level = useCurrentLevel();
  const bestTime = progress[level.id]?.time;

  const totalScore = getTotalScore(progress);

  return (
    <header className="retro-hud-bar pointer-events-auto fixed inset-x-0 top-0 z-20 flex h-12 items-center justify-between gap-3 px-2.5 text-xs uppercase md:px-4">
      {/* Left: Title + Stage */}
      <div className="flex min-w-0 items-center gap-2.5 md:gap-4">
        <span className="indy-title text-base font-black italic md:text-xl">
          MATHRIDER
        </span>
        <span className="hidden truncate border-l border-amber-800/70 pl-2.5 font-bold tracking-wider text-amber-200 sm:inline md:pl-3">
          {text.hud.levelOf(
            String(level.number).padStart(2, '0'),
            LEVELS.length
          )}{' '}
          ·{' '}
          <span className="text-amber-400">
            {getStageText(text, level).name}
          </span>
        </span>
      </div>

      {/* Center: Classic Arcade Numeric Counters */}
      <div className="flex shrink-0 items-center gap-3 md:gap-5">
        <PapyrusEquation
          level={level}
          found={collectedRelics}
          isLanding
          className="text-base normal-case md:text-lg"
        />

        <div className="flex items-baseline gap-1">
          <span className="text-[10px] font-bold text-amber-400/80">
            {text.hud.pointsShort}
          </span>
          <span className="arcade-score text-sm md:text-lg">
            {String(totalScore).padStart(6, '0')}
          </span>
        </div>

        <div className="hidden items-baseline gap-1 md:flex">
          <span className="text-[10px] font-bold text-amber-400/80">
            {text.hud.attemptsShort}
          </span>
          <span className="arcade-score text-sm md:text-lg">
            {String(attempts).padStart(2, '0')}
          </span>
        </div>

        <div className="hidden items-baseline gap-1 sm:flex">
          <span className="text-[10px] font-bold text-amber-400/80">
            {status === 'running' ? text.common.time : text.common.record}
          </span>
          <span className="arcade-score text-sm md:text-lg">
            {status === 'running' ? <RunTime /> : formatRecordTime(bestTime)}
          </span>
        </div>
      </div>

      {/* Right: Compact Retro Icon Buttons */}
      <div className="flex shrink-0 items-center gap-1 md:gap-1.5">
        <Button
          icon={LevelsIcon}
          size="sm"
          onClick={() => setLevelSelectorOpen(true)}
        >
          {text.common.levels}
        </Button>
        <IconButton
          label={text.common.home}
          size="sm"
          onClick={() => {
            resetRun();
            setScreen('home');
          }}
        >
          <HomeIcon />
        </IconButton>
        <IconButton label={text.common.help} size="sm" onClick={openHelp}>
          <HelpIcon />
        </IconButton>
        <IconButton
          label={text.common.settings}
          size="sm"
          onClick={() => setSettingsOpen(true)}
        >
          <SettingsIcon />
        </IconButton>
      </div>
    </header>
  );
}
