/**
 * Math Engine for KalkuPlus
 * Safe tokenization, parsing, evaluation, and scientific functions.
 */

export type AngleMode = 'DEG' | 'RAD';

export interface CalculationHistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

// Factorial calculation
export function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n > 170) return Infinity; // JS numbers overflow above 170!
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

// Fix floating point precision anomalies (e.g. 0.1 + 0.2 = 0.30000000000000004)
export function sanitizeFloat(num: number): number {
  if (!Number.isFinite(num)) return num;
  return Number(Math.round(Number(num + 'e+12')) + 'e-12');
}

// Format numbers according to locale
export function formatDisplayNumber(numStr: string, locale: 'id' | 'en' = 'id'): string {
  if (!numStr) return '0';
  if (numStr === 'Error' || numStr === 'Infinity' || numStr === '-Infinity' || numStr === 'NaN') {
    return numStr;
  }

  // Handle scientific notation e.g. 1.23e+15
  if (numStr.includes('e') || numStr.includes('E')) {
    return numStr;
  }

  const parts = numStr.split('.');
  const integerPart = parts[0];
  const decimalPart = parts.length > 1 ? parts[1] : null;

  const isNegative = integerPart.startsWith('-');
  const absInteger = isNegative ? integerPart.slice(1) : integerPart;

  const thousandSep = locale === 'id' ? '.' : ',';
  const decimalSep = locale === 'id' ? ',' : '.';

  const formattedInteger = absInteger.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSep);
  const resultInt = (isNegative ? '-' : '') + formattedInteger;

  if (decimalPart !== null) {
    return `${resultInt}${decimalSep}${decimalPart}`;
  }
  return resultInt;
}

/**
 * Evaluates a mathematical expression safely with scientific functions
 */
export function evaluateExpression(expr: string, angleMode: AngleMode = 'DEG'): { result: number; error?: string } {
  try {
    if (!expr || expr.trim() === '') return { result: 0 };

    // Clean up input representation
    let sanitized = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, `${Math.PI}`)
      .replace(/\be\b/g, `${Math.E}`);

    // Pre-process factorial: number followed by ! e.g. 5! or (3+2)!
    sanitized = sanitized.replace(/(\d+(?:\.\d+)?|\([^)]+\))!/g, (_, match) => {
      const innerVal = evaluateExpression(match, angleMode);
      if (innerVal.error) throw new Error('Invalid factorial operand');
      return `${factorial(innerVal.result)}`;
    });

    // Replace square root √x or √(expr)
    sanitized = sanitized.replace(/√(\d+(?:\.\d+)?|\([^)]+\))/g, 'Math.sqrt($1)');
    // Replace cube root ³√
    sanitized = sanitized.replace(/³√(\d+(?:\.\d+)?|\([^)]+\))/g, 'Math.cbrt($1)');

    // Support power operator ^
    sanitized = sanitized.replace(/\^/g, '**');

    // Scientific function mappings
    const toRad = (val: number) => (angleMode === 'DEG' ? (val * Math.PI) / 180 : val);
    const fromRad = (val: number) => (angleMode === 'DEG' ? (val * 180) / Math.PI : val);

    // Context for evaluating math
    const scope = {
      sin: (x: number) => Math.sin(toRad(x)),
      cos: (x: number) => Math.cos(toRad(x)),
      tan: (x: number) => {
        const rad = toRad(x);
        // check for asymptote at 90 deg, 270 deg etc
        if (Math.abs(Math.cos(rad)) < 1e-14) throw new Error('Undefined');
        return Math.tan(rad);
      },
      asin: (x: number) => fromRad(Math.asin(x)),
      acos: (x: number) => fromRad(Math.acos(x)),
      atan: (x: number) => fromRad(Math.atan(x)),
      ln: (x: number) => {
        if (x <= 0) throw new Error('Invalid input');
        return Math.log(x);
      },
      log: (x: number) => {
        if (x <= 0) throw new Error('Invalid input');
        return Math.log10(x);
      },
      log2: (x: number) => {
        if (x <= 0) throw new Error('Invalid input');
        return Math.log2(x);
      },
      abs: (x: number) => Math.abs(x),
      exp: (x: number) => Math.exp(x),
      sqrt: (x: number) => Math.sqrt(x),
      cbrt: (x: number) => Math.cbrt(x),
      PI: Math.PI,
      E: Math.E,
      PHI: 1.618033988749895,
    };

    // Replace function calls to reference scope
    const funcNames = ['asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'log2', 'log', 'ln', 'abs', 'exp', 'sqrt', 'cbrt'];
    for (const fn of funcNames) {
      const regex = new RegExp(`\\b${fn}\\(`, 'g');
      sanitized = sanitized.replace(regex, `scope.${fn}(`);
    }

    // Disallow dangerous JS keywords
    if (/[a-zA-Z_$]/.test(sanitized.replace(/scope\.[a-zA-Z0-9_]+/g, ''))) {
      const remainingWords = sanitized.replace(/scope\.[a-zA-Z0-9_]+/g, '').match(/[a-zA-Z_$]+/g);
      if (remainingWords && remainingWords.length > 0) {
        return { result: NaN, error: 'Karakter tidak valid' };
      }
    }

    // Evaluate in safe isolated Function with scope
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const evalFn = new Function('scope', `"use strict"; return (${sanitized});`);
    const rawResult = evalFn(scope);

    if (typeof rawResult !== 'number' || isNaN(rawResult)) {
      return { result: NaN, error: 'Hasil Tidak Terdefinisi' };
    }

    return { result: sanitizeFloat(rawResult) };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Kesalahan Format';
    return { result: NaN, error: errorMsg };
  }
}
