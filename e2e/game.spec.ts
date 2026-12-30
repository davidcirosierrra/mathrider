import { expect, test, type Page } from '@playwright/test';
import { encodeSharedBridge } from '../src/core/sharedBridge';

/** Entra en la fase 1 sin pasar por la ayuda. */
async function openGame(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('mathrider_help_v1', JSON.stringify({ isSeen: true }));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Comenzar expedición' }).click();
  await expect(scene(page)).toBeVisible();
}

const scene = (page: Page) => page.locator('canvas[data-orb]');

/** Centro del orbe, que la escena apunta en su lienzo al encuadrar. */
async function orbCentre(page: Page) {
  const box = await scene(page).boundingBox();
  const orb = await scene(page).getAttribute('data-orb');
  if (!box || !orb) throw new Error('No se ve el orbe');
  const { x, y } = JSON.parse(orb) as { x: number; y: number };
  return { x: box.x + x, y: box.y + y };
}

/** Tira del orbe `dx`, `dy` píxeles y suelta. */
async function pullOrb(page: Page, dx: number, dy: number) {
  const { x, y } = await orbCentre(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

/** Sube el tramo derecho de la fase 1 hasta que su altura sea `height`. */
async function raiseSecondSegment(page: Page, height: string) {
  const { width } = page.viewportSize()!;
  const { x, y } = await orbCentre(page);
  const formula = page.getByText(`1.2·sin(0.57·x) + ${height}`).first();
  const at = { x: x + (width / 2 - x) * 1.45, y: y + 60 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (let up = 4; up < 160 && !(await formula.isVisible()); up += 2) {
    await page.mouse.move(at.x, at.y - up);
  }
  await page.mouse.up();
  await expect(formula).toBeVisible();
}

test('arranca sin errores y llega a la partida', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openGame(page);
  await expect(page.getByText('f(x) =').first()).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Ecuación: 0 de 3 trozos' })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('cambia la función de un tramo y lo deshace', async ({ page }) => {
  await openGame(page);
  const sine = page.getByText(/^0\.8·sin\(0\.90/);
  await expect(sine).toHaveCount(0);
  await page.getByRole('button', { name: 'Seno', exact: true }).click();
  await expect(sine.first()).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(sine).toHaveCount(0);
});

test('un tiro flojo termina en derrota y se puede reintentar', async ({
  page,
}) => {
  await openGame(page);
  await pullOrb(page, -30, 0);
  await expect(page.getByText('¡DERROTA!')).toBeVisible({ timeout: 90_000 });
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(
    page.getByRole('button', { name: 'Repetir el último tiro' })
  ).toBeVisible();
});

test('un tiro fuerte llega a la meta y guarda el progreso', async ({
  page,
}) => {
  await openGame(page);
  await raiseSecondSegment(page, '1.1');
  await pullOrb(page, -170, -26);
  await expect(page.getByText('¡FASE COMPLETA!')).toBeVisible();
  const result = page.getByRole('dialog', { name: 'Fase completa' });
  await expect(
    result.getByRole('img', { name: /trozos$|sin\^2x/ })
  ).toBeVisible();
  const saved = await page.evaluate(() =>
    localStorage.getItem('mathrider_progress_v3')
  );
  expect(saved).toContain('sine-1');
});

test('no cuenta los récords de las fases antiguas, pero los guarda', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'mathrider_progress_v2',
      JSON.stringify({ 'sine-1': { time: 5, stars: 3, score: 2250 } })
    );
  });
  await page.goto('/');
  await expect(page.getByText('00/10')).toBeVisible();
  const old = await page.evaluate(() =>
    localStorage.getItem('mathrider_progress_v2')
  );
  expect(old).toContain('2250');
});

