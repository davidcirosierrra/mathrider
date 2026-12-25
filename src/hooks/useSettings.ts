import { useText } from '../i18n';
import {
  FullscreenIcon,
  HelpIcon,
  SettingsIcon,
  SoundOffIcon,
  SoundOnIcon,
  WindowIcon,
  type Icon,
} from '../components/ui/icons';
import { useGameStore } from '../store/gameStore';
import { useFullscreen } from './useFullscreen';

export interface Setting {
  id: 'sound' | 'help' | 'settings' | 'fullscreen';
  icon: Icon;
  /** Lo que hace al pulsarlo, no cómo está. */
  label: string;
  onClick: () => void;
}

/** Ajustes de la partida, con los mismos nombres en móvil y escritorio. */
export function useSettings(): Setting[] {
  const text = useText();
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const changeSettings = useGameStore((s) => s.changeSettings);
  const openHelp = useGameStore((s) => s.openHelp);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const { available, isFullscreen, toggle } = useFullscreen();

  const settings: Setting[] = [
    {
      id: 'sound',
      icon: audioEnabled ? SoundOnIcon : SoundOffIcon,
      label: audioEnabled ? text.hud.soundOff : text.hud.soundOn,
      onClick: () => changeSettings({ audioEnabled: !audioEnabled }),
    },
    {
      id: 'help',
      icon: HelpIcon,
      label: text.common.help,
      onClick: openHelp,
    },
    {
      id: 'settings',
      icon: SettingsIcon,
      label: text.common.settings,
      onClick: () => setSettingsOpen(true),
    },
  ];
  if (available) {
    settings.push({
      id: 'fullscreen',
      icon: isFullscreen ? WindowIcon : FullscreenIcon,
      label: isFullscreen ? text.hud.windowed : text.hud.fullscreen,
      onClick: () => void toggle(),
    });
  }
  return settings;
}
