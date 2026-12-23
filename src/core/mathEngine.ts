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

export interface MathCompileError {
  ok: false;
  error: string;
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

function validateAst(node: MathNode): string | null {
  let error: string | null = null;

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
      error =
        'Expresión no permitida: usa solo una fórmula matemática en función de x.';
      return;
    }

    if (type === 'SymbolNode') {
      const name = (child as unknown as { name: string }).name;
      if (!ALLOWED_SYMBOLS.has(name)) {
        error = `Símbolo no reconocido: "${name}". Usa x y funciones estándar (sin, cos, sqrt, etc.).`;
      }
    }
  });

  return error;
}

export function compileMathExpression(raw: string): MathCompileResult {
  if (!parse) {
    return {
      ok: false,
      error: hasLoadFailed
        ? 'No se han podido cargar las fórmulas. Vuelve a entrar en la fase.'
        : 'Cargando las fórmulas…',
    };
  }
  const normalized = normalizeEquation(raw);
  if (!normalized) {
    return {
      ok: false,
      error: 'Escribe una ecuación f(x) para generar el terreno.',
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
      return { ok: false, error: 'La ecuación debe devolver un número real.' };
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
    const message = err instanceof Error ? err.message : 'Sintaxis inválida';
    return { ok: false, error: `Error de sintaxis: ${message}` };
  }
}
