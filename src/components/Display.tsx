import React, { useState } from 'react';
import { Copy, Check, Delete } from 'lucide-react';
import { AngleMode } from '../utils/mathEngine';

interface DisplayProps {
  expression: string;
  result: string;
  angleMode?: AngleMode;
  hasMemory: boolean;
  onBackspace: () => void;
  onClear: () => void;
  isScientific?: boolean;
}

export const Display: React.FC<DisplayProps> = ({
  expression,
  result,
  angleMode,
  hasMemory,
  onBackspace,
  onClear,
  isScientific = false,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!result || result === 'Error') return;
    // Strip thousand separators if copying raw number or copy formatted
    navigator.clipboard.writeText(result).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  // Determine font size based on result length
  const getFontSize = () => {
    const len = result.length;
    if (len <= 9) return 'text-4xl sm:text-5xl';
    if (len <= 14) return 'text-3xl sm:text-4xl';
    if (len <= 20) return 'text-2xl sm:text-3xl';
    return 'text-xl sm:text-2xl';
  };

  const isError = result.toLowerCase().includes('error') || result.toLowerCase().includes('kesalahan') || result.toLowerCase().includes('tidak terdefinisi');

  return (
    <div className="relative w-full rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] shadow-inner transition-colors">
      {/* Top Meta Bar */}
      <div className="flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500 pb-1">
        <div className="flex items-center gap-2">
          {hasMemory && (
            <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 font-mono font-bold text-[11px]">
              M
            </span>
          )}
          {isScientific && angleMode && (
            <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-medium text-[11px]">
              {angleMode}
            </span>
          )}
        </div>

        {/* Action icons: Backspace, Copy, Clear */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors flex items-center gap-1"
            title="Salin hasil"
            aria-label="Salin hasil"
          >
            {copied ? (
              <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>Tersalin</span>
              </span>
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onBackspace}
            className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            title="Hapus digit terakhir (Backspace)"
            aria-label="Hapus digit terakhir"
          >
            <Delete className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClear}
            className="px-2 py-0.5 text-[11px] font-semibold rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-rose-600 dark:text-rose-400 transition-colors"
            title="Bersihkan kalkulator"
          >
            C
          </button>
        </div>
      </div>

      {/* Middle: Math Expression Display */}
      <div className="w-full overflow-x-auto text-right text-slate-500 dark:text-slate-400 font-mono text-sm sm:text-base py-1 scrollbar-none whitespace-nowrap">
        {expression || <span className="opacity-0">0</span>}
      </div>

      {/* Bottom: Main Number / Computed Result */}
      <div
        className={`w-full overflow-x-auto text-right font-mono-numbers font-bold tracking-tight py-1 transition-all scrollbar-none ${getFontSize()} ${
          isError ? 'text-rose-500 dark:text-rose-400' : 'text-slate-900 dark:text-white'
        }`}
      >
        {result || '0'}
      </div>
    </div>
  );
};
