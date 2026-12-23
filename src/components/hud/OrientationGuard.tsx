import { RotateCw, Smartphone } from 'lucide-react';

export function OrientationGuard() {
  return (
    <div
      className="portrait-lock-overlay fixed inset-0 z-[100] items-center justify-center bg-[#120c08] p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Gira tu dispositivo a horizontal"
    >
      <div className="retro-box flex max-h-full w-full max-w-sm flex-col items-center overflow-y-auto px-6 py-8 text-center">
        <div className="relative mb-5 flex h-20 w-20 items-center justify-center border-2 border-amber-600/80 bg-[#1a110a] shadow-[3px_3px_0_#000]">
          <Smartphone className="phone-rotate-icon h-11 w-11 text-yellow-400" />
          <RotateCw className="absolute -right-2 -bottom-2 h-6 w-6 border border-amber-500 bg-[#3d2514] p-1 text-amber-200" />
        </div>

        <p className="text-[11px] font-bold tracking-[0.26em] text-amber-400 uppercase">
          MODO HORIZONTAL REQUERIDO
        </p>

        <h2 className="indy-title mt-1.5 text-3xl font-black uppercase italic">
          GIRA TU DISPOSITIVO
        </h2>

        <p className="mt-3 text-xs leading-relaxed text-amber-100/85">
          <span className="font-bold text-yellow-300">MathRider</span> se juega
          en formato apaisado para ver todo el puente matemático y los
          controles.
        </p>

        <div className="mt-5 border-t border-amber-800/70 pt-3 text-[10px] font-bold tracking-widest text-amber-400/90 uppercase">
          ROTA LA PANTALLA 90° PARA CONTINUAR
        </div>
      </div>
    </div>
  );
}