test('en vertical pide girar y la splash espera', async ({ page }) => {
  const landscape = page.viewportSize()!;
  const notice = page.getByRole('dialog', { name: 'Gira el móvil' });
  const start = page.getByRole('button', { name: 'Comenzar expedición' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(notice).toBeVisible();
  // Más de lo que dura la splash
  await page.waitForTimeout(3000);
  await expect(start).toHaveCount(0);

  await page.setViewportSize(landscape);
  await expect(notice).toHaveCount(0);
  await expect(page.getByText('UNA AVENTURA MATEMÁTICA')).toBeVisible();
  await expect(start).toBeVisible();
});

test('el mapa enseña todas las fases y vuelve a donde estabas', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'mathrider_progress_v3',
      JSON.stringify({
        'sine-1': { time: 5, stars: 2, score: 2000, bridge: [] },
      })
    );
  });
  const map = page.getByRole('dialog', { name: 'Mapa de expedición' });
  const start = page.getByRole('button', { name: 'Comenzar expedición' });
  const levels = map.getByRole('button', { name: /^Fase \d+:/ });

  await page.goto('/');
  await page.getByRole('button', { name: 'Fases' }).click();
  await expect(levels).toHaveCount(10);
  for (const level of await levels.all()) {
    await expect(level).toBeInViewport({ ratio: 1 });
  }
  // La primera sin superar ya viene elegida
  await expect(levels.nth(1)).toHaveAttribute('aria-pressed', 'true');

  await map.getByRole('button', { name: 'Cerrar' }).click();
  await expect(map).toHaveCount(0);
  await expect(start).toBeVisible();

  await page.getByRole('button', { name: 'Fases' }).click();
  await levels.nth(6).click();
  await expect(map.getByText('El vuelo asintótico')).toBeVisible();
  await map.getByRole('button', { name: 'Jugar' }).click();
  await expect(map).toHaveCount(0);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('07', { exact: false }).first()).toBeVisible();
});

test('con todas las fases superadas se puede ver el final', async ({
  page,
}) => {
  const bridge = [
    {
      id: 'seg-1',
      kind: 'sin',
      xStart: -6.23,
      xEnd: 5.5,
      x0: 0,
      a: 1.1,
      b: 0.5,
      y0: 1.5,
      customExpr: '0',
      exprX0: 0,
    },
  ];
  await page.addInitScript((saved) => {
    const ids = ['sine', 'fractal', 'gravity', 'infinite', 'chaos'];
    const launch = {
      speed: 6.2,
      angle: -0.157,
      gravity: 9.8,
      restitution: 0.3,
    };
    const record = { time: 5, stars: 3, score: 2000, bridge: saved, launch };
    const all = ids.flatMap((id) => [`${id}-1`, `${id}-2`]);
    localStorage.setItem(
      'mathrider_progress_v3',
      JSON.stringify({
        ...Object.fromEntries(all.map((id) => [id, record])),
        'fractal-1': { ...record, stars: 2 },
      })
    );
  }, bridge);
  await page.goto('/');
  await page.getByRole('button', { name: 'Fases' }).click();
  await page.getByRole('button', { name: 'Ver el final' }).click();
  await expect(page.getByText('¡Enhorabuena!')).toBeVisible();
  await expect(page.getByText('1.1·sin(0.50·x) + 1.5')).toHaveCount(10);
  await expect(page.getByRole('img', { name: 'e^iπ + 1 = 0' })).toBeAttached();
  await expect(page.getByText(/^Una onda más ella misma/)).toBeAttached();
  // La que no se completó no se desvela
  await expect(page.getByText('Ecuación sin completar')).toHaveCount(1);
  await expect(page.getByText('Problema de Basilea')).toHaveCount(0);
  for (const vector of [
    'v = 7.6·e−0.05πi',
    'g = 9.8·e−πi/2',
    'r = 0.30·eπi/2',
  ]) {
    await expect(page.getByText(vector)).toHaveCount(10);
  }

  // Un toque lo acelera y sube solo hasta el fin
  await page.getByText('¡Enhorabuena!').click();
  const home = page.getByRole('button', { name: 'Inicio' });
  await expect(home).toBeInViewport({ timeout: 60_000 });
  await home.click();
  await expect(
    page.getByRole('button', { name: 'Comenzar expedición' })
  ).toBeVisible();
});

