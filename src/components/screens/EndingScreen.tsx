import { getStageText, useText } from '../../i18n';
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  LEVELS,
  WORLD_ORDER,
  type LevelDef,
  type WorldId,
} from '../../core/levels';
import { loadMathEngine } from '../../core/mathEngine';
import { getTotalScore, type LevelRecord } from '../../core/progress';
import { useAutoScroll } from '../../hooks/useAutoScroll';
import { useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { playVictorySound } from '../../utils/sound';
import { BridgeDrawing } from '../ui/BridgeDrawing';
import { Button, IconButton } from '../ui/Button';
import { FamousEquation } from '../ui/FamousEquation';
import { FunctionCurve } from '../ui/FunctionCurve';
import { CloseIcon, HomeIcon } from '../ui/icons';
import { Stars } from '../ui/Stars';
import { PhysicsVectors } from '../ui/PhysicsVectors';
import { PiecewiseFormula } from '../ui/PiecewiseFormula';
import { WorldBackdrop } from '../ui/WorldBackdrop';

const CURVE_MS = 2600;
/** Parte de la fase que tiene que verse para que encaje su ecuación. */
const REVEAL_RATIO = 0.7;

/** Mundo de la fase que pasa por el centro de la pantalla. */
function findWorldInView(container: HTMLElement): WorldId | undefined {
  const middle = container.getBoundingClientRect().height / 2;
  const stage = [...container.querySelectorAll<HTMLElement>('[data-world]')]
    .filter((element) => element.getBoundingClientRect().top < middle)
    .at(-1);
  return WORLD_ORDER.find((id) => id === stage?.dataset.world);
}

/** Final del juego: felicitación y las ecuaciones de cada fase, subiendo. */
export function EndingScreen() {
  const text = useText();
  const progress = useGameStore((s) => s.progress);
  const setScreen = useGameStore((s) => s.setScreen);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isFast, setFast] = useState(false);
  const [worldId, setWorldId] = useState<WorldId>('sine-temple');
  const [, setMathReady] = useState(false);

  useAutoScroll(scrollRef, isFast);
  useEffect(() => playVictorySound(), []);

  // Los puentes con funciones escritas a mano no se dibujan sin mathjs
  const needsMath = Object.values(progress).some(({ bridge }) =>
    bridge.some(({ kind }) => kind === 'custom')
  );
  useEffect(() => {
    if (!needsMath) return;
    const prepare = async () => {
      await loadMathEngine();
      setMathReady(true);
    };
    void prepare();
  }, [needsMath]);

  const records = Object.values(progress);
  const stars = records.reduce((sum, record) => sum + record.stars, 0);
  const time = records.reduce((sum, record) => sum + record.time, 0);
  const goHome = () => setScreen('home');

  return (
    <main className="home-enter relative h-dvh w-full overflow-hidden bg-[#120c08] text-[#f5e6c8]">
      <WorldBackdrop worldId={worldId} fadeMs={1500} />

      <div
        ref={scrollRef}
        onScroll={({ currentTarget }) => {
          const next = findWorldInView(currentTarget);
          if (next) setWorldId(next);
        }}
        onClick={() => setFast((prev) => !prev)}
        className="level-map over-image absolute inset-0 overflow-y-auto pr-[calc(24px+var(--safe-right))] pl-[calc(24px+var(--safe-left))]"
      >
        <header
          className="ending-intro flex h-dvh flex-col items-center justify-center text-center"
          style={{ '--curve-ms': `${CURVE_MS}ms` } as CSSProperties}
        >
          <svg
            viewBox="-8 -28 320 56"
            className="w-72 overflow-visible"
            aria-hidden="true"
          >
            <FunctionCurve width={304} amplitude={18} />
          </svg>
          <div className="ending-title">
            <h1 className="indy-title mt-4 text-7xl leading-normal font-black uppercase italic short:mt-2 short:text-5xl short:leading-normal">
              {text.ending.title}
            </h1>
            <p className="text-base font-bold text-amber-100 short:text-sm">
              {text.ending.subtitle}
            </p>
          </div>
        </header>

        {LEVELS.map((level, i) => {
          const record = progress[level.id];
          if (!record) return null;
          const isNewWorld = LEVELS[i - 1]?.worldId !== level.worldId;
          return (
            <Fragment key={level.id}>
              {isNewWorld && <Chapter worldId={level.worldId} />}
              <Stage level={level} record={record} />
            </Fragment>
          );
        })}

        <footer className="flex h-dvh flex-col items-center justify-center gap-6 text-center short:gap-4">
          <h2 className="indy-title text-6xl font-black uppercase italic short:text-5xl">
            {text.ending.end}
          </h2>
          <dl className="flex gap-10 text-sm font-bold uppercase">
            <Total label={text.ending.equations}>
              {records.filter((record) => record.stars === 3).length}/
              {LEVELS.length}
            </Total>
            <Total label={text.common.points}>{getTotalScore(progress)}</Total>
            <Total label={text.common.stars}>
              {stars}/{LEVELS.length * 3}
            </Total>
            <Total label={text.common.time}>{formatRecordTime(time)}</Total>
          </dl>
          <Button icon={HomeIcon} size="lg" isPrimary onClick={goHome}>
            {text.common.home}
          </Button>
        </footer>
      </div>

      <div className="absolute top-3 right-[calc(16px+var(--safe-right))] short:top-1.5">
        <IconButton label={text.common.close} isFloating onClick={goHome}>
          <CloseIcon />
        </IconButton>
      </div>
    </main>
  );
}

