import { LEVELS } from '../../core/levels';
import { useSettings } from '../../hooks/useSettings';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { Button, IconButton } from '../ui/Button';
import { CloseIcon, HomeIcon, LevelsIcon, StartIcon } from '../ui/icons';
import { Actions, Overlay, OVERLAY_TITLE, Stat, Stats } from '../ui/Overlay';
import { Stars } from '../ui/Stars';

/** Menú de la partida en móvil; en escritorio todo esto está en la barra. */
export function GameMenu() {
  const level = useCurrentLevel();
  const attempts = useGameStore((s) => s.attempts);
  const record = useGameStore((s) => s.progress[level.id]);
  const setMenuOpen = useGameStore((s) => s.setMenuOpen);
  const setScreen = useGameStore((s) => s.setScreen);
  const setLevelSelectorOpen = useGameStore((s) => s.setLevelSelectorOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const settings = useSettings();

  const close = () => setMenuOpen(false);

  return (
    <Overlay
      label="Menú"
      actions={
        <>
          <Actions>
            <Button
              icon={LevelsIcon}
              size="lg"
              onClick={() => {
                close();
                setLevelSelectorOpen(true);
              }}
            >
              Fases
            </Button>
            <Button
              icon={HomeIcon}
              size="lg"
              onClick={() => {
                close();
                resetRun();
                setScreen('home');
              }}
            >
              Inicio
            </Button>
            <Button icon={StartIcon} size="lg" isPrimary onClick={close}>
              Seguir
            </Button>
          </Actions>
          <Actions>
            {settings.map(({ id, icon, label, onClick }) => (
              <Button
                key={id}
                icon={icon}
                onClick={() => {
                  // Al cerrar la ayuda se vuelve a la partida, no al menú
                  if (id === 'help') close();
                  onClick();
                }}
              >
                {label}
              </Button>
            ))}
          </Actions>
          <div className="absolute top-3 right-[calc(16px+var(--safe-right))] short:top-1.5">
            <IconButton label="Cerrar" isFloating onClick={close}>
              <CloseIcon />
            </IconButton>
          </div>
        </>
      }
    >
      <div className="text-center">
        <h2 className={`indy-title ${OVERLAY_TITLE}`}>{level.name}</h2>
        <p className="text-sm font-bold tracking-wider text-amber-300 uppercase short:text-xs">
          Fase {String(level.number).padStart(2, '0')} de {LEVELS.length}
        </p>
      </div>
      <Stats>
        <span className="self-center">
          <Stars earned={record?.stars ?? 0} starClass="h-5 w-5" />
        </span>
        <Stat label="Intentos">{attempts}</Stat>
        <Stat label="Récord">{formatRecordTime(record?.time)}</Stat>
      </Stats>
    </Overlay>
  );
}
