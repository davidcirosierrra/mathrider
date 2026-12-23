import {
  evaluateSegments,
  canShift,
  getOrigin,
  SEGMENT_META,
  type SegmentDef,
} from './piecewise';
import type { ZoneKind } from './zones';

export type LessonId =
  | 'height'
  | 'shape'
  | 'launch'
  | 'retry'
  | 'shift'
  | 'edge'
  | 'camera'
  | 'kind'
  | 'second'
  | 'width'
  | 'gravity'
  | 'bounce'
  | 'pieces'
  | 'sticky'
  | 'boost';

/** Los tres pasos de la fase 1; el resto son pistas sueltas. */
export const BASIC_LESSONS: LessonId[] = ['height', 'shape', 'launch'];

/** En orden de aparición, con la fase desde la que puede salir cada una. */
const LESSONS: { id: LessonId; fromLevel: number; zone?: ZoneKind }[] = [
  { id: 'height', fromLevel: 1 },
  { id: 'shape', fromLevel: 1 },
  { id: 'launch', fromLevel: 1 },
  // Lo nuevo de la fase va antes que los gestos sueltos
  { id: 'pieces', fromLevel: 3 },
  { id: 'sticky', fromLevel: 1, zone: 'sticky' },
  { id: 'boost', fromLevel: 1, zone: 'boost' },
  { id: 'retry', fromLevel: 1 },
  { id: 'shift', fromLevel: 2 },
  { id: 'edge', fromLevel: 2 },
  { id: 'camera', fromLevel: 2 },
  { id: 'kind', fromLevel: 3 },
  { id: 'second', fromLevel: 3 },
  { id: 'width', fromLevel: 3 },
  { id: 'gravity', fromLevel: 5 },
  { id: 'bounce', fromLevel: 5 },
];

/** Se enseñan sobre el orbe, la pesa o el giroscopio. */
const WITHOUT_SEGMENT: LessonId[] = ['launch', 'camera', 'gravity', 'bounce'];

/** Solo se leen: no hay gesto que practicar ni que señalar. */
export const READ_ONLY_LESSONS: LessonId[] = ['pieces', 'sticky', 'boost'];

export const ALL_LESSONS: LessonId[] = LESSONS.map((lesson) => lesson.id);

export interface TutorialContext {
  levelNumber: number;
  attempts: number;
  segments: SegmentDef[];
  selectedIndex: number;
  zones: ZoneKind[];
  isGravityLocked: boolean;
}

const hasParam = (seg: SegmentDef, key: 'a' | 'b') =>
  SEGMENT_META[seg.kind].sliders.some((spec) => spec.key === key);

/** Tramo sobre el que se enseña el gesto, o null si no le hace falta o no hay. */
export function lessonTarget(
  id: LessonId,
  segments: SegmentDef[],
  selectedIndex: number
): number | null {
  const find = (accepts: (seg: SegmentDef) => boolean): number | null => {
    const selected = segments[selectedIndex];
    if (selected && accepts(selected)) return selectedIndex;
    const index = segments.findIndex(accepts);
    return index < 0 ? null : index;
  };

  switch (id) {
    case 'kind':
      return find(() => true);
    case 'height':
    case 'edge':
    case 'width':
      return find((seg) => seg.kind !== 'gap');
    case 'shape':
      // En una curva se ve mejor que en una recta
      return (
        find((seg) => seg.kind !== 'line' && hasParam(seg, 'a')) ??
        find((seg) => hasParam(seg, 'a'))
      );
    case 'shift': {
      const shiftable = evaluateSegments(segments)
        .filter(canShift)
        .map((item) => item.segment);
      // En una recta no se distingue de cambiar la altura
      return find((seg) => seg.kind !== 'line' && shiftable.includes(seg));
    }
    case 'second':
      return find((seg) => hasParam(seg, 'b'));
    default:
      return null;
  }
}

