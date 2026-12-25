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
import './index.css';
import { registerPwa } from './pwa';
import { keepFullscreen } from './hooks/useFullscreen';

registerPwa();

// Antes que los gestos de la escena, que se quedan con el toque
keepFullscreen();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