/** Nombre del templo, a modo de capítulo: solo al entrar en él. */
function Chapter({ worldId }: { worldId: WorldId }) {
  const text = useText();
  return (
    <p
      data-world={worldId}
      className="flex h-[45dvh] items-center justify-center text-xl font-bold tracking-[0.2em] text-amber-100 uppercase short:text-base"
    >
      {text.worlds[worldId]}
    </p>
  );
}

function Stage({ level, record }: { level: LevelDef; record: LevelRecord }) {
  const ref = useRef<HTMLElement>(null);
  const [isRevealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setRevealed(true);
        observer.disconnect();
      },
      { threshold: REVEAL_RATIO }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      data-world={level.worldId}
      data-focus
      className={`stage mx-auto flex min-h-dvh max-w-5xl flex-col items-center justify-center gap-10 py-6 short:gap-5 short:py-3 ${
        isRevealed ? 'is-revealed' : ''
      }`}
    >
      <Discovery level={level} isComplete={record.stars === 3} />
      <Solution level={level} record={record} />
    </section>
  );
}

/** La ecuación de los premios y su uso, o los huecos si no se completó. */
function Discovery({
  level,
  isComplete,
}: {
  level: LevelDef;
  isComplete: boolean;
}) {
  const text = useText();
  const { equation } = level;
  const stage = getStageText(text, level);
  if (!isComplete) {
    return (
      <div className="flex flex-col items-center gap-4 text-center opacity-60 short:gap-3">
        <h2 className="text-base font-bold tracking-wider text-amber-100 uppercase short:text-sm">
          {text.ending.incomplete}
        </h2>
        <FamousEquation
          equation={equation}
          found={equation.parts.map(() => false)}
          className="text-5xl short:text-4xl"
        />
      </div>
    );
  }
  return (
    <div className="isolate flex flex-col items-center text-center">
      <h2 className="text-lg font-bold tracking-wider text-amber-300 uppercase short:text-base">
        {stage.equation}
      </h2>
      <div className="discovery">
        <span className="discovery-halo" aria-hidden="true" />
        <FamousEquation
          equation={equation}
          partClassName="discovery-part"
          className="discovery-text"
        />
      </div>
      <p className="stage-after mt-2 max-w-2xl text-lg text-balance text-amber-50 short:mt-0 short:max-w-xl short:text-base">
        {stage.use}
      </p>
    </div>
  );
}

/** Con qué puente y qué tiro se superó la fase. */
function Solution({ level, record }: { level: LevelDef; record: LevelRecord }) {
  const text = useText();
  return (
    <div className="stage-after">
      <div className="solution flex flex-col items-center gap-2 short:gap-1">
        <p className="flex items-center gap-2 text-sm font-bold text-amber-50 short:text-xs">
          {level.number}. {getStageText(text, level).name}
          <Stars earned={record.stars} starClass="h-3 w-3" />
        </p>
        {record.bridge.length > 0 && (
          <div className="flex items-center justify-center gap-6">
            <div className="w-44 shrink-0 short:w-36">
              <BridgeDrawing
                level={level}
                bridge={record.bridge}
                launch={record.launch}
              />
            </div>
            <div className="flex flex-col gap-1 text-sm short:text-[13px] short:leading-snug">
              <PiecewiseFormula bridge={record.bridge} />
              {record.launch && <PhysicsVectors launch={record.launch} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Total({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-amber-300">{label}</dt>
      <dd className="arcade-score text-3xl short:text-2xl">{children}</dd>
    </div>
  );
}