export function currentLesson(
  seen: readonly LessonId[],
  {
    levelNumber,
    attempts,
    segments,
    selectedIndex,
    zones,
    isGravityLocked,
  }: TutorialContext
): LessonId | null {
  const lesson = LESSONS.find(({ id, fromLevel, zone }) => {
    if (seen.includes(id) || levelNumber < fromLevel) return false;
    if (zone && !zones.includes(zone)) return false;
    if (id === 'gravity' && isGravityLocked) return false;
    if (READ_ONLY_LESSONS.includes(id)) return true;
    if (id === 'retry') return attempts > 0;
    if (WITHOUT_SEGMENT.includes(id)) return true;
    return lessonTarget(id, segments, selectedIndex) !== null;
  });
  return lesson?.id ?? null;
}

/** Qué ha practicado el jugador entre dos estados del puente. */
export function practicedLessons(
  before: SegmentDef[],
  after: SegmentDef[],
  editedField: string | null
): LessonId[] {
  const practiced = new Set<LessonId>();
  after.forEach((seg, i) => {
    const old = before[i];
    if (!old || old === seg) return;
    if (old.kind !== seg.kind) {
      // También cambia a y b, pero no porque las haya movido el jugador
      practiced.add('kind');
      return;
    }
    if (old.y0 !== seg.y0) practiced.add('height');
    if (old.a !== seg.a) practiced.add('shape');
    if (getOrigin(old) !== getOrigin(seg)) practiced.add('shift');
    if (old.b !== seg.b) practiced.add('second');
    const startMoved = old.xStart !== seg.xStart;
    const endMoved = old.xEnd !== seg.xEnd;
    if (startMoved || endMoved) {
      // Junto a un vecino, el pellizco puede mover un solo extremo
      const isWidth = editedField === 'range' || (startMoved && endMoved);
      practiced.add(isWidth ? 'width' : 'edge');
    }
  });
  return [...practiced];
}

/** Todos los textos del tutorial, juntos para poder traducirlos. */
export function lessonText(
  id: LessonId,
  isTouch: boolean,
  secondLabel: string,
  isRingOpen: boolean
): string {
  switch (id) {
    case 'height':
      return 'Arrastra arriba o abajo: mueve el tramo';
    case 'shape':
      return isTouch
        ? 'Dos dedos arriba o abajo: cambia la curva'
        : 'Shift + rueda sobre el puente: cambia la curva';
    case 'launch':
      return 'Tira del orbe y suelta';
    case 'retry':
      return 'Toca el botón para repetir el mismo tiro';
    case 'edge':
      return 'Arrastra un extremo a los lados: muévelo';
    case 'shift':
      return 'Arrastra el centro a los lados: desplaza la curva';
    case 'camera':
      return isTouch
        ? 'Arrastra el giroscopio: gira el escenario'
        : 'Botón derecho y arrastra: gira el escenario';
    case 'kind':
      return isTouch
        ? 'Doble toque en un tramo: cambia de función'
        : 'Doble clic en un tramo: cambia de función';
    case 'second':
      return isTouch
        ? `Dos dedos a los lados: cambia la ${secondLabel.toLowerCase()}`
        : `Mueve «${secondLabel}» en el panel de abajo`;
    case 'width':
      return isTouch
        ? 'Pellizca a los lados: cambia el ancho'
        : 'Rueda sobre el puente: cambia el ancho';
    case 'gravity':
      return 'Baja la pesa: más gravedad';
    case 'bounce':
      return isRingOpen
        ? 'Sube el aro: más rebote'
        : 'Toca a Moebius: cambia su rebote';
    case 'pieces':
      return 'Funciones contadas: si no quedan, se cambian entre tramos';
    case 'sticky':
      return 'Resina: frena a Moebius y no lo deja saltar';
    case 'boost':
      return 'Runas: empujan a Moebius en la dirección del puente';
  }
}

export const TUTORIAL_LABELS = {
  done: '¡Bien!',
  skip: 'Saltar',
  read: 'Vale',
  replay: 'Ver tutorial',
};