test('el menú del móvil tapa la partida y devuelve a ella', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'movil', 'En escritorio no hay menú');
  await openGame(page);
  const menu = page.getByRole('dialog', { name: 'Menú' });
  const formula = page.getByText('x ∈ [').first();
  await expect(formula).toBeVisible();

  await page.getByRole('button', { name: 'Menú' }).click();
  await expect(menu.getByText('El puente del seno')).toBeVisible();
  await expect(formula).toHaveCount(0);
  // Las preferencias, solo en Ajustes
  await expect(menu.getByRole('button', { name: /sonido/i })).toHaveCount(0);
  await expect(menu.getByText('Intentos')).toHaveCount(0);

  // Lo que se abre desde el menú vuelve al menú
  for (const [button, title] of [
    ['Ajustes', 'Ajustes'],
    ['Ayuda', 'Ayuda'],
    ['Fases', 'Mapa de expedición'],
  ] as const) {
    await menu.getByRole('button', { name: button }).click();
    const opened = page.getByRole('dialog', { name: title });
    await opened.getByRole('button', { name: 'Cerrar' }).click();
    await expect(opened).toHaveCount(0);
    await expect(menu).toBeVisible();
  }
  await menu.getByRole('button', { name: 'Seguir' }).click();
  await expect(menu).toHaveCount(0);
  await expect(formula).toBeVisible();

  // Con el orbe rodando no se puede abrir
  await pullOrb(page, -30, 0);
  await expect(page.getByRole('button', { name: 'Parar' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Menú' })).toHaveCount(0);
});

test('la ayuda sale la primera vez, enseña los gestos y lleva a jugar', async ({
  page,
}) => {
  const help = page.getByRole('dialog', { name: 'Ayuda' });
  const start = page.getByRole('button', { name: 'Comenzar expedición' });
  await page.goto('/');
  await start.click();
  await expect(help.getByText('Tira de Moebius')).toBeVisible();
  await help.getByRole('button', { name: 'Gravedad' }).click();
  await expect(help.getByText('Desde la fase 5')).toBeVisible();
  await expect(help.getByText('g = ')).toBeVisible();
  await help.getByRole('button', { name: 'El tramo' }).last().click();
  for (const name of ['Altura', 'Forma', 'Función']) {
    const step = help.getByRole('button', { name, exact: true });
    await expect(step).toBeInViewport({ ratio: 1 });
  }
  await expect(help.getByText(/sin\(/)).toBeVisible();
  await help.getByRole('button', { name: 'Jugar' }).click();
  await expect(help).toHaveCount(0);

  // La escena, parada bajo la ayuda, vuelve a responder
  await pullOrb(page, -30, 0);
  await expect(page.getByText('¡DERROTA!')).toBeVisible({ timeout: 90_000 });

  // Ya vista, no vuelve a salir sola
  await page.reload();
  await start.click();
  await expect(scene(page)).toBeVisible();
  await expect(help).toHaveCount(0);
});

test('la ayuda se abre en la partida sin tocar el puente', async ({ page }, {
  project,
}) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Seno', exact: true }).click();
  const sine = page.getByText(/^0\.8·sin\(0\.90/).first();
  await expect(sine).toBeVisible();
  if (project.name === 'movil') {
    await page.getByRole('button', { name: 'Menú' }).click();
  }
  await page.getByRole('button', { name: 'Ayuda' }).click();
  const help = page.getByRole('dialog', { name: 'Ayuda' });
  await expect(help).toBeVisible();
  await help.getByRole('button', { name: 'Cerrar' }).click();
  await expect(help).toHaveCount(0);
  if (project.name === 'movil') {
    await page.getByRole('button', { name: 'Seguir' }).click();
  }
  await expect(sine).toBeVisible();
});

test('ayuda, ajustes y mapa paran el tiro', async ({ page }, { project }) => {
  test.skip(
    project.name === 'movil',
    'En móvil no se abren con el orbe rodando'
  );
  test.slow();
  await openGame(page);
  const time = page.locator('header').getByText(/^\d+\.\ds$/);
  for (const [button, title] of [
    ['Ayuda', 'Ayuda'],
    ['Ajustes', 'Ajustes'],
    ['Fases', 'Mapa de expedición'],
  ] as const) {
    await pullOrb(page, -30, 0);
    await expect(time).toHaveText(/^\d\.[1-9]s$/);
    await page.getByRole('button', { name: button }).click();
    const opened = page.getByRole('dialog', { name: title });
    await expect(opened).toBeVisible();
    // El paso que ya estaba en marcha
    await page.waitForTimeout(500);
    const stoppedAt = await time.textContent();
    await page.waitForTimeout(3000);
    await expect(time).toHaveText(stoppedAt!);

    await opened.getByRole('button', { name: 'Cerrar' }).click();
    await expect(time).not.toHaveText(stoppedAt!);
    // Y sigue hasta el final
    await expect(page.getByText('¡DERROTA!')).toBeVisible({ timeout: 90_000 });
    await page.getByRole('button', { name: 'Reintentar' }).click();
  }
});

test('los ajustes cambian el idioma y se recuerdan', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ajustes' }).click();
  const settings = page.getByRole('dialog', { name: 'Ajustes' });
  await settings
    .getByRole('group', { name: 'Sonido' })
    .getByRole('button', { name: 'No' })
    .click();
  await settings.getByRole('button', { name: 'Euskara' }).click();
  await expect(page.getByRole('dialog', { name: 'Ezarpenak' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'eu');

  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Hasi espedizioa' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Ezarpenak' }).click();
  await expect(
    page
      .getByRole('group', { name: 'Soinua' })
      .getByRole('button', { name: 'Ez' })
  ).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Itxi' }).click();
  await page.getByRole('button', { name: 'Honi buruz' }).click();
  const about = page.getByRole('dialog', { name: 'Honi buruz' });
  await expect(about.getByText(/bertsioa$/)).toBeVisible();
  // Solo se puede cerrar
  await expect(about.getByRole('button')).toHaveCount(1);
});

test('borrar el progreso pide confirmación', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'mathrider_progress_v3',
      JSON.stringify({ 'sine-1': { time: 5, stars: 2, score: 2000 } })
    )
  );
  await page.reload();
  await expect(page.getByText('01/10')).toBeVisible();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Borrar', exact: true }).click();
  await page.getByRole('button', { name: 'No', exact: true }).last().click();
  await page.getByRole('button', { name: 'Borrar', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(page.getByText('Progreso borrado')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('00/10')).toBeVisible();
});

