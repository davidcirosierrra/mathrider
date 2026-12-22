import { lazy, Suspense, useEffect } from 'react';
import { TempleBackdrop } from './components/scene/TempleBackdrop';
import { BottomBar } from './components/hud/BottomBar';
import { CameraDial } from './components/hud/CameraDial';
import { CompactHud } from './components/hud/CompactHud';
import { EditReadout, LaunchReadout } from './components/hud/EditReadout';
import { LevelModal } from './components/hud/LevelModal';
import { OrientationGuard } from './components/hud/OrientationGuard';
import { PhysicsSliders } from './components/hud/PhysicsSliders';
import { PiecewiseBackdropFormula } from './components/hud/PiecewiseBackdropFormula';
import { ResultOverlay } from './components/hud/ResultOverlay';
import { TopBar } from './components/hud/TopBar';
import { TutorialHint } from './components/hud/TutorialHint';
import { HomeScreen } from './components/screens/HomeScreen';
import { SplashScreen } from './components/screens/SplashScreen';
import { useShortScreen } from './hooks/useShortScreen';
import { useGameStore } from './store/gameStore';

// Three.js + Rapier pesan casi 3 MB: van en un chunk aparte para que la portada
// salga antes, y se precargan mientras se muestra la splash.
const loadGameScene = () => import('./components/scene/GameScene');
const GameScene = lazy(async () => ({ default: (await loadGameScene()).GameScene }));

async function preloadGameScene() {
  try {
    await loadGameScene();
  } catch {
    // Sin red durante la precarga: se reintenta al entrar en el juego
  }
}

export function App() {
  const screen = useGameStore((s) => s.screen);
  const isShort = useShortScreen();

  useEffect(() => {
    void preloadGameScene();
  }, []);

  return (
    <>
      <OrientationGuard />

      {screen === 'splash' && <SplashScreen />}
      {screen === 'home' && <HomeScreen />}
      {screen === 'game' && (
        <main className="group/game relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#120c08]">
          <Suspense fallback={<TempleBackdrop />}>
            <GameScene />
          </Suspense>
          <PhysicsSliders />
          <CameraDial />
          <EditReadout />
          <LaunchReadout />
          <TutorialHint />
          {isShort ? (
            <CompactHud />
          ) : (
            <>
              <PiecewiseBackdropFormula />
              <TopBar />
              <BottomBar />
            </>
          )}
          <ResultOverlay />
          <LevelModal />
        </main>
      )}
    </>
  );
}

export default App;
