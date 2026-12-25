import { lazy, Suspense, useEffect } from 'react';
import { TempleBackdrop } from './components/scene/TempleBackdrop';
import { BottomBar } from './components/hud/BottomBar';
import { CameraDial } from './components/hud/CameraDial';
import { CompactHud } from './components/hud/CompactHud';
import {
  EditReadout,
  LaunchReadout,
  PhysicsReadout,
} from './components/hud/EditReadout';
import { GameMenu } from './components/hud/GameMenu';
import { PiecewiseBackdropFormula } from './components/hud/PiecewiseBackdropFormula';
import { ResultOverlay } from './components/hud/ResultOverlay';
import { TopBar } from './components/hud/TopBar';
import { AboutScreen } from './components/screens/AboutScreen';
import { EndingScreen } from './components/screens/EndingScreen';
import { ErrorBoundary, ErrorScreen } from './components/screens/ErrorScreen';
import { HelpScreen } from './components/screens/HelpScreen';
import { HomeScreen } from './components/screens/HomeScreen';
import { LevelMap } from './components/screens/LevelMap';
import { RotateScreen } from './components/screens/RotateScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { SplashScreen } from './components/screens/SplashScreen';
import { usePortraitLock } from './hooks/usePortraitLock';
import { useShortScreen } from './hooks/useShortScreen';
import { useGameStore } from './store/gameStore';
import { hasWebgl } from './utils/webgl';

// Three.js + Rapier pesan casi 3 MB: van en un chunk aparte para que la portada
// salga antes, y se precargan mientras se muestra la splash.
const loadGameScene = () => import('./components/scene/GameScene');
const GameScene = lazy(async () => ({
  default: (await loadGameScene()).GameScene,
}));

async function preloadGameScene() {
  try {
    await Promise.all([
      loadGameScene(),
      import('./components/scene/HelpScene'),
    ]);
  } catch {
    // Sin red durante la precarga: se reintenta al entrar en el juego
  }
}

export function App() {
  const screen = useGameStore((s) => s.screen);
  const isMapOpen = useGameStore((s) => s.levelSelectorOpen);
  const isRunOver = useGameStore(
    ({ status }) =>
      status === 'crashed' || status === 'won' || status === 'failed'
  );
  const isMenuOpen = useGameStore((s) => s.isMenuOpen);
  const isAboutOpen = useGameStore((s) => s.isAboutOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isHelpOpen = useGameStore((s) => s.isHelpOpen);
  const isShort = useShortScreen();
  const isPortrait = usePortraitLock();

  useEffect(() => {
    void preloadGameScene();
  }, []);

  if (!hasWebgl()) return <ErrorScreen reason="noWebgl" />;

  return (
    <>
      {isPortrait && <RotateScreen />}

      {/* En vertical espera: pasaría sola sin que nadie la viera */}
      {screen === 'splash' && !isPortrait && <SplashScreen />}
      {screen === 'home' && <HomeScreen />}
      {screen === 'ending' && <EndingScreen />}
      {screen === 'game' && (
        <main className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#120c08]">
          <ErrorBoundary hasHome>
            <Suspense fallback={<TempleBackdrop />}>
              <GameScene />
            </Suspense>
          </ErrorBoundary>
          {!isRunOver && !isMenuOpen && (
            <>
              <CameraDial />
              <EditReadout />
              <LaunchReadout />
              <PhysicsReadout />
              {isShort ? (
                <CompactHud />
              ) : (
                <>
                  <PiecewiseBackdropFormula />
                  <TopBar />
                  <BottomBar />
                </>
              )}
            </>
          )}
          {isMenuOpen && <GameMenu />}
          <ResultOverlay />
        </main>
      )}
      {isMapOpen && <LevelMap />}
      {isAboutOpen && <AboutScreen />}
      {isSettingsOpen && <SettingsScreen />}
      {isHelpOpen && <HelpScreen />}
    </>
  );
}
