import {
  FullscreenIcon,
  HelpIcon,
  SoundOffIcon,
  SoundOnIcon,
  WindowIcon,
  type Icon,
} from '../components/ui/icons';
import { TUTORIAL_LABELS } from '../core/tutorial';
import { useGameStore } from '../store/gameStore';
import { restartTutorial } from '../store/tutorial';
import { useFullscreen } from './useFullscreen';

export interface Setting {
  id: 'sound' | 'tutorial' | 'fullscreen';
  icon: Icon;
  /** Lo que hace al pulsarlo, no cómo está. */
  label: string;
  onClick: () => void;
}

/** Ajustes de la partida, con los mismos nombres en móvil y escritorio. */
export function useSettings(): Setting[] {
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const toggleAudio = useGameStore((s) => s.toggleAudio);
  const { available, isFullscreen, toggle } = useFullscreen();

  const settings: Setting[] = [
    {
      id: 'sound',
      icon: audioEnabled ? SoundOnIcon : SoundOffIcon,
      label: audioEnabled ? 'Quitar sonido' : 'Poner sonido',
      onClick: toggleAudio,
    },
    {
      id: 'tutorial',
      icon: HelpIcon,
      label: TUTORIAL_LABELS.replay,
      onClick: restartTutorial,
    },
  ];
  if (available) {
    settings.push({
      id: 'fullscreen',
      icon: isFullscreen ? WindowIcon : FullscreenIcon,
      label: isFullscreen ? 'Ver en ventana' : 'Pantalla completa',
      onClick: () => void toggle(),
    });
  }
  return settings;
}
