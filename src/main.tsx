import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '@fontsource/anton/latin-400.css';
import '@fontsource/courier-prime/latin-400.css';
import '@fontsource/courier-prime/latin-700.css';
import '@fontsource/stix-two-text/latin-400.css';
import '@fontsource/stix-two-text/latin-700-italic.css';
import '@fontsource/stix-two-text/greek-700-italic.css';
import '@fontsource/stix-two-text/latin-ext-700-italic.css';
import { ErrorBoundary } from './components/screens/ErrorScreen';
import './index.css';
import { startAnalytics } from './analytics';
import { registerPwa } from './pwa';
import { useGameStore } from './store/gameStore';
import { openSharedLink } from './sharedLink';
import { keepFullscreen } from './hooks/useFullscreen';
import { startMusic } from './utils/music';

registerPwa();
startAnalytics();

// Para lectores de pantalla y para que el navegador no ofrezca traducir
const applyLanguage = ({ language }: { language: string }) => {
  document.documentElement.lang = language;
};
applyLanguage(useGameStore.getState());
useGameStore.subscribe(applyLanguage);

// Antes que los gestos de la escena, que se quedan con el toque
keepFullscreen();
startMusic();

openSharedLink();
window.addEventListener('hashchange', openSharedLink);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
