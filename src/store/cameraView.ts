import { create } from 'zustand';

interface CameraRig {
  rotate: (deltaAzimuth: number, deltaPolar: number) => void;
  center: () => void;
}

interface CameraView {
  /** Giro respecto al encuadre inicial, en radianes. */
  azimuth: number;
  polar: number;
  rig: CameraRig | null;
}

/** Puente entre el control de cámara del HUD y la cámara de la escena. */
export const useCameraView = create<CameraView>(() => ({
  azimuth: 0,
  polar: 0,
  rig: null,
}));
