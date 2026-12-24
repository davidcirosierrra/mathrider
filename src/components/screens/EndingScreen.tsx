import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  LEVELS,
  WORLD_ORDER,
  WORLDS,
  type LevelDef,
  type WorldId,
} from '../../core/levels';
import { loadMathEngine } from '../../core/mathEngine';
import {
  bounceVector,
  gravityVector,
  launchVector,
  type RunPhysics,
} from '../../core/physicsControls';
import { evaluateSegments, formatSegmentFormula } from '../../core/piecewise';
import { getTotalScore, type LevelRecord } from '../../core/progress';
import { useAutoScroll } from '../../hooks/useAutoScroll';
import { useGameStore } from '../../store/gameStore';
import { formatRecordTime } from '../../utils/format';
import { playVictorySound } from '../../utils/sound';
import { BridgeDrawing } from '../ui/BridgeDrawing';
import { Button, IconButton } from '../ui/Button';
import { CurlyBrace } from '../ui/CurlyBrace';
import { FunctionCurve } from '../ui/FunctionCurve';
import { CloseIcon, HomeIcon, StarIcon } from '../ui/icons';
import { VectorFormula } from '../ui/VectorFormula';
import { WorldBackdrop } from '../ui/WorldBackdrop';

const CURVE_MS = 2600;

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
              ¡Enhorabuena!
            </h1>
            <p className="text-base font-bold text-amber-100 short:text-sm">
              Moebius ha cruzado los cinco templos sobre tus ecuaciones
            </p>
          </div>
        </header>

        {LEVELS.map((level) => {
          const record = progress[level.id];
          return (
            record && <Stage key={level.id} level={level} record={record} />
          );
        })}

        <footer className="flex h-dvh flex-col items-center justify-center gap-6 text-center short:gap-4">
          <h2 className="indy-title text-6xl font-black uppercase italic short:text-5xl">
            Fin
          </h2>
          <dl className="flex gap-10 text-sm font-bold uppercase">
            <Total label="Puntos">{getTotalScore(progress)}</Total>
            <Total label="Estrellas">
              {stars}/{LEVELS.length * 3}
            </Total>
            <Total label="Tiempo">{formatRecordTime(time)}</Total>
          </dl>
          <Button icon={HomeIcon} size="lg" isPrimary onClick={goHome}>
            Volver al inicio
          </Button>
        </footer>
      </div>

      <div className="absolute top-3 right-[calc(16px+var(--safe-right))] short:top-1.5">
        <IconButton label="Cerrar" isFloating onClick={goHome}>
          <CloseIcon />
        </IconButton>
      </div>
    </main>
  );
}

function Stage({ level, record }: { level: LevelDef; record: LevelRecord }) {
  return (
    <section
      data-world={level.worldId}
      className="mx-auto mb-24 flex max-w-4xl flex-col items-center gap-3 short:mb-14"
    >
      <p className="text-xs font-bold tracking-wider text-amber-300 uppercase">
        {WORLDS[level.worldId].name}
      </p>
      <h2 className="flex items-center gap-3 text-2xl font-bold text-amber-50 short:text-xl">
        {level.number}. {level.name}
        <span className="flex gap-0.5" aria-label={`${record.stars} de 3`}>
          {[1, 2, 3].map((star) => (
            <StarIcon
              key={star}
              aria-hidden="true"
              className={`h-4 w-4 ${
                star <= record.stars
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'fill-black/60 text-amber-600'
              }`}
            />
          ))}
        </span>
      </h2>
      {record.bridge.length > 0 && (
        <div className="flex w-full items-center justify-center gap-10 short:gap-6">
          <div className="w-80 shrink-0 short:w-64">
            <BridgeDrawing
              level={level}
              bridge={record.bridge}
              launch={record.launch}
            />
          </div>
          <div className="flex flex-col gap-2 text-lg font-bold short:gap-1 short:text-base">
            <Formula record={record} />
            {record.launch && <Vectors launch={record.launch} />}
          </div>
        </div>
      )}
    </section>
  );
}

function Formula({ record }: { record: LevelRecord }) {
  return (
    <div
      className="flex items-center gap-2 text-amber-100 italic"
      style={{ fontFamily: 'var(--font-math)' }}
    >
      <span className="shrink-0 text-amber-300">f(x) =</span>
      <span className="relative w-3 shrink-0 self-stretch text-amber-300">
        <CurlyBrace />
      </span>
      <span className="flex flex-col">
        {evaluateSegments(record.bridge).map(({ segment, anchorY }) => (
          <span key={segment.id}>{formatSegmentFormula(segment, anchorY)}</span>
        ))}
      </span>
    </div>
  );
}

function Vectors({ launch }: { launch: RunPhysics }) {
  return (
    <p className="flex flex-wrap gap-x-5 short:gap-x-4">
      <span className="text-cyan-200">
        <VectorFormula name="v" vector={launchVector(launch)} />
      </span>
      <span className="text-orange-300">
        <VectorFormula name="g" vector={gravityVector(launch.gravity)} />
      </span>
      <span className="text-cyan-200">
        <VectorFormula name="r" vector={bounceVector(launch.restitution)} />
      </span>
    </p>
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
