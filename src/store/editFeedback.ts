import { create } from 'zustand';

/** Qué parte del tramo está cambiando el gesto en curso. */
export type EditedField = 'y0' | 'a' | 'b' | 'xStart' | 'xEnd' | 'range';

interface EditFeedback {
  edit: { index: number; field: EditedField } | null;
}

export const useEditFeedback = create<EditFeedback>(() => ({ edit: null }));

export function setEditFeedback(edit: EditFeedback['edit']) {
  const current = useEditFeedback.getState().edit;
  if (current?.index === edit?.index && current?.field === edit?.field) return;
  useEditFeedback.setState({ edit });
}
