# Reglas para agentes (Cursor, Claude…)

Lee antes el README: explica la arquitectura.

## Flujo

- Cambios grandes: primero el plan, luego el código.
- Una rama por cambio. `main` es producción: solo se fusiona cuando David lo dice.
- `npm run check` tiene que pasar. Si tocas gestos, HUD o el tiro, también `npm run e2e`.

## Código

- La lógica va en `src/core`, sin React, Three.js ni store (lo comprueba ESLint), y con su test.
- No repitas números: medidas en `core/world` y `core/launchPad`, alturas en `core/terrainGeometry`.
- El corte de móvil (500 px de alto) está en `useShortScreen` y en la variante `short:` de `index.css`: se cambian juntos.
- Lo que afecte al resultado de un tiro va en pasos de física, nunca en `useFrame`.
- Los tramos son inmutables: la caché de `evaluateSegments` depende de ello.
- `await` en vez de cadenas de `.then()`/`.catch()`.
- Comentarios en castellano y solo para explicar el porqué.
- Ningún texto suelto en los componentes: van en `src/i18n`, en castellano, euskera e inglés. `core` devuelve códigos, no frases.
- Al cambiar el formato de lo guardado, clave nueva y migración con test.

## Decisiones de diseño que no se tocan sin preguntar

- Se lanza tirando del orbe; no hay botón de ejecutar.
- Un dedo edita el tramo; la cámara solo se mueve con el giroscopio (o el botón derecho).
- Las trampas son de piedra gastada o metal viejo con contorno oscuro y la vegetación de su mundo (`trapTextures.ts`); el ladrillo es solo de los tramos.
- El rojo queda para el corte de un tramo con una trampa, dentro del material (`cutGlow.ts`) y nunca como pieza encima, y para el fallo.
- Sin mapa de entorno, los metales salen negros: nada de `metalness` alto en la escena.
- El dibujo de una trampa sigue su caja de choque de `core/world.ts`: nada de lo que mata queda sin dibujar.
- Con dos dedos la forma cambia sin mover el centro del tramo (`reshape` en `core/piecewise.ts`); girar inclina rectas y parábolas.
- El doble toque sobre un tramo cambia de función en círculo.
- Sin imán en las uniones, y sin etiquetas, puntos ni flechas en los tramos.
- Las ecuaciones de todos los tramos se ven siempre, centradas en el mismo sitio y quietas mientras se edita; solo se ocultan bajo el resultado, que ya las enseña.
- Gravedad (pesa) y rebote (aro) forman parte de la escena, no son sliders.
- El tiro, la gravedad y el rebote se escriben como vectores en forma exponencial (`ui/VectorFormula`).
- Editar un tramo no toca los demás: las funciones se pueden repetir, sin recuento.
- La resina y las constantes que empujan (`core/zones`) son franjas fijas de la fase, no del tramo, y no llevan flechas.
- Ninguna fase se gana con una sola recta: lo comprueba `src/test/levels.test.ts`.
- Los premios de una fase son los trozos de una ecuación famosa (`equation` en `core/levels`), uno por reliquia y en orden de izquierda a derecha; se completa cogiéndolos todos en el mismo tiro. Su uso (`use`) solo sale en los créditos, y solo si está completa.
- En los créditos la protagonista es la ecuación descubierta; el puente y el tiro van debajo, pequeños y en un solo tono.
- Los premios son fragmentos de un mismo papiro, rasgados con cortes que encajan (`core/papyrus`), con la fórmula en tinta y un halo suave detrás; nada cruza las letras. Se coge al tocar la hoja: la zona sale de `core/relics`, igual en la escena y en la simulación. El oro queda para la ecuación ya descubierta, en los créditos.
- Un puente compartido va en la dirección (`core/sharedBridge`) y solo se acepta si se puede hacer en el juego. Ganar con él sin tocarlo no guarda progreso.
- La ayuda va en sus dos pantallas (`HelpScreen`), nunca dentro de la fase; se mueve un solo gesto cada vez.
- Los gestos de la ayuda son geometría: cada dedo un punto, su movimiento un vector Δx o Δy y el pellizco la distancia d. Nada de manos ni cursores.
- La música es una sola pista, baja y sin cortes en todo el juego (`utils/music`). El archivo lleva medio segundo repetido a cada lado para el bucle (`core/music`): si se cambia, hay que prepararlo igual.
- Cada preferencia (música, sonido, vibración, idioma, pantalla completa) se cambia solo en Ajustes; los menús solo llevan a esa pantalla.
- Lo que se abre desde el menú de la partida vuelve al menú al cerrarse. Ayuda, Ajustes y mapa paran el tiro (`isGameCovered`).
- Iconos desde `ui/icons`, botones desde `ui/Button` y solo los tres fondos de `index.css`.
