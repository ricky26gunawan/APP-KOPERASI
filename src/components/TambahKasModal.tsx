import React, { useState } from 'react';
import { Wallet, X, ArrowDownLeft, Plus, Check } from 'lucide-react';
import { formatLocalYMD, formatRupiah, formatTanggalDDMMYYYY } from '../utils/koperasiStorage';
import { TransaksiKas } from '../types/koperasi';

interface TambahKasModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaksiKas: (trx: Omit<TransaksiKas, 'id'>) => void;
  saldoSaatIni: number;
}

const PRESET_NOMINAL = [
  { label: '+500 Rb', value: 500000 },
  { label: '+1 Jt', value: 1000000 },
  { label: '+2 Jt', value: 2000000 },
  { label: '+5 Jt', value: 5000000 },
  { label: '+10 Jt', value: 10000000 },
  { label: '+20 Jt', value: 20000000 },
  { label: '+50 Jt', value: 50000000 },
];

const PRESET_KETERANGAN = [
  'Suntikan modal kas harian koperasi PASARIBU',
  'Tambahan modal kas pengurus / pemilik',
  'Cadangan likuiditas pencairan pinjaman',
  'Penerimaan setoran kas tunai',
];

export const TambahKasModal: React.FC<TambahKasModalProps> = ({
  isOpen,
  onClose,
  onAddTransaksiKas,
  saldoSaatIni,
}) => {
  const [nominal, setNominal] = useState<number>(2000000);
  const [kategori, setKategori] = useState<'modal_awal' | 'kutipan_harian' | 'lainnya'>('modal_awal');
  const [tanggal, setTanggal] = useState<string>(formatLocalYMD(new Date()));
  const [keterangan, setKeterangan] = useState<string>('Suntikan modal kas harian koperasi PASARIBU');

  if (!isOpen) return null;

  const saldoSetelahTambah = saldoSaatIni + (nominal > 0 ? nominal : 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nominal <= 0) return;

    onAddTransaksiKas({
      tanggal,
      tipe: 'masuk',
      kategori,
      nominal,
      keterangan: keterangan.trim() || 'Suntikan dana modal kas koperasi PASARIBU',
    });

    onClose();
  };

  const handleAddPreset = (val: number) => {
    setNominal((prev) => (prev > 0 ? prev + val : val));
  };

  const handleSetPreset = (val: number) => {
    setNominal(val);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Tambah Kas Koperasi
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                  KAS MASUK
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Suntikkan dana kas atau modal operasional ke buku kas Koperasi PASARIBU
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual Preview Box */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Saldo Kas Saat Ini:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono-numbers">
              {formatRupiah(saldoSaatIni)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
            <span className="flex items-center gap-1">
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Suntikan Kas Masuk:
            </span>
            <span className="font-bold text-sm font-mono-numbers">
              + {formatRupiah(nominal > 0 ? nominal : 0)}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Estimasi Saldo Baru:
            </span>
            <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono-numbers">
              {formatRupiah(saldoSetelahTambah)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Nominal Input & Quick Presets */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Nominal Suntikan Kas (Rp) *</span>
              <span className="text-[11px] font-normal text-slate-400">Pilih cepat atau ketik</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                Rp
              </span>
              <input
                type="number"
                min="1000"
                step="50000"
                required
                value={nominal || ''}
                onChange={(e) => setNominal(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full h-12 pl-12 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-lg font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
                placeholder="0"
              />
            </div>

            {/* Quick Amount Chips */}
            <div className="flex flex-wrap gap-1.5 mt-1">
              {PRESET_NOMINAL.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleSetPreset(preset.value)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    nominal === preset.value
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleAddPreset(1000000)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 transition-colors flex items-center gap-0.5"
                title="Tambahkan 1 Juta ke nominal saat ini"
              >
                <Plus className="w-3 h-3" />
                <span>Tambah 1 Jt</span>
              </button>
            </div>
          </div>

          {/* Kategori Sumber Dana */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Kategori / Sumber Dana Kas Masuk
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setKategori('modal_awal')}
                className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                  kategori === 'modal_awal'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                <span className="text-xs font-bold flex items-center gap-1">
                  {kategori === 'modal_awal' && <Check className="w-3 h-3 text-emerald-600" />}
                  Modal Pemilik
                </span>
                <span className="text-[10px] text-slate-400">Suntikan dana pengurus</span>
              </button>

              <button
                type="button"
                onClick={() => setKategori('kutipan_harian')}
                className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                  kategori === 'kutipan_harian'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                <span className="text-xs font-bold flex items-center gap-1">
                  {kategori === 'kutipan_harian' && <Check className="w-3 h-3 text-emerald-600" />}
                  Penerimaan Tunai
                </span>
                <span className="text-[10px] text-slate-400">Setoran langsung</span>
              </button>

              <button
                type="button"
                onClick={() => setKategori('lainnya')}
                className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                  kategori === 'lainnya'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                <span className="text-xs font-bold flex items-center gap-1">
                  {kategori === 'lainnya' && <Check className="w-3 h-3 text-emerald-600" />}
                  Kas Lainnya
                </span>
                <span className="text-[10px] text-slate-400">Pemasukan lain</span>
              </button>
            </div>
          </div>

          {/* Tanggal & Keterangan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tanggal Masuk
                </label>
                <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatTanggalDDMMYYYY(tanggal)}
                </span>
              </div>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Keterangan Transaksi
              </label>
              <input
                type="text"
                required
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Contoh: Suntikan modal kas harian koperasi PASARIBU"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Suggested Description Chips */}
          <div className="flex flex-wrap gap-1">
            {PRESET_KETERANGAN.map((desc) => (
              <button
                key={desc}
                type="button"
                onClick={() => setKeterangan(desc)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 transition-colors text-left"
              >
                + {desc}
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={nominal <= 0}
              className="px-5 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition-all shadow-md shadow-emerald-600/25 flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>Setorkan Kas (+ {formatRupiah(nominal)})</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
