import React from 'react';

interface StandardKeypadProps {
  onInputDigit: (digit: string) => void;
  onInputOperator: (op: string) => void;
  onClear: () => void;
  onAllClear: () => void;
  onToggleSign: () => void;
  onPercentage: () => void;
  onInputParenthesis: (paren: string) => void;
  onCalculate: () => void;
  onMemoryAction: (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => void;
  hasMemory: boolean;
  onSquareRoot: () => void;
}

export const StandardKeypad: React.FC<StandardKeypadProps> = ({
  onInputDigit,
  onInputOperator,
  onAllClear,
  onToggleSign,
  onPercentage,
  onInputParenthesis,
  onCalculate,
  onMemoryAction,
  hasMemory,
  onSquareRoot,
}) => {
  // Memory buttons
  const memoryButtons: Array<{ label: string; action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS'; disabled?: boolean }> = [
    { label: 'MC', action: 'MC', disabled: !hasMemory },
    { label: 'MR', action: 'MR', disabled: !hasMemory },
    { label: 'M+', action: 'M+' },
    { label: 'M-', action: 'M-' },
    { label: 'MS', action: 'MS' },
  ];

  return (
    <div className="w-full flex flex-col gap-2.5 sm:gap-3">
      {/* Memory Bar */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {memoryButtons.map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={() => onMemoryAction(btn.action)}
            disabled={btn.disabled}
            className={`py-2 px-1 text-xs font-semibold rounded-lg transition-all text-center ${
              btn.disabled
                ? 'text-slate-300 dark:text-slate-600 bg-transparent cursor-not-allowed'
                : 'text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Main Grid: 4 columns */}
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {/* Row 1 */}
        <button
          type="button"
          onClick={onAllClear}
          className="h-12 sm:h-14 rounded-xl text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 active:scale-95 border border-rose-200/60 dark:border-rose-900/50 font-semibold text-base sm:text-lg transition-all flex items-center justify-center shadow-sm"
        >
          AC
        </button>
        <button
          type="button"
          onClick={() => onInputParenthesis('(')}
          className="h-12 sm:h-14 rounded-xl text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/60 font-semibold text-base sm:text-lg transition-all flex items-center justify-center shadow-sm"
        >
          (
        </button>
        <button
          type="button"
          onClick={() => onInputParenthesis(')')}
          className="h-12 sm:h-14 rounded-xl text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/60 font-semibold text-base sm:text-lg transition-all flex items-center justify-center shadow-sm"
        >
          )
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('÷')}
          className="h-12 sm:h-14 rounded-xl text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 active:scale-95 border border-amber-200 dark:border-amber-800/60 font-bold text-xl transition-all flex items-center justify-center shadow-sm"
        >
          ÷
        </button>

        {/* Row 2 */}
        <button
          type="button"
          onClick={() => onInputDigit('7')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          7
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('8')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          8
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('9')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          9
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('×')}
          className="h-12 sm:h-14 rounded-xl text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 active:scale-95 border border-amber-200 dark:border-amber-800/60 font-bold text-xl transition-all flex items-center justify-center shadow-sm"
        >
          ×
        </button>

        {/* Row 3 */}
        <button
          type="button"
          onClick={() => onInputDigit('4')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          4
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('5')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          5
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('6')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          6
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('−')}
          className="h-12 sm:h-14 rounded-xl text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 active:scale-95 border border-amber-200 dark:border-amber-800/60 font-bold text-xl transition-all flex items-center justify-center shadow-sm"
        >
          −
        </button>

        {/* Row 4 */}
        <button
          type="button"
          onClick={() => onInputDigit('1')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          1
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('2')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          2
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('3')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          3
        </button>
        <button
          type="button"
          onClick={() => onInputOperator('+')}
          className="h-12 sm:h-14 rounded-xl text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 active:scale-95 border border-amber-200 dark:border-amber-800/60 font-bold text-xl transition-all flex items-center justify-center shadow-sm"
        >
          +
        </button>

        {/* Row 5 */}
        <button
          type="button"
          onClick={onToggleSign}
          className="h-12 sm:h-14 rounded-xl text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/60 font-semibold text-base sm:text-lg transition-all flex items-center justify-center shadow-sm"
          title="Ubah tanda positif/negatif"
        >
          ±
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('0')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-semibold text-lg sm:text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => onInputDigit('.')}
          className="h-12 sm:h-14 rounded-xl text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200 dark:border-slate-700/70 font-bold text-xl transition-all flex items-center justify-center shadow-sm font-mono-numbers"
        >
          ,
        </button>
        <button
          type="button"
          onClick={onCalculate}
          className="h-12 sm:h-14 rounded-xl text-slate-950 bg-amber-500 hover:bg-amber-400 active:scale-95 font-bold text-2xl transition-all flex items-center justify-center shadow-md shadow-amber-500/20"
        >
          =
        </button>
      </div>

      {/* Quick shortcuts helper row: Percent & Sqrt */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onPercentage}
          className="h-10 rounded-lg text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-slate-200/60 dark:border-slate-700/50 text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-1"
        >
          <span>Persen (%)</span>
        </button>
        <button
          type="button"
          onClick={onSquareRoot}
          className="h-10 rounded-lg text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-slate-200/60 dark:border-slate-700/50 text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-1"
        >
          <span>Akar Kuadrat (√x)</span>
        </button>
      </div>
    </div>
  );
};
