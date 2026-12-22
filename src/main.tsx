import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';
import { keepFullscreen } from './hooks/useFullscreen';

registerSW({ immediate: true });

// Antes que los gestos de la escena, que se quedan con el toque
keepFullscreen();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
