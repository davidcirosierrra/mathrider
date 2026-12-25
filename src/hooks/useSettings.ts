import {
  FullscreenIcon,
  HelpIcon,
  SoundOffIcon,
  SoundOnIcon,
  WindowIcon,
  type Icon,
} from '../components/ui/icons';
import { useGameStore } from '../store/gameStore';
import { useFullscreen } from './useFullscreen';

export interface Setting {
  id: 'sound' | 'help' | 'fullscreen';
  icon: Icon;
  /** Lo que hace al pulsarlo, no cómo está. */
  label: string;
  onClick: () => void;
}

/** Ajustes de la partida, con los mismos nombres en móvil y escritorio. */
export function useSettings(): Setting[] {
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const toggleAudio = useGameStore((s) => s.toggleAudio);
  const openHelp = useGameStore((s) => s.openHelp);
  const { available, isFullscreen, toggle } = useFullscreen();

  const settings: Setting[] = [
    {
      id: 'sound',
      icon: audioEnabled ? SoundOnIcon : SoundOffIcon,
      label: audioEnabled ? 'Quitar sonido' : 'Poner sonido',
      onClick: toggleAudio,
    },
    {
      id: 'help',
      icon: HelpIcon,
      label: 'Ayuda',
      onClick: openHelp,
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
