import { useEffect, useState } from 'react';
import { allowedKinds, piecesLeft } from '../../core/pieces';
import { SEGMENT_META, type EvaluatedSegment } from '../../core/piecewise';
import { flashKind, useEditFeedback } from '../../store/editFeedback';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { IconButton } from '../ui/Button';
import { SlidersIcon } from '../ui/icons';
import { KindIcon } from './KindIcon';
import { CustomExprInput, SegmentSliders } from './SegmentControls';

/** Menú del tramo en móvil: funciones siempre a la vista y ajustes plegados. */
export function SideMenu({ item }: { item: EvaluatedSegment }) {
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
  const segments = useGameStore((s) => s.segments);
  const { pieces } = useCurrentLevel();
  const kinds = allowedKinds(pieces);
  const isCustom = segment.kind === 'custom';
  const hasSliders = segment.kind !== 'gap';
  const showSliders = slidersOpen && hasSliders;
  const error = equationError && (
    <p className="text-[11px] font-bold text-red-400">{equationError}</p>
  );

  return (
    <div className="pointer-events-none fixed bottom-1.5 left-[calc(6px+var(--safe-left))] z-20 flex max-h-[calc(100dvh-58px)] items-end gap-2">
      <div
        className={`pointer-events-auto grid shrink-0 grid-cols-1 gap-0.5 ${
          kinds.length > 5 ? '[@media(max-height:393px)]:grid-cols-2' : ''
        }`}
      >
        {kinds.map((kind) => (
          <IconButton
            key={kind}
            label={SEGMENT_META[kind].label}
            isFloating
            isSelected={segment.kind === kind}
            className="relative"
            onClick={() => {
              setSegmentKind(index, kind);
              flashKind(index);
              // Libre necesita su campo de texto
              if (kind === 'custom') setSlidersOpen(true);
            }}
          >
            <KindIcon kind={kind} />
            <PieceCount left={piecesLeft(pieces, segments, kind)} />
          </IconButton>
        ))}
        <IconButton
          label="Ajustar con deslizadores"
          isFloating
          isSelected={showSliders}
          isDisabled={!hasSliders}
          onClick={() => setSlidersOpen((prev) => !prev)}
        >
          <SlidersIcon />
        </IconButton>
      </div>

      {showSliders && (
        <div className="retro-box pointer-events-auto flex max-h-full w-60 flex-col gap-2 overflow-y-auto px-3 py-2">
          {isCustom && <CustomExprInput item={item} />}
          {error}
          <SegmentSliders item={item} isVertical />
        </div>
      )}
      {!showSliders && error && (
        <div className="hud-surface max-w-60 px-2 py-1">{error}</div>
      )}
    </div>
  );
}

/** Piezas de esa función sin colocar; sin número, tocarla la intercambia. */
function PieceCount({ left }: { left: number }) {
  if (left === 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute right-0.5 bottom-0 text-[10px]! leading-tight font-bold text-yellow-300"
    >
      +{left}
    </span>
  );
}
