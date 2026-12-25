import { getStageText, useText } from '../../i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { layoutLevelMap } from '../../core/levelMap';
import { getLevelByIndex, LEVELS, WORLD_ORDER } from '../../core/levels';
import { findPendingLevel } from '../../core/progress';
import { useMapSize } from '../../hooks/useMapSize';
import { useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { playClickSound } from '../../utils/sound';
import { Button, IconButton } from '../ui/Button';
import { FamousEquation } from '../ui/FamousEquation';
import { CurveBall, CurveLine } from '../ui/FunctionCurve';
import { CloseIcon, StarIcon, StartIcon } from '../ui/icons';
import { Stars } from '../ui/Stars';
import { WorldBackdrop } from '../ui/WorldBackdrop';

const NODE_RADIUS = 19;

/** Desde la portada propone lo que falta; en partida, la fase en juego. */
function getInitialIndex(): number {
  const { screen, progress, currentLevelIndex } = useGameStore.getState();
  if (screen === 'game') return currentLevelIndex;
  return findPendingLevel(progress, LEVELS) ?? currentLevelIndex;
}

/** Selector de fases: todas sobre la curva de una función. */
export function LevelMap() {
  const text = useText();
  const progress = useGameStore((s) => s.progress);
  const selectLevel = useGameStore((s) => s.selectLevel);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const isAllDone = findPendingLevel(progress, LEVELS) === undefined;
  const [selectedIndex, setSelectedIndex] = useState(getInitialIndex);

  const mapRef = useRef<HTMLDivElement>(null);
  const size = useMapSize(mapRef);
  const layout = useMemo(
    () => (size ? layoutLevelMap(LEVELS.length, size) : null),
    [size]
  );

  const selected = getLevelByIndex(selectedIndex);
  const selectedPoint = layout?.points[selectedIndex];

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPoint) return;
    map.scrollTo({
      left: selectedPoint.x - map.clientWidth / 2,
      behavior: 'smooth',
    });
  }, [selectedPoint]);

  const play = () => {
    selectLevel(selectedIndex);
    setScreen('game');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={text.map.title}
      className="home-enter fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#120c08] text-[#f5e6c8]"
    >
      <WorldBackdrop worldId={selected.worldId} fadeMs={600} />

      <header className="relative flex shrink-0 items-center justify-between pt-3 pr-[calc(16px+var(--safe-right))] pl-[calc(24px+var(--safe-left))] short:pt-1.5">
        <h2 className="indy-title text-4xl leading-normal font-black uppercase italic short:text-2xl short:leading-normal">
          {text.map.title}
        </h2>
        <div className="flex items-center gap-2">
          {isAllDone && (
            <Button
              icon={StarIcon}
              onClick={() => {
                resetRun();
                setLevelSelectorOpen(false);
                setScreen('ending');
              }}
            >
              {text.common.seeEnding}
            </Button>
          )}
          <IconButton
            label={text.common.close}
            isFloating
            onClick={() => setLevelSelectorOpen(false)}
          >
            <CloseIcon />
          </IconButton>
        </div>
      </header>

      <div
        ref={mapRef}
        className="level-map relative min-h-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-contain pr-[var(--safe-right)] pl-[var(--safe-left)]"
      >
        {layout && selectedPoint && (
          <div
            className="absolute inset-y-0 left-0"
            style={{ width: layout.width }}
          >
            <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
              <CurveLine path={layout.path} />
              {layout.points.map(({ x, y }, index) => (
                <circle
                  key={getLevelByIndex(index).id}
                  cx={x}
                  cy={y}
                  r={NODE_RADIUS}
                  fill={
                    getLevelByIndex(index).id in progress
                      ? '#d99b26'
                      : '#1c110a'
                  }
                  stroke="#d99b26"
                  strokeWidth={2.5}
                />
              ))}
              <CurveBall
                path={layout.path}
                radius={NODE_RADIUS + 5}
                distance={selectedPoint.distance}
              />
            </svg>

            {layout.points.map(({ x, y }, index) => {
              const level = getLevelByIndex(index);
              const record = progress[level.id];
              const isSelected = index === selectedIndex;
              const isDark = isSelected || record !== undefined;
              return (
                <button
                  key={level.id}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={text.map.level(
                    level.number,
                    getStageText(text, level).name,
                    record?.stars ?? 0
                  )}
                  onClick={() => {
                    playClickSound();
                    if (isSelected) play();
                    else setSelectedIndex(index);
                  }}
                  style={{ left: x, top: y }}
                  className="absolute h-18 w-14 -translate-x-1/2 -translate-y-7 cursor-pointer"
                >
                  {/* Se oscurece cuando llega la bola, no antes */}
                  <span
                    className={`absolute inset-x-0 top-0 flex h-14 items-center justify-center font-[family-name:var(--font-title)] text-lg transition-colors ${
                      isDark ? 'text-[#1c0d04]' : 'text-amber-300'
                    } ${isSelected ? 'delay-[450ms]' : ''}`}
                  >
                    {level.number}
                  </span>
                  <span className="absolute inset-x-0 top-[54px] flex justify-center">
                    <Stars
                      earned={record?.stars ?? 0}
                      starClass="h-3.5 w-3.5"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <footer className="over-image relative flex shrink-0 items-end justify-between gap-4 pt-2 pr-[calc(24px+var(--safe-right))] pb-6 pl-[calc(24px+var(--safe-left))] short:pb-4">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wider text-amber-300 uppercase">
            {text.map.world(WORLD_ORDER.indexOf(selected.worldId) + 1)} ·{' '}
            {text.worlds[selected.worldId]}
          </p>
          <p className="truncate text-2xl font-bold text-amber-50 short:text-xl">
            {getStageText(text, selected).name}
          </p>
        </div>
        {/* Tres estrellas son todas las reliquias en un tiro */}
        {progress[selected.id]?.stars === 3 && (
          <FamousEquation
            equation={selected.equation}
            className="mb-1 text-2xl short:text-xl"
          />
        )}
        <div className="flex shrink-0 items-center gap-5">
          <p className="text-xs font-bold tracking-wider uppercase">
            <span className="text-amber-300">{text.common.record} </span>
            <span className="arcade-score text-lg">
              {formatRecordTime(progress[selected.id]?.time)}
            </span>
          </p>
          <Button icon={StartIcon} size="lg" isPrimary onClick={play}>
            {text.common.play}
          </Button>
        </div>
      </footer>
    </div>
  );
}
