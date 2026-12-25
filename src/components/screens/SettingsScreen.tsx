import { useRef, useState, type ReactNode } from 'react';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { useFullscreen } from '../../hooks/useFullscreen';
import { MESSAGES, useText } from '../../i18n';
import { LANGUAGES } from '../../i18n/languages';
import { createBackup, readBackup } from '../../core/backup';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { downloadText } from '../../utils/download';
import { canVibrate } from '../../utils/vibration';
import { Button, IconButton, TextButton } from '../ui/Button';
import { AboutIcon, CloseIcon, HelpIcon, SettingsIcon } from '../ui/icons';
import { ShareButton } from '../ui/ShareButton';
import { WorldBackdrop } from '../ui/WorldBackdrop';

const ORGANIZATION_URL = 'https://github.com/notime-labs';

/** Ajustes y, en la misma pantalla, «Acerca de». */
export function SettingsScreen() {
  const text = useText();
  const { worldId } = useCurrentLevel();
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const openHelp = useGameStore((s) => s.openHelp);
  const [isAbout, setIsAbout] = useState(false);
  const title = isAbout ? text.about.title : text.common.settings;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="home-enter fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#120c08] text-[#f5e6c8]"
    >
      <WorldBackdrop worldId={worldId} fadeMs={600} />

      <header className="relative flex shrink-0 items-center justify-between pt-3 pr-[calc(16px+var(--safe-right))] pl-[calc(24px+var(--safe-left))] short:pt-1.5">
        <h2 className="indy-title text-4xl leading-normal font-black uppercase italic short:text-2xl short:leading-normal">
          {title}
        </h2>
        <IconButton
          label={text.common.close}
          isFloating
          onClick={() => setSettingsOpen(false)}
        >
          <CloseIcon />
        </IconButton>
      </header>

      <div className="over-image relative flex min-h-0 flex-1 flex-col overflow-y-auto pr-[calc(24px+var(--safe-right))] pl-[calc(24px+var(--safe-left))]">
        <div className="m-auto w-full max-w-2xl py-2 short:py-0">
          {isAbout ? <About /> : <Options />}
        </div>
      </div>

      <footer className="relative flex shrink-0 flex-wrap justify-center gap-2.5 pt-1 pb-6 short:pb-2.5">
        <Button
          icon={isAbout ? SettingsIcon : AboutIcon}
          onClick={() => setIsAbout(!isAbout)}
        >
          {isAbout ? text.common.settings : text.about.title}
        </Button>
        <Button icon={HelpIcon} onClick={openHelp}>
          {text.common.help}
        </Button>
        <ShareButton message={text.share.game} />
      </footer>
    </div>
  );
}

function Options() {
  const text = useText();
  const { language, audioEnabled, vibrationEnabled, changeSettings } =
    useGameStore();
  const isTouch = useCoarsePointer();
  const fullscreen = useFullscreen();

  return (
    <div className="flex flex-col">
      <Row label={text.settings.language}>
        {LANGUAGES.map((option) => (
          <TextButton
            key={option}
            isSelected={option === language}
            onClick={() => changeSettings({ language: option })}
          >
            {MESSAGES[option].languageName}
          </TextButton>
        ))}
      </Row>
      <Switch
        label={text.settings.sound}
        isOn={audioEnabled}
        onChange={(isOn) => changeSettings({ audioEnabled: isOn })}
      />
      {isTouch && canVibrate && (
        <Switch
          label={text.settings.vibration}
          isOn={vibrationEnabled}
          onChange={(isOn) => changeSettings({ vibrationEnabled: isOn })}
        />
      )}
      {fullscreen.available && (
        <Switch
          label={text.hud.fullscreen}
          isOn={fullscreen.isFullscreen}
          onChange={() => void fullscreen.toggle()}
        />
      )}
      <ProgressRow />
    </div>
  );
}

/** Borrar pide confirmación en la misma línea. */
function ProgressRow() {
  const text = useText();
  const clearProgress = useGameStore((s) => s.clearProgress);
  const restoreProgress = useGameStore((s) => s.restoreProgress);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasProgress = useGameStore((s) => Object.keys(s.progress).length > 0);
  const [isAsking, setIsAsking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const saveCopy = () => {
    const { progress } = useGameStore.getState();
    downloadText('mathrider-progreso.json', createBackup(progress));
  };
  const load = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    const added = readBackup(await file.text());
    // Vacío, para poder elegir otra vez el mismo archivo
    input.value = '';
    if (added) restoreProgress(added);
    setNotice(added ? text.settings.loaded : text.settings.notABackup);
  };

  if (isAsking) {
    return (
      <Row label={text.settings.clearQuestion}>
        <TextButton isSelected onClick={() => setIsAsking(false)}>
          {text.settings.cancel}
        </TextButton>
        <TextButton
          isSelected={false}
          onClick={() => {
            clearProgress();
            setIsAsking(false);
            setNotice(text.settings.cleared);
          }}
        >
          {text.settings.clearConfirm}
        </TextButton>
      </Row>
    );
  }
  return (
    <Row label={text.settings.progress}>
      {notice && (
        <span role="status" className="text-sm font-bold text-yellow-300">
          {notice}
        </span>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        aria-label={text.settings.load}
        className="hidden"
        onChange={(event) => void load(event.currentTarget)}
      />
      <span className="flex gap-2.5">
        {hasProgress && (
          <Button size="sm" onClick={saveCopy}>
            {text.settings.save}
          </Button>
        )}
        <Button size="sm" onClick={() => fileRef.current?.click()}>
          {text.settings.load}
        </Button>
        {hasProgress && (
          <Button size="sm" onClick={() => setIsAsking(true)}>
            {text.settings.clear}
          </Button>
        )}
      </span>
    </Row>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-6 border-b border-amber-500/20 last:border-b-0 short:min-h-11">
      <span className="text-sm font-bold tracking-wider text-amber-300 uppercase">
        {label}
      </span>
      <span className="flex items-center gap-6 text-sm">{children}</span>
    </div>
  );
}

function Switch({
  label,
  isOn,
  onChange,
}: {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) {
  const text = useText();
  return (
    <Row label={label}>
      <span role="group" aria-label={label} className="flex gap-6">
        <TextButton isSelected={isOn} onClick={() => !isOn && onChange(true)}>
          {text.settings.on}
        </TextButton>
        <TextButton isSelected={!isOn} onClick={() => isOn && onChange(false)}>
          {text.settings.off}
        </TextButton>
      </span>
    </Row>
  );
}

function About() {
  const text = useText();
  return (
    <div className="flex flex-col items-center gap-2 text-center text-base text-amber-50 short:gap-1 short:text-sm">
      <p className="indy-title text-5xl font-black uppercase italic short:text-4xl">
        MathRider
      </p>
      <p className="font-bold text-amber-300">
        {text.about.version(__APP_VERSION__)}
      </p>
      <p className="mb-3 text-lg font-bold short:mb-1.5 short:text-base">
        {text.about.author}{' '}
        <a
          href={ORGANIZATION_URL}
          target="_blank"
          rel="noreferrer"
          className="text-yellow-300 underline underline-offset-4"
        >
          notime-labs
        </a>
      </p>
      <p>{text.about.libraries}</p>
      <p>{text.about.fonts}</p>
      <p>{text.about.icons}</p>
      <p className="mt-3 max-w-xl text-balance text-amber-200 short:mt-1.5">
        {text.about.privacy}
      </p>
    </div>
  );
}