test('un puente compartido se abre con su tiro y no puntúa sin tocarlo', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('mathrider_help_v1', JSON.stringify({ isSeen: true }));
  });
  const segment = { x0: 0, b: 0, customExpr: '0', exprX0: 0 };
  const link = encodeSharedBridge({
    levelIndex: 0,
    launch: { speed: 6.2, angle: -0.157, gravity: 9.81, restitution: 0.1 },
    segments: [
      {
        ...segment,
        id: 'seg-1',
        kind: 'line',
        xStart: -6.23,
        xEnd: 0,
        x0: -5.5,
        a: -0.15,
        y0: 1.95,
      },
      {
        ...segment,
        id: 'seg-2',
        kind: 'sin',
        xStart: 0,
        xEnd: 5.5,
        a: 1.2,
        b: 0.57,
        y0: 1.1,
      },
    ],
  });
  await page.goto(`/${link}`);
  await expect(page.getByText('1.2·sin(0.57·x) + 1.1').first()).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await page.getByRole('button', { name: 'Repetir el último tiro' }).click();
  await expect(page.getByText('¡FASE COMPLETA!')).toBeVisible();
  await expect(page.getByText(/^Puente compartido/)).toBeVisible();
  const saved = await page.evaluate(() =>
    localStorage.getItem('mathrider_progress_v3')
  );
  expect(saved ?? '').not.toContain('sine-1');
});

test('el progreso se guarda en un archivo y se recupera', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'mathrider_progress_v3',
      JSON.stringify({ 'sine-1': { time: 5, stars: 2, score: 2000 } })
    )
  );
  await page.reload();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar copia' }).click();
  const file = await (await download).path();
  await page.getByRole('button', { name: 'Borrar', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, borrar' }).click();
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText('Progreso recuperado')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('01/10')).toBeVisible();
});

test('sin 3D avisa en vez de quedarse en negro', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('no puede mostrar 3D');
});

test('la música suena tras un toque, en bucle, y se quita en Ajustes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { musicLog: log });
    window.AudioContext = class extends AudioContext {
      override createBufferSource() {
        const source = super.createBufferSource();
        const start = source.start.bind(source);
        const stop = source.stop.bind(source);
        source.start = (...args) => {
          const { loop, loopStart, loopEnd } = source;
          log.push(`start ${loop} ${(loopEnd - loopStart).toFixed(2)}`);
          start(...args);
        };
        source.stop = (...args) => {
          log.push('stop');
          stop(...args);
        };
        return source;
      }
    };
  });
  const readLog = () =>
    page.evaluate(() => (window as unknown as { musicLog: string[] }).musicLog);
  const downloads: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.mp3')) downloads.push(request.url());
  });
  const music = page.getByRole('group', { name: 'Música' });

  await page.goto('/');
  const settings = page.getByRole('button', { name: 'Ajustes' });
  await expect(settings).toBeVisible();
  expect(downloads).toHaveLength(0);
  await settings.click();
  await expect.poll(readLog).toEqual(['start true 136.97']);
  await music.getByRole('button', { name: 'No' }).click();
  await expect.poll(readLog).toEqual(['start true 136.97', 'stop']);

  // Ya guardada: no se vuelve a descargar
  await music.getByRole('button', { name: 'Sí' }).click();
  await expect.poll(async () => (await readLog()).length).toBe(3);
  expect(downloads).toHaveLength(1);

  // Quitada, ni se pide
  await music.getByRole('button', { name: 'No' }).click();
  await page.evaluate(() => caches.delete('mathrider-music'));
  await page.reload();
  await settings.click();
  await expect(music.getByRole('button', { name: 'No' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await page.waitForTimeout(1000);
  expect(downloads).toHaveLength(1);
});
