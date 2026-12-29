import { getStageText, useText } from '../../i18n';
import { LEVELS } from '../../core/levels';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { Button } from '../ui/Button';
import {
  HelpIcon,
  HomeIcon,
  LevelsIcon,
  SettingsIcon,
  StartIcon,
} from '../ui/icons';
import { Actions, Overlay, OVERLAY_TITLE, Stat, Stats } from '../ui/Overlay';
import { Stars } from '../ui/Stars';

/**
 * Menú de la partida en móvil; en escritorio todo esto está en la barra.
 * Lo que se abre desde aquí va encima: al cerrarlo se vuelve al menú.
 */
export function GameMenu() {
  const text = useText();
  const level = useCurrentLevel();
  const attempts = useGameStore((s) => s.attempts);
  const record = useGameStore((s) => s.progress[level.id]);
  const setMenuOpen = useGameStore((s) => s.setMenuOpen);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const openHelp = useGameStore((s) => s.openHelp);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  return (
    <Overlay
      label={text.hud.menu}
      actions={
        <>
          <Actions>
            <Button
              icon={LevelsIcon}
              size="lg"
              onClick={() => setLevelSelectorOpen(true)}
            >
              {text.common.levels}
            </Button>
            <Button
              icon={HomeIcon}
              size="lg"
              onClick={() => {
                resetRun();
                setScreen('home');
              }}
            >
              {text.common.home}
            </Button>
            <Button
              icon={StartIcon}
              size="lg"
              isPrimary
              onClick={() => setMenuOpen(false)}
            >
              {text.hud.resume}
            </Button>
          </Actions>
          <Actions>
            <Button icon={HelpIcon} onClick={openHelp}>
              {text.common.help}
            </Button>
            <Button icon={SettingsIcon} onClick={() => setSettingsOpen(true)}>
              {text.common.settings}
            </Button>
          </Actions>
        </>
      }
    >
      <div className="text-center">
        <h2 className={`indy-title ${OVERLAY_TITLE}`}>
          {getStageText(text, level).name}
        </h2>
        <p className="text-sm font-bold tracking-wider text-amber-300 uppercase short:text-xs">
          {text.hud.levelOf(
            String(level.number).padStart(2, '0'),
            LEVELS.length
          )}
        </p>
      </div>
      <Stats>
        <span className="self-center">
          <Stars earned={record?.stars ?? 0} starClass="h-5 w-5" />
        </span>
        {/* Son los de esta visita: un 0 junto al récord parece un error */}
        {attempts > 0 && <Stat label={text.common.attempts}>{attempts}</Stat>}
        <Stat label={text.common.record}>{formatRecordTime(record?.time)}</Stat>
      </Stats>
    </Overlay>
  );
}
