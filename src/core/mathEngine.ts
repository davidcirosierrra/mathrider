import type { MathNode } from 'mathjs/number';

const ALLOWED_SYMBOLS = new Set([
  'x',
  'pi',
  'e',
  'tau',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
  'log',
  'log10',
  'log2',
  'pow',
  'min',
  'max',
  'floor',
  'ceil',
  'round',
  'sign',
  'mod',
]);

/** mathjs pesa bastante y solo lo usa la función Libre: se carga aparte. */
let parse: typeof import('mathjs/number').parse | null = null;
let hasLoadFailed = false;

export async function loadMathEngine(): Promise<void> {
  try {
    ({ parse } = await import('mathjs/number'));
    hasLoadFailed = false;
  } catch {
    hasLoadFailed = true;
  }
}

export function isMathEngineReady(): boolean {
  return parse !== null;
}

export interface MathCompileSuccess {
  ok: true;
  normalized: string;
  evaluate: (x: number) => number;
}

/** Qué ha fallado; el texto lo pone `i18n`. */
export interface EquationError {
  code:
    | 'loading'
    | 'loadFailed'
    | 'empty'
    | 'notAllowed'
    | 'unknownSymbol'
    | 'notANumber'
    | 'syntax'
    | 'undefinedHere';
  /** El símbolo desconocido o lo que dice mathjs, en inglés. */
  detail?: string;
}

export interface MathCompileError {
  ok: false;
  error: EquationError;
}

export type MathCompileResult = MathCompileSuccess | MathCompileError;

export function normalizeEquation(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:f\s*\(\s*x\s*\)|y)\s*=\s*/i, '')
    .replace(/[·×]/g, '*')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/\bsen\s*\(/gi, 'sin(');
}

function validateAst(node: MathNode): EquationError | null {
  let error: EquationError | null = null;

  node.traverse((child) => {
    if (error) return;

    const type = child.type;
    if (
      type === 'AssignmentNode' ||
      type === 'FunctionAssignmentNode' ||
      type === 'BlockNode' ||
      type === 'ObjectNode' ||
      type === 'AccessorNode' ||
      type === 'IndexNode'
    ) {
      error = { code: 'notAllowed' };
      return;
    }

    if (type === 'SymbolNode') {
      const name = (child as unknown as { name: string }).name;
      if (!ALLOWED_SYMBOLS.has(name)) {
        error = { code: 'unknownSymbol', detail: name };
      }
    }
  });

  return error;
}

export function compileMathExpression(raw: string): MathCompileResult {
  if (!parse) {
    return {
      ok: false,
      error: { code: hasLoadFailed ? 'loadFailed' : 'loading' },
    };
  }
  const normalized = normalizeEquation(raw);
  if (!normalized) {
    return {
      ok: false,
      error: { code: 'empty' },
    };
  }

  try {
    const ast = parse(normalized);
    const validationError = validateAst(ast);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const compiled = ast.compile();
    // Prueba en x = 0: descubre argumentos mal puestos. Un NaN vale, porque
    // sqrt(x - 1) no existe ahí pero sí más adelante
    const testVal: unknown = compiled.evaluate({ x: 0 });
    if (typeof testVal !== 'number') {
      return { ok: false, error: { code: 'notANumber' } };
    }

    const evaluate = (x: number): number => {
      try {
        const result: unknown = compiled.evaluate({ x });
        if (typeof result !== 'number' || !Number.isFinite(result)) {
          return Number.NaN;
        }
        return result;
      } catch {
        return Number.NaN;
      }
    };

    return { ok: true, normalized, evaluate };
  } catch (err) {
    const detail = err instanceof Error ? err.message : '';
    return { ok: false, error: { code: 'syntax', detail } };
  }
}
