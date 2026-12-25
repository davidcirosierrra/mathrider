import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as {
  version: string;
};

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt', // src/pwa.ts decide cuándo se aplica
      manifest: {
        id: '/',
        lang: 'es',
        categories: ['games', 'education'],
        name: 'MathRider',
        short_name: 'MathRider',
        description:
          'Plataformero 3D impulsado por matemáticas. Diseña caminos con ecuaciones f(x) y guía a Möbius hasta la meta.',
        theme_color: '#120c08',
        background_color: '#120c08',
        display: 'fullscreen',
        orientation: 'landscape',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        // Ficha de instalación: 'wide' en escritorio, 'narrow' en móvil
        screenshots: [
          {
            src: 'screenshots/juego.jpg',
            sizes: '1280x720',
            type: 'image/jpeg',
            form_factor: 'wide',
            label: 'Construye el puente con funciones',
          },
          {
            src: 'screenshots/portada.jpg',
            sizes: '1280x720',
            type: 'image/jpeg',
            form_factor: 'wide',
            label: 'Portada de MathRider',
          },
          {
            src: 'screenshots/juego.jpg',
            sizes: '1280x720',
            type: 'image/jpeg',
            form_factor: 'narrow',
            label: 'Construye el puente con funciones',
          },
          {
            src: 'screenshots/portada.jpg',
            sizes: '1280x720',
            type: 'image/jpeg',
            form_factor: 'narrow',
            label: 'Portada de MathRider',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,webp,wasm,woff2}'],
      },
    }),
  ],
  build: {
    // Rapier incrusta su wasm en base64 (~2 MB): no se puede trocear más
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        // Librerías en chunks propios: al publicar cambios del juego no se vuelven a descargar
        manualChunks(id) {
          if (id.includes('@dimforge/rapier')) return 'rapier';
          if (id.includes('/node_modules/three/')) return 'three';
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
