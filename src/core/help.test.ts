import { describe, expect, it } from 'vitest';
import {
  getHelpFrame,
  HELP_LEVEL,
  HELP_PAGES,
  helpSeconds,
  helpStillAt,
  isHelpKnown,
} from './help';
import { getGoalX, getLaunchX, getLaunchY } from './launchPad';
import { evaluateSegments } from './piecewise';

const steps = HELP_PAGES.flatMap((page) => page.steps.map(({ id }) => id));
const segmentSteps = HELP_PAGES[1].steps.map(({ id }) => id);

describe('demostraciones de la ayuda', () => {
  it.each(steps)('%s acaba como empieza, sin dedos en pantalla', (id) => {
    const first = getHelpFrame(id, 0);
    const last = getHelpFrame(id, helpSeconds(id));
    for (const { gesture } of [first, last]) {
      expect(gesture.opacity).toBeCloseTo(0);
      expect(gesture.isDown).toBe(false);
    }
    // El doble toque da la vuelta al ciclo de funciones
    if (id !== 'kind') expect(last.segment.kind).toBe(first.segment.kind);
    expect(last.gravity).toBeCloseTo(first.gravity);
  });

  it.each(segmentSteps)('%s cambia el tramo y no se sale', (id) => {
    const first = getHelpFrame(id, 0).segment;
    expect(getHelpFrame(id, helpStillAt(id)).segment).not.toEqual(first);
    for (let t = 0; t < helpSeconds(id); t += 0.05) {
      const { segment } = getHelpFrame(id, t);
      const { evaluate } = evaluateSegments([segment])[0]!;
      for (const x of [segment.xStart, 0, segment.xEnd]) {
        expect(evaluate(x)).toBeGreaterThan(0);
        expect(evaluate(x)).toBeLessThan(4.5);
      }
    }
  });

  it('el vector de un dedo mide lo mismo que cambia el tramo', () => {
    const { segment, gesture } = getHelpFrame('height', helpStillAt('height'));
    const { y0 } = getHelpFrame('height', 0).segment;
    expect(gesture.points[0].y - gesture.from!.y).toBeCloseTo(segment.y0 - y0);
    const pinch = getHelpFrame('width', helpStillAt('width'));
    const start = getHelpFrame('width', 0);
    const spread = ({ gesture: { points } }: typeof pinch) =>
      points[1]!.x - points[0].x;
    const width = ({ segment: { xStart, xEnd } }: typeof pinch) =>
      xEnd - xStart;
    expect(spread(pinch) - spread(start)).toBeCloseTo(
      width(pinch) - width(start)
    );
  });

  it('el doble toque da dos ondas', () => {
    expect(getHelpFrame('kind', 1.3).gesture.ripples).toHaveLength(2);
    expect(getHelpFrame('height', 1.3).gesture.ripples).toHaveLength(0);
  });

  it('tirar apunta y, al soltar, lleva a Möbius hasta la meta', () => {
    expect(getHelpFrame('pull', 2.2).launch?.speed).toBeGreaterThan(4);
    const start = getHelpFrame('pull', 2.41);
    expect(start.launch).toBeNull();
    expect(start.mobius.x).toBeCloseTo(getLaunchX(HELP_LEVEL), 0);
    expect(start.mobius.y).toBeCloseTo(getLaunchY(HELP_LEVEL), 1);
    const end = getHelpFrame('pull', helpSeconds('pull'));
    expect(end.mobius.x).toBeGreaterThan(getGoalX(HELP_LEVEL) - 1);
    expect(end.mobius.opacity).toBe(0);
  });

  it('bajar la pesa da más gravedad y subir el aro más rebote', () => {
    expect(getHelpFrame('gravity', 2.3).gravity).toBeGreaterThan(
      getHelpFrame('gravity', 0).gravity + 5
    );
    expect(getHelpFrame('bounce', 0).isRingOpen).toBe(false);
    const open = getHelpFrame('bounce', 3.2);
    expect(open.isRingOpen).toBe(true);
    expect(open.restitution).toBeGreaterThan(0.6);
  });
});

describe('quién no necesita ver la ayuda', () => {
  it('quien ya la vio', () => {
    expect(isHelpKnown({ isSeen: true }, null)).toBe(true);
  });
  it('quien aprendió a lanzar con el tutorial antiguo', () => {
    expect(isHelpKnown(null, { seen: ['height', 'shape', 'launch'] })).toBe(
      true
    );
  });
  it('los demás, sí', () => {
    expect(isHelpKnown(null, null)).toBe(false);
    expect(isHelpKnown('roto', { seen: ['height'] })).toBe(false);
    expect(isHelpKnown({}, { seen: 'launch' })).toBe(false);
  });
});
