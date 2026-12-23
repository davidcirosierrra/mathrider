import { WORLD_ORDER, WORLDS, type WorldId } from '../../core/levels';

/** Fondo de los menús: el templo de un mundo, oscurecido, que funde al cambiar. */
export function WorldBackdrop({
  worldId,
  fadeMs,
}: {
  worldId: WorldId;
  fadeMs: number;
}) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {WORLD_ORDER.map((id) => (
        <img
          key={id}
          src={WORLDS[id].background}
          alt=""
          style={{ transitionDuration: `${fadeMs}ms` }}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-all ease-in-out ${
            id === worldId ? 'scale-105 opacity-100' : 'scale-100 opacity-0'
          }`}
        />
      ))}
      <div className="home-veil absolute inset-0" />
    </div>
  );
}
