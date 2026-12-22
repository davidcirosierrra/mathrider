import { WORLD_ORDER, WORLDS, type WorldId } from '../../core/levels';
import { formatRecordTime, useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';
import { Button } from '../ui/Button';
import { CloseIcon, DoneIcon, EnterIcon, StarIcon } from '../ui/icons';

const WORLD_IMAGES: Record<WorldId, string> = {
  'sine-temple': '/backgrounds/bg-sine-temple.webp',
  'fractal-jungle': '/backgrounds/bg-fractal-jungle.webp',
  'gravity-chamber': '/backgrounds/bg-gravity-chamber.webp',
  'infinite-bridge': '/backgrounds/bg-infinite-bridge.webp',
  'chaos-ruins': '/backgrounds/bg-chaos-ruins.webp',
};

export function LevelModal() {
  const isOpen = useGameStore((s) => s.levelSelectorOpen);
  const levels = useGameStore((s) => s.levels);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const completedLevels = useGameStore((s) => s.completedLevels);
  const bestRecords = useGameStore((s) => s.bestRecords);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const selectLevel = useGameStore((s) => s.selectLevel);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#0e0906]">
      {/* Top Header */}
      <header className="retro-hud-bar flex shrink-0 items-center justify-between px-6 py-3 short:pr-[calc(16px+var(--safe-right))] short:pl-[calc(16px+var(--safe-left))] short:py-1.5">
        <div>
          <h2 className="indy-title text-2xl font-black uppercase italic sm:text-3xl short:text-xl">
            MAPA DE EXPEDICIÓN
          </h2>
        </div>

        <Button icon={CloseIcon} onClick={() => setLevelSelectorOpen(false)}>
          Cerrar
        </Button>
      </header>

      {/* Visual Temple Worlds Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6 short:pr-[calc(16px+var(--safe-right))] short:pl-[calc(16px+var(--safe-left))] short:py-3">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 md:grid-cols-2 short:grid-cols-2 short:gap-3 lg:grid-cols-3">
          {WORLD_ORDER.map((worldId, wIdx) => {
            const world = WORLDS[worldId];
            const bgImg = WORLD_IMAGES[worldId];
            const worldLevels = levels
              .map((lvl, idx) => ({ lvl, idx }))
              .filter(({ lvl }) => lvl.worldId === worldId);

            return (
              <section
                key={worldId}
                className="group relative flex flex-col justify-between overflow-hidden retro-box"
              >
                {/* Illustrated Temple Header Banner */}
                <div className="relative h-36 w-full overflow-hidden short:h-20">
                  <img
                    src={bgImg}
                    alt={world.name}
                    className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#18100a] via-[#18100a]/40 to-transparent" />
                  <div className="absolute bottom-2.5 left-4 right-4">
                    <div className="text-[10px] font-bold tracking-[0.25em] text-amber-400 uppercase drop-shadow">
                      MUNDO {wIdx + 1} · {world.subtitle}
                    </div>
                    <h3 className="text-lg font-black tracking-wide text-amber-50 drop-shadow-[0_2px_4px_#000]">
                      {world.name}
                    </h3>
                  </div>
                </div>

                {/* Stage Buttons */}
                <div className="flex flex-col gap-2 p-3.5 short:gap-1.5 short:p-2">
                  {worldLevels.map(({ lvl, idx }) => {
                    const isCurrent = idx === currentLevelIndex;
                    const isCompleted = Boolean(completedLevels[lvl.id]);
                    const record = bestRecords[lvl.id];

                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => {
                          playClickSound(audioEnabled);
                          selectLevel(idx);
                        }}
                        aria-pressed={isCurrent}
                        className="retro-btn flex cursor-pointer items-center justify-between px-3.5 py-2 text-left short:px-2.5 short:py-1"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center text-xs font-black ${
                              isCompleted
                                ? 'bg-emerald-600 text-white'
                                : isCurrent
                                  ? 'bg-amber-500 text-[#120c08]'
                                  : 'bg-[#120c08] text-amber-400 border border-amber-800/80'
                            }`}
                          >
                            {isCompleted ? (
                              <DoneIcon className="h-4 w-4 stroke-[3]" />
                            ) : (
                              String(lvl.number).padStart(2, '0')
                            )}
                          </span>

                          <div>
                            <div className="text-sm font-bold leading-tight">
                              {lvl.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-300/80">
                              <StarIcon
                                className={`h-3 w-3 ${
                                  record !== undefined
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-amber-700'
                                }`}
                              />
                              <span>{formatRecordTime(record)}</span>
                            </div>
                          </div>
                        </div>

                        <EnterIcon className="h-5 w-5 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
