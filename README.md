# MathRider

Plataformas 3D en el navegador: construyes el puente con funciones `f(x)` y lanzas a Möbius hasta la meta. PWA para móvil en horizontal y escritorio. En producción: https://mathrider.vercel.app

## Empezar

Node 22 (`.nvmrc`).

```bash
npm install
npm run dev
```

| Orden            | Qué hace                                        |
| ---------------- | ----------------------------------------------- |
| `npm run check`  | Formato, lint, tipos y tests. Antes de subir    |
| `npm run e2e`    | Juega de verdad en Chromium, móvil y escritorio |
| `npm run build`  | Compila a `dist/`                               |
| `npm run format` | Aplica Prettier                                 |

La primera vez, `npx playwright install chromium` para los e2e. GitHub Actions pasa todo en cada push y Vercel publica una preview por rama.

## Cómo está hecho

React 19, TypeScript, React Three Fiber, Rapier, zustand y Tailwind 4.

```
src/
  core/         Lógica pura, sin React, Three.js ni store. Aquí van las reglas
  i18n/         Textos en castellano (referencia), euskera e inglés
  store/        Estado: gameStore (slices/), edición y cámara
  components/
    scene/      Lo 3D
    hud/        Lo que va encima: CompactHud en móvil, TopBar + BottomBar en escritorio
    screens/    Splash, portada, ayuda, mapa de fases, final y aviso de girar
    ui/         Botones, iconos y piezas comunes
  test/         Simulación de un tiro sin pantalla y soluciones de las fases
e2e/           Playwright
```

- **Puente.** `segments` es la única fuente. `evaluateSegments` lo convierte en funciones y recuerda el resultado: los tramos son inmutables, se sustituyen y nunca se modifican.
- **Gestos.** `core/gestureTargets` decide qué se toca y `core/gestureController` qué hace. `SegmentGestures` solo traduce eventos del navegador.
- **Tiro.** `RunBall` va por pasos de física de 1/60 s, no por fotogramas: el mismo tiro da siempre el mismo resultado y el mismo tiempo. Las reglas están en `core/run`.
- **Cuerpos sólidos.** Medidas y rozamientos en `core/world` y `core/bridge`, compartidos por la escena y la simulación.
- **Ayuda.** Dos pantallas fuera de la partida. `core/help` calcula cada demostración con las mismas funciones que el juego y `scene/HelpScene` la dibuja con las mismas piezas que la partida (`MobiusVisual`, `GoalVisual`, `SegmentVisual`…), sin física.
- **Libre `f(x)`.** `mathjs` se carga aparte, solo en las fases que la permiten.
- **Progreso.** `localStorage`, clave `mathrider_progress_v3`; los ajustes, en `mathrider_settings_v1`.
- **Música.** `src/utils/music.ts`: se descarga con el primer toque, solo si está puesta, y se guarda en su propia caché para jugar sin red. Pista CC0: [Cathedral in the forest](https://opengameart.org/content/cathedral-in-the-forest-ambient-loop), de congusbongus.
- **Versiones nuevas.** `src/pwa.ts` no recarga a mitad de partida.

## Añadir o cambiar una fase

1. Edita `src/core/levels.ts`. Cada fase lleva una ecuación famosa partida en un trozo por reliquia; su nombre y sus textos van en `src/i18n`.
2. Pon una solución con todas las reliquias en `src/test/solutions.ts`.
3. `npm test`: si la fase no se puede superar, falla.
