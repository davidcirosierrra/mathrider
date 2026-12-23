import { create } from 'zustand';

/** Qué parte del tramo está cambiando el gesto en curso. */
export type EditedField =
  'y0' | 'x0' | 'a' | 'b' | 'xStart' | 'xEnd' | 'range' | 'kind';

interface EditFeedback {
  edit: { index: number; field: EditedField } | null;
  /** Hay algún dedo (o el botón del ratón) sobre la escena. */
  isTouching: boolean;
  /** Magnitud que se está cambiando con la pesa o el aro. */
  physics: 'gravity' | 'restitution' | null;
}

export const useEditFeedback = create<EditFeedback>(() => ({
  edit: null,
  isTouching: false,
  physics: null,
}));

export function setEditFeedback(edit: EditFeedback['edit']) {
  const current = useEditFeedback.getState().edit;
  if (current?.index === edit?.index && current?.field === edit?.field) return;
  useEditFeedback.setState({ edit });
}

export function setTouching(isTouching: boolean) {
  if (useEditFeedback.getState().isTouching === isTouching) return;
  useEditFeedback.setState({ isTouching });
}

const KIND_FLASH_MS = 900;
let flashTimer: ReturnType<typeof setTimeout> | undefined;

/** Enseña un momento el nombre de la función recién elegida. */
export function flashKind(index: number) {
  clearTimeout(flashTimer);
  setEditFeedback({ index, field: 'kind' });
  flashTimer = setTimeout(() => {
    if (useEditFeedback.getState().edit?.field === 'kind')
      setEditFeedback(null);
  }, KIND_FLASH_MS);
}

export function setPhysicsFeedback(physics: EditFeedback['physics']) {
  if (useEditFeedback.getState().physics === physics) return;
  useEditFeedback.setState({ physics });
}
