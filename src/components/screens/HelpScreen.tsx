import { useText } from '../../i18n';
import { useState } from 'react';
import { HELP_PAGES, isLateStep } from '../../core/help';
import { PHYSICS_FROM_LEVEL } from '../../core/physicsControls';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { Button, IconButton, TextButton } from '../ui/Button';
import { CloseIcon, NextIcon, StartIcon } from '../ui/icons';
import { WorldBackdrop } from '../ui/WorldBackdrop';
import { HelpStage } from './HelpStage';

/** Cómo se juega, en dos pantallas: el tiro y el tramo. */
export function HelpScreen() {
  const text = useText();
  const closeHelp = useGameStore((s) => s.closeHelp);
  const setScreen = useGameStore((s) => s.setScreen);
  const { worldId } = useCurrentLevel();
  const isTouch = useCoarsePointer();
  const [pageIndex, setPageIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  /** Lo ha elegido el jugador: se repite en vez de pasar al siguiente. */
  const [isPinned, setIsPinned] = useState(false);

  const page = HELP_PAGES[pageIndex]!;
  const stepId = page.steps[stepIndex]!;
  const step = text.help.steps[stepId];

  const openPage = (index: number) => {
    setPageIndex(index);
    setStepIndex(0);
    setIsPinned(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={text.common.help}
      className="home-enter fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#120c08] text-[#f5e6c8]"
    >
      <WorldBackdrop worldId={worldId} fadeMs={600} />

      <header className="relative z-10 flex shrink-0 items-center justify-between pt-3 pr-[calc(16px+var(--safe-right))] pl-[calc(24px+var(--safe-left))] short:pt-1.5">
        <h2 className="flex items-baseline gap-7">
          {HELP_PAGES.map(({ id }, index) => (
            <button
              key={id}
              type="button"
              aria-pressed={index === pageIndex}
              onClick={() => openPage(index)}
              className={`indy-title cursor-pointer text-4xl leading-normal font-black uppercase italic transition-opacity short:text-2xl short:leading-normal ${
                index === pageIndex ? '' : 'opacity-40'
              }`}
            >
              {text.help.pages[id]}
            </button>
          ))}
        </h2>
        <IconButton label={text.common.close} isFloating onClick={closeHelp}>
          <CloseIcon />
        </IconButton>
      </header>

      <div className="min-h-0 flex-1" />

      <HelpStage
        key={page.id}
        page={page.id}
        step={stepId}
        onEnd={() => {
          if (!isPinned) setStepIndex((stepIndex + 1) % page.steps.length);
        }}
      />
      <p className="over-image relative flex h-7 items-center justify-center gap-3 text-sm font-bold whitespace-nowrap text-amber-100 md:text-base">
        {isTouch ? step.touch : step.mouse}
        {isLateStep(stepId) && (
          <span className="text-xs text-amber-300">
            {text.help.fromLevel(PHYSICS_FROM_LEVEL)}
          </span>
        )}
      </p>

      <footer className="relative flex shrink-0 items-center justify-between gap-4 pt-1 pr-[calc(16px+var(--safe-right))] pb-6 pl-[calc(24px+var(--safe-left))] short:pb-2">
        <div className="over-image flex min-w-0 flex-1 justify-center gap-x-5 text-xs md:gap-x-8 md:text-sm short:gap-x-4 short:text-xs short:max-sm:gap-x-2 short:max-sm:text-[10px]">
          {page.steps.map((id, index) => (
            <TextButton
              key={id}
              isSelected={index === stepIndex}
              onClick={() => {
                setStepIndex(index);
                setIsPinned(true);
              }}
            >
              {text.help.steps[id].label}
            </TextButton>
          ))}
        </div>
        {pageIndex === 0 ? (
          <Button
            icon={NextIcon}
            isForward
            isPrimary
            onClick={() => openPage(1)}
          >
            {text.help.pages.segment}
          </Button>
        ) : (
          <Button
            icon={StartIcon}
            isPrimary
            onClick={() => {
              closeHelp();
              setScreen('game');
            }}
          >
            {text.common.play}
          </Button>
        )}
      </footer>
    </div>
  );
}
