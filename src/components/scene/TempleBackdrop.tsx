import { WORLDS } from '../../core/levels';
import { useCurrentLevel } from '../../store/gameStore';

export function TempleBackdrop() {
  const level = useCurrentLevel();
  const bgUrl = WORLDS[level.worldId].background;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#120c08]"
      aria-hidden="true"
    >
      <img
        src={bgUrl}
        alt=""
        className="h-full w-full object-cover object-center brightness-90 saturate-[.85] transition-opacity duration-500"
      />
      {/* Más apagado que la escena, para que tramos y trampas se recorten */}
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
