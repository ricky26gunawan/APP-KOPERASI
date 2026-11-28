import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: '0 - 9', desc: 'Memasukkan angka' },
    { key: '+  -  *  /', desc: 'Operasi Tambah, Kurang, Kali, Bagi' },
    { key: 'Enter / =', desc: 'Menghitung hasil perhitungan' },
    { key: 'Backspace', desc: 'Menghapus satu karakter terakhir' },
    { key: 'Esc / C', desc: 'Menghapus seluruh layar (Clear All)' },
    { key: '.  atau  ,', desc: 'Tanda titik/koma desimal' },
    { key: '(  dan  )', desc: 'Tanda kurung buka dan tutup' },
    { key: '%', desc: 'Perhitungan persentase' },
    { key: '^', desc: 'Pangkat bilangan (xʸ)' },
    { key: 'p', desc: 'Konstanta Pi (π ≈ 3.14159)' },
    { key: 'e', desc: 'Konstanta Euler (e ≈ 2.71828)' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Pintasan Keyboard (Shortcuts)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List of shortcuts */}
        <div className="p-5 flex flex-col gap-2 max-h-[70vh] overflow-y-auto">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            Anda dapat mengetik langsung menggunakan keyboard laptop atau PC untuk menghitung lebih cepat:
          </p>

          <div className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
            {shortcuts.map((sc, i) => (
              <div key={i} className="flex items-center justify-between py-2 text-xs">
                <kbd className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono font-semibold text-slate-800 dark:text-slate-200 shadow-xs">
                  {sc.key}
                </kbd>
                <span className="text-slate-600 dark:text-slate-400 font-medium">
                  {sc.desc}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
};
