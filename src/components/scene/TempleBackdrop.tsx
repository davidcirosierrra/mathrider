import { getLevelByIndex, type WorldId } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';

const WORLD_BACKGROUNDS: Record<WorldId, string> = {
  'sine-temple': '/backgrounds/bg-sine-temple.webp',
  'fractal-jungle': '/backgrounds/bg-fractal-jungle.webp',
  'gravity-chamber': '/backgrounds/bg-gravity-chamber.webp',
  'infinite-bridge': '/backgrounds/bg-infinite-bridge.webp',
  'chaos-ruins': '/backgrounds/bg-chaos-ruins.webp',
};

export function TempleBackdrop() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const level = getLevelByIndex(currentLevelIndex);
  const bgUrl = WORLD_BACKGROUNDS[level.worldId];

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#120c08]"
      aria-hidden="true"
    >
      <img
        src={bgUrl}
        alt=""
        className="h-full w-full object-cover object-center transition-opacity duration-500"
      />
      {/* Subtle dark vignette so 3D platforms, bridge and Möbius pop clearly */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 52%, rgba(12, 7, 4, 0.14) 30%, rgba(10, 5, 2, 0.62) 100%)',
        }}
      />
    </div>
  );
}
