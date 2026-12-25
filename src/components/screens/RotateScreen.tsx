import { useText } from '../../i18n';
import { WORLDS } from '../../core/levels';
import { FunctionCurve } from '../ui/FunctionCurve';

/** Tapa el juego mientras el móvil está en vertical. */
export function RotateScreen() {
  const text = useText();
  return (
    <div
      className="home-enter fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#120c08] p-6 text-center"
      role="dialog"
      aria-modal="true"
      aria-label={text.rotate}
    >
      <img
        src={WORLDS['sine-temple'].background}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="home-veil absolute inset-0" />

      <svg
        viewBox="0 0 200 200"
        className="rotate-phone relative w-52 shrink-0"
        aria-hidden="true"
      >
        <g className="rotate-phone-body" fill="none" stroke="#d99b26">
          {/* Tumbado: es como queda al acabar de girar */}
          <rect
            x={8}
            y={52}
            width={184}
            height={96}
            rx={14}
            strokeWidth={2.5}
            fill="#120c08"
            fillOpacity={0.6}
          />
          <path d="M180 90v20" strokeWidth={2.5} strokeLinecap="round" />
        </g>
        <g transform="translate(30 100)">
          <FunctionCurve width={134} amplitude={20} />
        </g>
      </svg>

      <h2 className="indy-title relative mt-4 text-4xl leading-normal font-black uppercase italic">
        {text.rotate}
      </h2>
    </div>
  );
}
