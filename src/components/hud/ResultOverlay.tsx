import { getStageText, useText } from '../../i18n';
import { useEffect, type ReactNode } from 'react';
import { LEVELS } from '../../core/levels';
import { encodeSharedBridge } from '../../core/sharedBridge';
import { findPendingLevel } from '../../core/progress';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import type { WinSummary } from '../../store/slices/runSlice';
import { formatRecordTime } from '../../utils/format';
import { vibrate } from '../../utils/vibration';
import { ShareButton } from '../ui/ShareButton';
import { Button } from '../ui/Button';
import { PapyrusEquation } from '../ui/PapyrusEquation';
import { LevelsIcon, NextIcon, RetryIcon } from '../ui/icons';
import { Actions, Overlay, OVERLAY_TITLE, Stat, Stats } from '../ui/Overlay';
import { Stars } from '../ui/Stars';
import { PhysicsVectors } from '../ui/PhysicsVectors';
import { PiecewiseFormula } from '../ui/PiecewiseFormula';

export function ResultOverlay() {
  const status = useGameStore((s) => s.status);
  const lastWin = useGameStore((s) => s.lastWin);

  if (status === 'failed') return <Defeat />;
  if (status === 'won' && lastWin) return <Victory win={lastWin} />;
  return null;
}

function Defeat() {
  const text = useText();
  const attempts = useGameStore((s) => s.attempts);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const failedIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const resetRun = useGameStore((s) => s.resetRun);

  useEffect(() => {
    vibrate([80, 40, 120]);
  }, []);

  return (
    <Result
      label={text.result.defeatLabel}
      isShaking
      title={
        <h2 className={`defeat-title ${OVERLAY_TITLE}`}>
          {text.result.defeat}
        </h2>
      }
      failedIndex={failedIndex}
      stats={
        <>
          <Stat label={text.common.attempts}>{attempts}</Stat>
          <Stat label={text.common.time}>{formatRecordTime(elapsedTime)}</Stat>
        </>
      }
    >
      <LevelsButton />
      <Button icon={RetryIcon} size="lg" isPrimary onClick={resetRun}>
        {text.result.retry}
      </Button>
    </Result>
  );
}

function Victory({ win }: { win: WinSummary }) {
  const text = useText();
  const level = useCurrentLevel();
  const nextLevel = useGameStore((s) => s.nextLevel);
  const resetRun = useGameStore((s) => s.resetRun);
  const setScreen = useGameStore((s) => s.setScreen);
  const isAllDone = useGameStore(
    (s) => findPendingLevel(s.progress, LEVELS) === undefined
  );
  // La ecuación solo se dice si se ha completado en este tiro
  const shared =
    win.stars === 3
      ? text.share.discovery(getStageText(text, level).equation)
      : text.share.win(getStageText(text, level).name);
  const bridgeUrl = useGameStore(
    ({ currentLevelIndex, segments, ...run }) =>
      `${window.location.origin}/${encodeSharedBridge({
        levelIndex: currentLevelIndex,
        segments,
        launch: {
          speed: run.initialSpeed,
          angle: run.launchAngle,
          gravity: run.gravity,
          restitution: run.restitution,
        },
      })}`
  );
  const showEnding =
    win.isGameCompleted || (isAllDone && level.number === LEVELS.length);

  return (
    <Result
      label={text.result.winLabel}
      title={
        <>
          <h2 className={`indy-title ${OVERLAY_TITLE}`}>{text.result.win}</h2>
          <Stars earned={win.stars} starClass="h-9 w-9 short:h-7 short:w-7" />
        </>
      }
      stats={
        <>
          <Stat label={text.common.points}>+{win.score}</Stat>
          <Stat label={text.common.time}>{formatRecordTime(win.time)}</Stat>
          {win.isBorrowed && (
            <span className="text-yellow-300">{text.share.borrowed}</span>
          )}
          {win.isNewRecord && (
            <span className="text-yellow-300">{text.result.newRecord}</span>
          )}
        </>
      }
    >
      <Button icon={RetryIcon} size="lg" onClick={resetRun}>
        {text.result.retry}
      </Button>
      <LevelsButton />
      <ShareButton
        size="lg"
        isCompact
        message={text.share.bridgeAnd(shared)}
        url={bridgeUrl}
      />
      <Button
        icon={NextIcon}
        size="lg"
        isPrimary
        isForward
        onClick={() => {
          if (!showEnding) return nextLevel();
          resetRun();
          setScreen('ending');
        }}
      >
        {showEnding ? text.common.seeEnding : text.result.next}
      </Button>
    </Result>
  );
}

/** Lo común a ganar y perder: la jugada entera. */
function Result({
  label,
  title,
  stats,
  failedIndex,
  isShaking,
  children,
}: {
  label: string;
  title: ReactNode;
  stats: ReactNode;
  failedIndex?: number | null;
  isShaking?: boolean;
  children: ReactNode;
}) {
  const level = useCurrentLevel();
  const text = useText();
  const stage = getStageText(text, level);
  const found = useGameStore((s) => s.collectedRelics);
  const segments = useGameStore((s) => s.segments);
  const speed = useGameStore((s) => s.initialSpeed);
  const angle = useGameStore((s) => s.launchAngle);
  const gravity = useGameStore((s) => s.gravity);
  const restitution = useGameStore((s) => s.restitution);

  return (
    <Overlay
      label={label}
      isShaking={isShaking}
      actions={<Actions>{children}</Actions>}
    >
      <div className="text-center">
        <div className="flex items-center justify-center gap-5 short:gap-4">
          {title}
        </div>
        <p className="text-sm font-bold tracking-wider text-amber-300 uppercase short:text-xs">
          {text.hud.level(String(level.number).padStart(2, '0'))} · {stage.name}
        </p>
      </div>

      <div className="flex flex-col gap-3 text-xl font-bold short:gap-1.5 short:text-base">
        <PiecewiseFormula
          bridge={segments}
          failedIndex={failedIndex}
          hasRanges
        />
        <PhysicsVectors launch={{ speed, angle, gravity, restitution }} />
      </div>

      {/* La de los premios: con su nombre solo si está entera */}
      <p className="flex items-center gap-4 text-xs font-bold tracking-wider text-amber-300 uppercase">
        {found.every(Boolean) ? stage.equation : text.common.equation}
        <PapyrusEquation
          level={level}
          found={found}
          className="text-2xl tracking-normal normal-case short:text-lg"
        />
      </p>

      <Stats>{stats}</Stats>
    </Overlay>
  );
}

function LevelsButton() {
  const text = useText();
  const resetRun = useGameStore((s) => s.resetRun);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  return (
    <Button
      icon={LevelsIcon}
      size="lg"
      onClick={() => {
        resetRun();
        setLevelSelectorOpen(true);
      }}
    >
      {text.common.levels}
    </Button>
  );
}
