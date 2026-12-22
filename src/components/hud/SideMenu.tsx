import { useEffect, useState, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { getLevelByIndex } from '../../core/levels';
import { SEGMENT_META, type EvaluatedSegment } from '../../core/piecewise';
import { flashKind, useEditFeedback } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';
import { playClickSound } from '../../utils/sound';
import { KindIcon } from './KindIcon';
import { CustomExprInput, SegmentSliders } from './SegmentControls';

/** Menú del tramo en móvil: funciones siempre a la vista y ajustes plegados. */
export function SideMenu({ item }: { item: EvaluatedSegment }) {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const equationError = useGameStore((s) => s.equationError);
  const setSegmentKind = useGameStore((s) => s.setSegmentKind);
  const [slidersOpen, setSlidersOpen] = useState(false);

  // Tocar la escena cierra los sliders: tapan parte del puente
  useEffect(
    () =>
      useEditFeedback.subscribe((state) => {
        if (state.isTouching) setSlidersOpen(false);
      }),
    []
  );

  const { segment, index } = item;
  const { allowedKinds } = getLevelByIndex(currentLevelIndex);
  const isCustom = segment.kind === 'custom';
  const hasSliders = segment.kind !== 'gap';
  const showSliders = slidersOpen && hasSliders;
  const error = equationError && (
    <p className="text-[11px] font-bold text-red-400">{equationError}</p>
  );

  return (
    <div className="pointer-events-none fixed bottom-1.5 left-[calc(6px+var(--safe-left))] z-20 flex max-h-[calc(100dvh-58px)] items-end gap-1.5">
      <div
        className={`pointer-events-auto grid shrink-0 grid-cols-1 ${
          allowedKinds.length > 5
            ? '[@media(max-height:380px)]:grid-cols-2'
            : ''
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
              // Libre necesita su campo de texto
              if (kind === 'custom') setSlidersOpen(true);
            }}
          >
            <KindIcon kind={kind} />
          </MenuIcon>
        ))}
        <MenuIcon
          label="Ajustar con sliders"
          isActive={showSliders}
          isDisabled={!hasSliders}
          onClick={() => {
            playClickSound(audioEnabled);
            setSlidersOpen((prev) => !prev);
          }}
        >
          <SlidersHorizontal className="h-5 w-5" />
        </MenuIcon>
      </div>

      {showSliders && (
        <div className="retro-box pointer-events-auto flex max-h-full w-60 flex-col gap-2 overflow-y-auto px-3 py-2">
          {isCustom && <CustomExprInput item={item} />}
          {error}
          <SegmentSliders item={item} isVertical />
        </div>
      )}
      {!showSliders && error && (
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
          ? 'bg-[#4a2d16]/85 text-yellow-300 outline-1 -outline-offset-1 outline-yellow-400'
          : 'bg-black/30 text-amber-100/75'
      }`}
    >
      {children}
    </button>
  );
}
