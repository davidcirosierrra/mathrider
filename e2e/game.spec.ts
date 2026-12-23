import { expect, test, type Page } from '@playwright/test';

/** Entra en la fase 1 con la mano del tutorial señalando ya el orbe. */
async function openGame(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'mathrider_tutorial_v1',
      JSON.stringify({ seen: ['height', 'shape'] })
    );
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Comenzar expedición' }).click();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(orb(page)).toBeAttached();
}

const orb = (page: Page) => page.locator('[data-tutorial-cue="launch"]');

async function orbCentre(page: Page) {
  const box = await orb(page).boundingBox();
  if (!box) throw new Error('No se ve el orbe');
  return { x: box.x, y: box.y };
}

/** Tira del orbe `dx`, `dy` píxeles y suelta. */
async function pullOrb(page: Page, dx: number, dy: number) {
  const { x, y } = await orbCentre(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

test('arranca sin errores y llega a la partida', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openGame(page);
  await expect(page.getByText('f(x) =').first()).toBeVisible();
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
  // Hacia atrás y algo hacia abajo: el puente inicial de la fase 1 lo permite
  await pullOrb(page, -170, 46);
  await expect(page.getByText('¡FASE COMPLETA!')).toBeVisible();
  const saved = await page.evaluate(() =>
    localStorage.getItem('mathrider_progress_v2')
  );
  expect(saved).toContain('sine-1');
});

test('conserva el progreso guardado con el formato anterior', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'mathrider_progress_v1',
      JSON.stringify({
        bestRecords: { 'sine-1': 5 },
        completedLevels: { 'sine-1': true },
        bestStars: { 'sine-1': 3 },
      })
    );
  });
  await page.goto('/');
  await expect(page.getByText('01/10')).toBeVisible();
  await expect(page.getByText('0002250')).toBeVisible();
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
      'mathrider_progress_v2',
      JSON.stringify({ 'sine-1': { time: 5, stars: 2, score: 2000 } })
    );
  });
  const map = page.getByRole('dialog', { name: 'Mapa de expedición' });
  const start = page.getByRole('button', { name: 'Comenzar expedición' });
  const levels = map.getByRole('button', { name: /^Fase \d+:/ });

  await page.goto('/');
  await page.getByRole('button', { name: 'Seleccionar fase' }).click();
  await expect(levels).toHaveCount(10);
  for (const level of await levels.all()) {
    await expect(level).toBeInViewport({ ratio: 1 });
  }
  // La primera sin superar ya viene elegida
  await expect(levels.nth(1)).toHaveAttribute('aria-pressed', 'true');

  await map.getByRole('button', { name: 'Cerrar' }).click();
  await expect(map).toHaveCount(0);
  await expect(start).toBeVisible();

  await page.getByRole('button', { name: 'Seleccionar fase' }).click();
  await levels.nth(6).click();
  await expect(map.getByText('El vuelo asintótico')).toBeVisible();
  await map.getByRole('button', { name: 'Jugar' }).click();
  await expect(map).toHaveCount(0);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('07', { exact: false }).first()).toBeVisible();
});
