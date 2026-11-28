import React from 'react';
import { Volume2, VolumeX, Moon, Sun, Keyboard, History } from 'lucide-react';

export type CalculatorTab = 'standard' | 'scientific' | 'financial' | 'converter';

interface HeaderProps {
  activeTab: CalculatorTab;
  onTabChange: (tab: CalculatorTab) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isDark: boolean;
  onToggleDark: () => void;
  locale: 'id' | 'en';
  onToggleLocale: () => void;
  onOpenShortcuts: () => void;
  historyCount: number;
  onToggleHistory: () => void;
  isHistoryOpen: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  soundEnabled,
  onToggleSound,
  isDark,
  onToggleDark,
  locale,
  onToggleLocale,
  onOpenShortcuts,
  historyCount,
  onToggleHistory,
  isHistoryOpen,
}) => {
  return (
    <header className="flex items-center justify-between gap-4 md:gap-8 px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors shrink-0">
      {/* Zone 1: Brand Wordmark */}
      <div className="flex items-center gap-2 shrink-0">
        <a href="/" className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap flex items-center gap-1.5">
          <span className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-mono font-black text-base shadow-sm">
            ±
          </span>
          <span>Kalku<span className="text-amber-500">Plus</span></span>
        </a>
      </div>

      {/* Zone 2: Navigation Links / Segmented Tabs */}
      <nav className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full">
        <button
          type="button"
          onClick={() => onTabChange('standard')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'standard'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Standar
        </button>
        <button
          type="button"
          onClick={() => onTabChange('scientific')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'scientific'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Ilmiah
        </button>
        <button
          type="button"
          onClick={() => onTabChange('financial')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'financial'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Finansial
        </button>
        <button
          type="button"
          onClick={() => onTabChange('converter')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'converter'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Konverter
        </button>
      </nav>

      {/* Zone 3: Primary Utility Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Toggle history drawer */}
        <button
          type="button"
          onClick={onToggleHistory}
          className={`relative p-2 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center min-h-[36px] min-w-[36px] ${
            isHistoryOpen
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400'
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
          }`}
          title="Riwayat Perhitungan"
          aria-label="Riwayat Perhitungan"
        >
          <History className="w-4 h-4" />
          {historyCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] flex items-center justify-center">
              {historyCount > 99 ? '99+' : historyCount}
            </span>
          )}
        </button>

        {/* Separator style button: ID (1.000,00) vs EN (1,000.00) */}
        <button
          type="button"
          onClick={onToggleLocale}
          className="px-2 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors min-h-[36px] flex items-center gap-1"
          title={`Format angka: ${locale === 'id' ? 'Indonesia (1.234,5)' : 'Internasional (1,234.5)'}`}
        >
          <span className="font-mono text-[11px] font-semibold">{locale.toUpperCase()}</span>
        </button>

        {/* Sound feedback toggle */}
        <button
          type="button"
          onClick={onToggleSound}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
          title={soundEnabled ? 'Suara Tombol Aktif' : 'Suara Tombol Mati'}
          aria-label="Toggle Sound"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
        </button>

        {/* Keyboard shortcut info */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors min-h-[36px] min-w-[36px] hidden sm:flex items-center justify-center"
          title="Panduan Tombol Keyboard"
          aria-label="Keyboard Shortcuts"
        >
          <Keyboard className="w-4 h-4" />
        </button>

        {/* Dark / Light toggle */}
        <button
          type="button"
          onClick={onToggleDark}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
          title={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          aria-label="Toggle Theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </div>
    </header>
  );
};
