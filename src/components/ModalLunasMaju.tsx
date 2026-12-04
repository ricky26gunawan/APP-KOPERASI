import React, { useEffect, useState } from 'react';
import { Sparkles, Calendar, CheckCircle2, PlusCircle, X, Percent } from 'lucide-react';
import { Nasabah, Pinjaman } from '../types/koperasi';
import { formatRupiah, formatTanggalDDMMYYYY } from '../utils/koperasiStorage';

interface ModalLunasMajuProps {
  isOpen: boolean;
  onClose: () => void;
  pinjaman: Pinjaman | null;
  nasabah: Nasabah | null;
  todayDate: string;
  onConfirmLunasMaju: (params: {
    pinjamanId: string;
    nominalBayar: number;
    potongan: number;
    tanggalLunas: string;
    catatan: string;
    lanjutPinjamanBaru: boolean;
  }) => void;
}

export const ModalLunasMaju: React.FC<ModalLunasMajuProps> = ({
  isOpen,
  onClose,
  pinjaman,
  nasabah,
  todayDate,
  onConfirmLunasMaju,
}) => {
  const [potongan, setPotongan] = useState<number>(0);
  const [nominalBayar, setNominalBayar] = useState<number>(0);
  const [tanggalLunas, setTanggalLunas] = useState<string>(todayDate);
  const [catatan, setCatatan] = useState<string>('');
  const [lanjutPinjamanBaru, setLanjutPinjamanBaru] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && pinjaman) {
      setPotongan(0);
      setNominalBayar(pinjaman.sisaTagihan);
      setTanggalLunas(todayDate);
      setCatatan('');
      setLanjutPinjamanBaru(false);
    }
  }, [isOpen, pinjaman, todayDate]);

  if (!isOpen || !pinjaman) return null;

  const sisaTagihan = pinjaman.sisaTagihan;
  const sisaHariTenor = Math.max(0, pinjaman.tenorHari - pinjaman.hariTerbayar);

  // Estimasi porsi sisa bunga berdasarkan rasio sisa tagihan
  const rasioSisa = pinjaman.totalPinjaman > 0 ? sisaTagihan / pinjaman.totalPinjaman : 0;
  const estimasiSisaBunga = Math.round(pinjaman.nominalBunga * rasioSisa);
  const setengahSisaBunga = Math.round(estimasiSisaBunga / 2 / 1000) * 1000;
  const diskon5Persen = Math.round((sisaTagihan * 0.05) / 1000) * 1000;
  const diskon10Persen = Math.round((sisaTagihan * 0.1) / 1000) * 1000;

  const handlePotonganChange = (val: number) => {
    const cleanPotongan = Math.max(0, Math.min(sisaTagihan, Math.round(val || 0)));
    setPotongan(cleanPotongan);
    setNominalBayar(Math.max(0, sisaTagihan - cleanPotongan));
  };

  const handleNominalBayarChange = (val: number) => {
    const cleanBayar = Math.max(0, Math.min(sisaTagihan, Math.round(val || 0)));
    setNominalBayar(cleanBayar);
    setPotongan(Math.max(0, sisaTagihan - cleanBayar));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmLunasMaju({
      pinjamanId: pinjaman.id,
      nominalBayar,
      potongan,
      tanggalLunas: tanggalLunas || todayDate,
      catatan: catatan.trim(),
      lanjutPinjamanBaru,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Lunas Maju (Pelunasan Dipercepat)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-800 dark:text-slate-200">
                  {nasabah?.nama || 'Nasabah'}
                </strong>{' '}
                · <span className="font-mono">{pinjaman.noPinjaman}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Loan Current Status Summary */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[10px] text-slate-400 block">Total Tagihan</span>
            <span className="font-mono-numbers font-bold text-slate-800 dark:text-slate-200">
              {formatRupiah(pinjaman.totalPinjaman)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block">Sudah Masuk</span>
            <span className="font-mono-numbers font-bold text-emerald-600 dark:text-emerald-400">
              {formatRupiah(pinjaman.totalTerbayar)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block">Progress Tenor</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {pinjaman.hariTerbayar}/{pinjaman.tenorHari} Hr
              {sisaHariTenor > 0 && (
                <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-normal">
                  Sisa {sisaHariTenor} hari lagi
                </span>
              )}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-rose-500 font-semibold block">Sisa Tagihan</span>
            <span className="font-mono-numbers font-extrabold text-rose-600 dark:text-rose-400">
              {formatRupiah(sisaTagihan)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Quick Discount / Potongan Presets */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5 text-emerald-500" />
              <span>Pilihan Potongan / Keringanan Lunas Maju</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handlePotonganChange(0)}
                className={`p-2 rounded-xl border text-center text-[11px] font-bold transition-all cursor-pointer ${
                  potongan === 0
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                Bayar Penuh
                <span className="block text-[10px] font-normal opacity-80">Potongan Rp 0</span>
              </button>

              <button
                type="button"
                onClick={() => handlePotonganChange(diskon5Persen)}
                className={`p-2 rounded-xl border text-center text-[11px] font-bold transition-all cursor-pointer ${
                  potongan === diskon5Persen && diskon5Persen > 0
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                Diskon 5%
                <span className="block text-[10px] font-normal opacity-80">
                  -{formatRupiah(diskon5Persen)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePotonganChange(diskon10Persen)}
                className={`p-2 rounded-xl border text-center text-[11px] font-bold transition-all cursor-pointer ${
                  potongan === diskon10Persen && diskon10Persen > 0
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                Diskon 10%
                <span className="block text-[10px] font-normal opacity-80">
                  -{formatRupiah(diskon10Persen)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePotonganChange(setengahSisaBunga)}
                className={`p-2 rounded-xl border text-center text-[11px] font-bold transition-all cursor-pointer ${
                  potongan === setengahSisaBunga && setengahSisaBunga > 0
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                ½ Sisa Bunga
                <span className="block text-[10px] font-normal opacity-80">
                  -{formatRupiah(setengahSisaBunga)}
                </span>
              </button>
            </div>
          </div>

          {/* Two-way Synced Potongan & Nominal Bayar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Potongan Lunas Maju (Rp)
              </label>
              <input
                type="number"
                min={0}
                max={sisaTagihan}
                step={1000}
                value={potongan}
                onChange={(e) => handlePotonganChange(parseFloat(e.target.value) || 0)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                Jumlah Dibayar Nasabah (Rp) *
              </label>
              <input
                type="number"
                required
                min={0}
                max={sisaTagihan}
                step={1000}
                value={nominalBayar}
                onChange={(e) => handleNominalBayarChange(parseFloat(e.target.value) || 0)}
                className="w-full h-11 px-3 rounded-xl border-2 border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 font-mono font-extrabold text-emerald-700 dark:text-emerald-300 text-base focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Tanggal Lunas Maju & Catatan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tanggal Lunas Maju
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="date"
                    required
                    value={tanggalLunas}
                    onChange={(e) => setTanggalLunas(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <span className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                  {formatTanggalDDMMYYYY(tanggalLunas)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catatan Pelunasan (Opsional)
              </label>
              <input
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Misal: Lunas maju untuk ambil baru"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Option: Directly create a new loan (Top-Up / Pinjam Ulang) */}
          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 cursor-pointer">
            <input
              type="checkbox"
              checked={lanjutPinjamanBaru}
              onChange={(e) => setLanjutPinjamanBaru(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-amber-500 cursor-pointer"
            />
            <div className="text-xs">
              <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1">
                <PlusCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Sekalian Buat Pinjaman Baru (Top-Up / Perpanjang)</span>
              </span>
              <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80 block mt-0.5">
                Setelah pinjaman ini ditutup lunas, langsung buka form pencairan pinjaman baru untuk {nasabah?.nama || 'nasabah ini'}.
              </span>
            </div>
          </label>

          {/* Summary Box */}
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs flex items-center justify-between gap-2">
            <div>
              <span className="text-emerald-800 dark:text-emerald-300 font-semibold block">
                Total Masuk Kas Koperasi
              </span>
              <span className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
                Status pinjaman otomatis menjadi LUNAS (Sisa Rp 0)
              </span>
            </div>
            <span className="font-mono-numbers text-lg font-black text-emerald-700 dark:text-emerald-300">
              {formatRupiah(nominalBayar)}
            </span>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {lanjutPinjamanBaru ? 'Lunaskan & Buat Pinjaman Baru' : 'Konfirmasi Lunas Maju'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
