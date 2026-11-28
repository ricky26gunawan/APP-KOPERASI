import React from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Users,
  HandCoins,
  BookOpen,
  Sun,
  Moon,
  PlusCircle,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';

export type KoperasiNavTab = 'dashboard' | 'ceklist' | 'nasabah' | 'pinjaman' | 'buku_kas';

interface KoperasiNavbarProps {
  activeTab: KoperasiNavTab;
  onTabChange: (tab: KoperasiNavTab) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onOpenPinjamanBaru: () => void;
  onResetData: () => void;
  onClearAllData: () => void;
  onOpenTambahKas?: () => void;
  uangBerjalan: number;
}

export const KoperasiNavbar: React.FC<KoperasiNavbarProps> = ({
  activeTab,
  onTabChange,
  isDark,
  onToggleDark,
  onOpenPinjamanBaru,
  onResetData,
  onClearAllData,
  onOpenTambahKas,
}) => {
  const [isDbMenuOpen, setIsDbMenuOpen] = React.useState(false);
  const [isConfirmClearAllOpen, setIsConfirmClearAllOpen] = React.useState(false);
  const [isConfirmResetOpen, setIsConfirmResetOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Logo & Title */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-slate-950 font-black flex items-center justify-center text-lg shadow-sm border border-amber-400/30">
            P
          </div>
          <div className="flex flex-col">
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-none whitespace-nowrap">
              Koperasi <span className="text-amber-600 dark:text-amber-500">PASARIBU</span>
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-1 hidden sm:inline">
              Simpan Pinjam & Kutipan Harian
            </span>
          </div>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'dashboard'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('ceklist')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'ceklist'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 text-amber-500" />
            <span>Ceklist Harian</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('nasabah')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'nasabah'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Nasabah</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('pinjaman')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'pinjaman'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <HandCoins className="w-3.5 h-3.5 text-emerald-500" />
            <span>Pinjaman</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('buku_kas')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'buku_kas'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Buku Kas</span>
          </button>
        </nav>

        {/* Zone 3: Primary Action & Controls */}
        <div className="flex items-center gap-2 shrink-0 relative">
          {onOpenTambahKas && (
            <button
              type="button"
              onClick={onOpenTambahKas}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
              title="Tambah / Suntik Dana Kas Koperasi"
            >
              <Wallet className="w-4 h-4" />
              <span>+ Tambah Kas</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPinjamanBaru}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Pinjaman Baru</span>
          </button>

          {/* Database management toggle */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDbMenuOpen(!isDbMenuOpen)}
              title="Kelola Data & Reset"
              aria-label="Kelola Data"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {isDbMenuOpen && (
              <div className="absolute right-0 top-11 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-1.5 z-50 flex flex-col gap-1 text-xs animate-fade-in">
                {onOpenTambahKas && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsDbMenuOpen(false);
                      onOpenTambahKas();
                    }}
                    className="w-full text-left p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Tambah Kas (Setor Modal)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsDbMenuOpen(false);
                    setIsConfirmResetOpen(true);
                  }}
                  className="w-full text-left p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium transition-colors cursor-pointer"
                >
                  Muat Contoh Data Pasaribu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDbMenuOpen(false);
                    setIsConfirmClearAllOpen(true);
                  }}
                  className="w-full text-left p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-semibold transition-colors border-t border-slate-100 dark:border-slate-800 cursor-pointer"
                >
                  Kosongkan Semua Data (Mulai Nol)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleDark}
            title={isDark ? 'Mode Terang' : 'Mode Gelap'}
            aria-label="Toggle Theme"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </div>

      {/* Modal Konfirmasi Reset Contoh Data */}
      <ConfirmModal
        isOpen={isConfirmResetOpen}
        title="Muat Ulang Contoh Data?"
        message="Data saat ini akan digantikan dengan contoh data awal simulasi Koperasi PASARIBU."
        confirmText="Ya, Muat Contoh Data"
        cancelText="Batal"
        isDanger={false}
        onConfirm={() => {
          onResetData();
          setIsConfirmResetOpen(false);
        }}
        onCancel={() => setIsConfirmResetOpen(false)}
      />

      {/* Modal Konfirmasi Kosongkan Semua Data */}
      <ConfirmModal
        isOpen={isConfirmClearAllOpen}
        title="Kosongkan Semua Data?"
        message="PERINGATAN: Seluruh data anggota nasabah, catatan pinjaman, ceklist harian, dan seluruh buku kas akan dihapus bersih. Anda akan mulai dari database kosong. Lanjutkan?"
        confirmText="Ya, Kosongkan Semua"
        cancelText="Batal"
        isDanger={true}
        onConfirm={() => {
          onClearAllData();
          setIsConfirmClearAllOpen(false);
        }}
        onCancel={() => setIsConfirmClearAllOpen(false)}
      />
    </header>
  );
};
