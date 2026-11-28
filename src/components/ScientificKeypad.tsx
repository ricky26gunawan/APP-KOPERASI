import React, { useState } from 'react';
import { AngleMode } from '../utils/mathEngine';

interface ScientificKeypadProps {
  onInputDigit: (digit: string) => void;
  onInputOperator: (op: string) => void;
  onInputFunction: (funcName: string) => void;
  onInputConstant: (constant: string) => void;
  onAllClear: () => void;
  onToggleSign: () => void;
  onInputParenthesis: (paren: string) => void;
  onCalculate: () => void;
  angleMode: AngleMode;
  onToggleAngleMode: () => void;
  onFactorial: () => void;
  onInverse: () => void;
  onPower: (power: string) => void;
}

export const ScientificKeypad: React.FC<ScientificKeypadProps> = ({
  onInputDigit,
  onInputOperator,
  onInputFunction,
  onInputConstant,
  onAllClear,
  onToggleSign,
  onInputParenthesis,
  onCalculate,
  angleMode,
  onToggleAngleMode,
  onFactorial,
  onInverse,
  onPower,
}) => {
  const [isSecond, setIsSecond] = useState(false);

  return (
    <div className="w-full flex flex-col gap-2">
      {/* Top Scientific Controls: 2nd, DEG/RAD, Constants */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setIsSecond(!isSecond)}
          className={`py-2 px-1 text-xs font-bold rounded-lg transition-all text-center ${
            isSecond
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'text-slate-700 dark:text-slate-300 bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 active:scale-95'
          }`}
        >
          2nd
        </button>

        <button
          type="button"
          onClick={onToggleAngleMode}
          className="py-2 px-1 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-300 bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 active:scale-95 transition-all text-center"
        >
          {angleMode}
        </button>

        <button
          type="button"
          onClick={() => onInputConstant('π')}
          className="py-2 px-1 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all text-center"
        >
          π
        </button>

        <button
          type="button"
          onClick={() => onInputConstant('e')}
          className="py-2 px-1 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all text-center italic"
        >
          e
        </button>

        <button
          type="button"
          onClick={() => onInputConstant('1.6180339887')}
          className="py-2 px-1 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all text-center"
          title="Rasio Emas (Golden Ratio φ)"
        >
          φ
        </button>
      </div>

      {/* Scientific Grid: 5 columns on mobile & desktop */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {/* Row 1: Trig and standard functions */}
        <button
          type="button"
          onClick={() => onInputFunction(isSecond ? 'asin(' : 'sin(')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          {isSecond ? 'sin⁻¹' : 'sin'}
        </button>
        <button
          type="button"
          onClick={() => onInputFunction(isSecond ? 'acos(' : 'cos(')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          {isSecond ? 'cos⁻¹' : 'cos'}
        </button>
        <button
          type="button"
          onClick={() => onInputFunction(isSecond ? 'atan(' : 'tan(')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          {isSecond ? 'tan⁻¹' : 'tan'}
        </button>
        <button
          type="button"
          onClick={() => onInputParenthesis('(')}
          className="h-11 sm:h-12 rounded-xl text-sm font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 active:scale-95 transition-all"
        >
          (
        </button>
        <button
          type="button"
          onClick={() => onInputParenthesis(')')}
          className="h-11 sm:h-12 rounded-xl text-sm font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 active:scale-95 transition-all"
        >
          )
        </button>

        {/* Row 2: Logs and powers */}
        <button
          type="button"
          onClick={() => onInputFunction(isSecond ? 'exp(' : 'ln(')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          {isSecond ? 'eˣ' : 'ln'}
        </button>
        <button
          type="button"
          onClick={() => onInputFunction(isSecond ? 'log2(' : 'log(')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          {isSecond ? 'log₂' : 'log₁₀'}
        </button>
        <button
          type="button"
          onClick={() => onPower(isSecond ? '^3' : '^2')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          {isSecond ? 'x³' : 'x²'}
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('^')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          xʸ
        </button>
        <button
          type="button"
          onClick={onAllClear}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-bold bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 active:scale-95 transition-all border border-rose-200/50 dark:border-rose-900/50"
        >
          AC
        </button>

        {/* Row 3: Roots, Factorial, and Numbers (7, 8, 9, ÷) */}
        <button
          type="button"
          onClick={() => onInputFunction(isSecond ? '³√' : '√')}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          {isSecond ? '³√x' : '√x'}
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('7')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          7
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('8')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          8
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('9')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          9
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('÷')}
          className="h-11 sm:h-12 rounded-xl text-lg font-bold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 active:scale-95 transition-all border border-amber-200/70 dark:border-amber-800/60 shadow-sm"
        >
          ÷
        </button>

        {/* Row 4: Factorial, 4, 5, 6, × */}
        <button
          type="button"
          onClick={onFactorial}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          n!
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('4')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          4
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('5')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          5
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('6')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          6
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('×')}
          className="h-11 sm:h-12 rounded-xl text-lg font-bold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 active:scale-95 transition-all border border-amber-200/70 dark:border-amber-800/60 shadow-sm"
        >
          ×
        </button>

        {/* Row 5: 1/x, 1, 2, 3, − */}
        <button
          type="button"
          onClick={onInverse}
          className="h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-medium bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 active:scale-95 transition-all"
        >
          1/x
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('1')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          1
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('2')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          2
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('3')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          3
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('−')}
          className="h-11 sm:h-12 rounded-xl text-lg font-bold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 active:scale-95 transition-all border border-amber-200/70 dark:border-amber-800/60 shadow-sm"
        >
          −
        </button>

        {/* Row 6: ±, 0, ., +, = */}
        <button
          type="button"
          onClick={onToggleSign}
          className="h-11 sm:h-12 rounded-xl text-sm font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 active:scale-95 transition-all"
        >
          ±
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('0')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('.')}
          className="h-11 sm:h-12 rounded-xl text-base sm:text-lg font-bold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 active:scale-95 transition-all border border-slate-200 dark:border-slate-700 font-mono-numbers shadow-sm"
        >
          ,
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('+')}
          className="h-11 sm:h-12 rounded-xl text-lg font-bold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 active:scale-95 transition-all border border-amber-200/70 dark:border-amber-800/60 shadow-sm"
        >
          +
        </button>
        <button
          type="button"
          onClick={onCalculate}
          className="h-11 sm:h-12 rounded-xl text-xl font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 active:scale-95 transition-all shadow-md shadow-amber-500/20"
        >
          =
        </button>
      </div>
    </div>
  );
};
