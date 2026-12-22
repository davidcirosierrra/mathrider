import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { useHandLesson } from '../../hooks/useLesson';
import { useCameraView } from '../../store/cameraView';
import { TutorialCue } from './TutorialCue';

const RAD_PER_PX = 0.012;
const TAP_SLOP = 6;
const KEY_STEP = 0.1;

const KEY_DELTAS: Record<string, [number, number]> = {
  ArrowLeft: [KEY_STEP, 0],
  ArrowRight: [-KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
  ArrowDown: [0, -KEY_STEP],
};

/** Giroscopio: arrastrarlo gira el escenario y un toque lo centra. */
export function CameraDial() {
  const azimuth = useCameraView((s) => s.azimuth);
  const polar = useCameraView((s) => s.polar);
  const rig = useCameraView((s) => s.rig);
  const isTaught = useHandLesson() === 'camera';
  const isTouch = useCoarsePointer();
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    travel: number;
  } | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 };
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    const wasTap = d.travel < TAP_SLOP;
    d.travel += Math.hypot(dx, dy);
    if (wasTap && d.travel < TAP_SLOP) return;
    rig?.rotate(-dx * RAD_PER_PX, -dy * RAD_PER_PX);
  };

  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    if (e.type === 'pointerup' && d.travel < TAP_SLOP) rig?.center();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const delta = KEY_DELTAS[e.key];
    if (delta) rig?.rotate(...delta);
    else if (e.key === 'Enter' || e.key === ' ') rig?.center();
    else return;
    e.preventDefault();
  };

  const ring = 'absolute inset-0 rounded-full border-2';

  return (
    <button
      type="button"
      aria-label="Girar el escenario; un toque lo centra"
      title="Arrastra para girar el escenario, toca para centrarlo"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className="fixed top-16 right-4 z-21 h-15 w-15 cursor-grab touch-none rounded-full border-2 border-amber-600/80 bg-black/55 p-2 select-none active:cursor-grabbing active:border-yellow-300 short:top-auto short:right-[calc(28px+var(--safe-right))] short:bottom-16 short:group-has-[[data-adjust-open]]/game:bottom-31"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none relative block h-full w-full transform-3d"
        style={{
          transform: `rotateX(calc(-20deg + ${polar}rad)) rotateY(calc(20deg - ${azimuth}rad))`,
        }}
      >
        <span className={`${ring} border-amber-200/90`} />
        <span className={`${ring} rotate-y-90 border-amber-500`} />
        <span className={`${ring} rotate-x-90 border-yellow-300`} />
        <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-1/2 rounded-full bg-yellow-300" />
      </span>
      {isTaught && (
        <span className="pointer-events-none absolute top-1/2 left-1/2">
          <TutorialCue lesson="camera" isTouch={isTouch} />
        </span>
      )}
    </button>
  );
}
