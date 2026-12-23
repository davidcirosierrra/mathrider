import { Mouse, MousePointer2 } from 'lucide-react';
import type { LessonId } from '../../core/tutorial';

type Motion = 'vertical' | 'horizontal' | 'pull' | 'tap' | 'double' | 'pinch';

const MOTION: Record<LessonId, Motion> = {
  height: 'vertical',
  shape: 'vertical',
  launch: 'pull',
  retry: 'tap',
  shift: 'horizontal',
  edge: 'horizontal',
  camera: 'horizontal',
  kind: 'double',
  second: 'horizontal',
  width: 'pinch',
  gravity: 'vertical',
  bounce: 'tap',
  pieces: 'double',
  sticky: 'tap',
  boost: 'tap',
};

const ARROW_ANGLES: Record<Motion, number[]> = {
  vertical: [-90, 90],
  horizontal: [180, 0],
  pinch: [180, 0],
  pull: [155],
  tap: [],
  double: [],
};

/**
 * Mano animada cuyo dedo toca el punto (0, 0) de su contenedor. Nunca recibe
 * toques: el gesto llega a lo que hay debajo.
 */
export function TutorialCue({
  lesson,
  isTouch,
  motion = MOTION[lesson],
}: {
  lesson: LessonId;
  isTouch: boolean;
  motion?: Motion;
}) {
  const isWheel = !isTouch && (lesson === 'shape' || lesson === 'width');

  return (
    <div
      aria-hidden="true"
      data-tutorial-cue={lesson}
      className="pointer-events-none relative h-0 w-0"
    >
      {!isWheel &&
        ARROW_ANGLES[motion].map((angle) => (
          <svg
            key={angle}
            viewBox="0 0 24 24"
            className="absolute h-7 w-7 overflow-visible fill-yellow-300 stroke-black"
            strokeWidth="2.5"
            strokeLinejoin="round"
            style={{
              top: -14,
              left: -14,
              transform: `rotate(${angle}deg) translateX(52px)`,
            }}
          >
            <path d="M5 4 20 12 5 20 9 12Z" />
          </svg>
        ))}

      {isWheel ? (
        <Mouse className="tutorial-tap absolute -top-14 -left-5 h-10 w-10 fill-[#3d2514] text-yellow-300" />
      ) : motion === 'pinch' ? (
        <>
          <Fingertip className="tutorial-pinch-left" />
          <Fingertip className="tutorial-pinch-right" />
        </>
      ) : (
        <div className={`tutorial-${motion} absolute`}>
          {isTouch ? (
            <Hand fingers={lesson === 'shape' || lesson === 'second' ? 2 : 1} />
          ) : (
            <MousePointer2 className="absolute -top-1 -left-1 h-9 w-9 fill-amber-100 text-[#1c0d04]" />
          )}
        </div>
      )}
    </div>
  );
}

function Fingertip({ className }: { className: string }) {
  return (
    <span className={`${className} absolute`}>
      <span className="absolute h-8 w-8 -translate-1/2 rounded-full border-3 border-[#1c0d04] bg-amber-100/90 ring-2 ring-yellow-300" />
    </span>
  );
}

function Hand({ fingers }: { fingers: 1 | 2 }) {
  // Punto de contacto: la punta del índice o el centro entre los dos dedos
  const tipX = fingers === 2 ? 20.5 : 14.5;
  const shape = (
    <>
      {fingers === 2 ? (
        <>
          <rect x="9" y="4" width="11" height="40" rx="5.5" />
          <rect x="21" y="4" width="11" height="40" rx="5.5" />
        </>
      ) : (
        <rect x="9" y="4" width="11" height="40" rx="5.5" />
      )}
      <rect x="9" y="28" width="35" height="30" rx="10" />
      <rect
        x="1"
        y="30"
        width="11"
        height="22"
        rx="5.5"
        transform="rotate(-28 6 41)"
      />
    </>
  );
  return (
    <svg
      viewBox="0 0 48 62"
      className="absolute h-[62px] w-12 overflow-visible"
      style={{ left: -tipX, top: -9 }}
    >
      <g fill="#1c0d04" stroke="#1c0d04" strokeWidth="5">
        {shape}
      </g>
      <g fill="#fef3c7">{shape}</g>
    </svg>
  );
}
