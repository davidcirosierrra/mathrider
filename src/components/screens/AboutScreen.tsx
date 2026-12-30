import { useText } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { Panel } from '../ui/Panel';

const ORGANIZATION_URL = 'https://github.com/notime-labs';

export function AboutScreen() {
  const text = useText();
  const setAboutOpen = useGameStore((s) => s.setAboutOpen);
  return (
    <Panel title={text.about.title} onClose={() => setAboutOpen(false)}>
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
        <p>{text.about.music}</p>
        <p className="mt-3 max-w-xl text-balance text-amber-200 short:mt-1.5">
          {text.about.privacy}
        </p>
      </div>
    </Panel>
  );
}
