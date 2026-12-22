import { useEffect, useState, type ReactNode } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { getLevelByIndex } from '../../core/levels';
import { SEGMENT_META, type EvaluatedSegment } from '../../core/piecewise';
import { flashKind, useEditFeedback } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';
import { KindIcon } from './KindIcon';
import { CustomExprInput, SegmentSliders } from './SegmentControls';

type View = 'closed' | 'kinds' | 'sliders';

/** Menú del tramo en móvil: un botón que se abre en funciones y ajustes. */
export function SideMenu({ item }: { item: EvaluatedSegment }) {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const equationError = useGameStore((s) => s.equationError);
  const setSegmentKind = useGameStore((s) => s.setSegmentKind);
  const [view, setView] = useState<View>('closed');

  // Tocar la escena lo cierra: abierto tapa parte del puente
  useEffect(
    () =>
      useEditFeedback.subscribe((state) => {
        if (state.isTouching) setView('closed');
      }),
    []
  );

  const { segment, index } = item;
  const { allowedKinds } = getLevelByIndex(currentLevelIndex);
  const isOpen = view !== 'closed';
  const isCustom = segment.kind === 'custom';
  const hasSliders = segment.kind !== 'gap';
  const showSliders = view === 'sliders' && hasSliders;
  const hasPanel = showSliders || (isOpen && isCustom);
  const error = equationError && (
    <p className="text-[11px] font-bold text-red-400">{equationError}</p>
  );

  const show = (next: View) => {
    playClickSound(audioEnabled);
    setView(next);
  };

  return (
    <div className="pointer-events-none fixed bottom-1.5 left-[calc(6px+var(--safe-left))] z-20 flex max-h-[calc(100dvh-58px)] items-end gap-1.5">
      {isOpen ? (
        <div
          className={`retro-box pointer-events-auto grid shrink-0 ${
            allowedKinds.length > 4 ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {allowedKinds.map((kind) => (
            <MenuIcon
              key={kind}
              label={SEGMENT_META[kind].label}
              isActive={segment.kind === kind}
              onClick={() => {
                playClickSound(audioEnabled);
                setSegmentKind(index, kind);
                flashKind(index);
              }}
            >
              <KindIcon kind={kind} />
            </MenuIcon>
          ))}
          <MenuIcon
            label="Ajustar con sliders"
            isActive={showSliders}
            isDisabled={!hasSliders}
            onClick={() => show(view === 'sliders' ? 'kinds' : 'sliders')}
          >
            <SlidersHorizontal className="h-5 w-5" />
          </MenuIcon>
          <MenuIcon label="Cerrar" onClick={() => show('closed')}>
            <X className="h-5 w-5" />
          </MenuIcon>
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Función del tramo: ${SEGMENT_META[segment.kind].label}`}
          aria-expanded={false}
          onClick={() => show('kinds')}
          className="retro-btn pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center text-yellow-300"
        >
          <KindIcon kind={segment.kind} />
        </button>
      )}

      {hasPanel && (
        <div className="retro-box pointer-events-auto flex max-h-full w-60 flex-col gap-2 overflow-y-auto px-3 py-2">
          {isCustom && <CustomExprInput item={item} />}
          {error}
          {showSliders && <SegmentSliders item={item} isVertical />}
        </div>
      )}
      {!hasPanel && error && (
        <div className="max-w-60 bg-black/80 px-2 py-1">{error}</div>
      )}
    </div>
  );
}

function MenuIcon({
  label,
  isActive = false,
  isDisabled = false,
  onClick,
  children,
}: {
  label: string;
  isActive?: boolean;
  isDisabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isActive}
      title={label}
      disabled={isDisabled}
      onClick={onClick}
      className={`flex h-10 w-10 cursor-pointer items-center justify-center disabled:opacity-35 ${
        isActive
          ? 'bg-[#4a2d16] text-yellow-300 outline-1 -outline-offset-1 outline-yellow-400'
          : 'text-amber-200/85'
      }`}
    >
      {children}
    </button>
  );
}
