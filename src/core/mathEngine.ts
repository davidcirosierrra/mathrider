import { compile, parse, type MathNode } from 'mathjs';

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

export interface EquationParams {
  amplitude: number;
  frequency: number;
  offset: number;
}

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

    const compiled = compile(normalized);
    // Smoke-test evaluation at x = 0 to catch arity/runtime issues early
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

export function formatNumber(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  if (Object.is(rounded, -0)) return '0';
  return Number.isInteger(rounded) ? rounded.toFixed(1) : String(rounded);
}

export function buildEquationFromTemplate(
  template: string,
  params: EquationParams
): string {
  const a = formatNumber(params.amplitude);
  const f = formatNumber(params.frequency);
  const dAbs = formatNumber(Math.abs(params.offset));
  const dSign = params.offset >= 0 ? `+ ${dAbs}` : `- ${dAbs}`;

  return template
    .replace(/\{A\}/g, a)
    .replace(/\{F\}/g, f)
    .replace(/\{D_SIGNED\}/g, dSign)
    .replace(/\{D\}/g, formatNumber(params.offset));
}
