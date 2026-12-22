import { GameScene } from './components/scene/GameScene';
import { BottomBar } from './components/hud/BottomBar';
import { LevelModal } from './components/hud/LevelModal';
import { OrientationGuard } from './components/hud/OrientationGuard';
import { PhysicsSliders } from './components/hud/PhysicsSliders';
import { PiecewiseBackdropFormula } from './components/hud/PiecewiseBackdropFormula';
import { ResultOverlay } from './components/hud/ResultOverlay';
import { TopBar } from './components/hud/TopBar';
import { HomeScreen } from './components/screens/HomeScreen';
import { SplashScreen } from './components/screens/SplashScreen';
import { useGameStore } from './store/gameStore';

export function App() {
  const screen = useGameStore((s) => s.screen);

  return (
    <>
      <OrientationGuard />

      {screen === 'splash' && <SplashScreen />}
      {screen === 'home' && <HomeScreen />}
      {screen === 'game' && (
        <main className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#120c08]">
          <GameScene />
          <PiecewiseBackdropFormula />
          <PhysicsSliders />
          <TopBar />
          <BottomBar />
          <ResultOverlay />
          <LevelModal />
        </main>
      )}
    </>
  );
}

export default App;
