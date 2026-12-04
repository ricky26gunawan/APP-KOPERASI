import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  X,
  Calendar,
  Save,
  CheckCircle2,
  Clock,
  Plus,
  Minus,
  AlertCircle,
} from 'lucide-react';
import { Pinjaman } from '../types/koperasi';
import { formatLocalYMD, formatRupiah, formatTanggalDDMMYYYY, hitungJatuhTempo, hitungRincianPinjaman } from '../utils/koperasiStorage';

interface EditPinjamanModalProps {
  isOpen: boolean;
  onClose: () => void;
  pinjaman: Pinjaman | null;
  nasabahName: string;
  onSave: (updatedPinjaman: Pinjaman) => void;
}

export const EditPinjamanModal: React.FC<EditPinjamanModalProps> = ({
  isOpen,
  onClose,
  pinjaman,
  nasabahName,
  onSave,
}) => {
  const [tanggalMulai, setTanggalMulai] = useState<string>('');
  const [tenorHari, setTenorHari] = useState<number>(30);
  const [pokokPinjaman, setPokokPinjaman] = useState<number>(1000000);
  const [persenBunga, setPersenBunga] = useState<number>(20);
  const [hariTerbayar, setHariTerbayar] = useState<number>(0);
  const [totalTerbayar, setTotalTerbayar] = useState<number>(0);
  const [keterangan, setKeterangan] = useState<string>('');
  const [status, setStatus] = useState<'berjalan' | 'lunas' | 'macet'>('berjalan');

  useEffect(() => {
    if (pinjaman) {
      setTanggalMulai(pinjaman.tanggalMulai);
      setTenorHari(pinjaman.tenorHari);
      setPokokPinjaman(pinjaman.pokokPinjaman);
      setPersenBunga(pinjaman.persenBunga);
      setHariTerbayar(pinjaman.hariTerbayar);
      setTotalTerbayar(pinjaman.totalTerbayar);
      setKeterangan(pinjaman.keterangan || '');
      setStatus(pinjaman.status);
    }
  }, [pinjaman]);

  if (!isOpen || !pinjaman) return null;

  // Live Calculations
  const rincian = hitungRincianPinjaman(pokokPinjaman, tenorHari, persenBunga);
  const tanggalJatuhTempo = hitungJatuhTempo(tanggalMulai, tenorHari);
  const sisaTagihan = Math.max(0, rincian.totalPinjaman - totalTerbayar);

  // When changing days paid, auto-update totalTerbayar
  const handleHariTerbayarChange = (days: number) => {
    const validDays = Math.max(0, Math.min(tenorHari, days));
    setHariTerbayar(validDays);
    const calculatedPaid = validDays * rincian.angsuranPerHari;
    setTotalTerbayar(calculatedPaid);
    if (calculatedPaid >= rincian.totalPinjaman) {
      setStatus('lunas');
    } else {
      setStatus('berjalan');
    }
  };

  const handleTotalTerbayarChange = (amount: number) => {
    const validAmount = Math.max(0, amount);
    setTotalTerbayar(validAmount);
    const estimatedDays = rincian.angsuranPerHari > 0 ? Math.floor(validAmount / rincian.angsuranPerHari) : 0;
    setHariTerbayar(Math.min(tenorHari, estimatedDays));
    if (validAmount >= rincian.totalPinjaman) {
      setStatus('lunas');
    } else {
      setStatus('berjalan');
    }
  };

  const handleQuickPastDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    setTanggalMulai(d.toISOString().split('T')[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinjaman) return;

    const finalStatus = sisaTagihan <= 0 ? 'lunas' : status;

    const updated: Pinjaman = {
      ...pinjaman,
      pokokPinjaman,
      persenBunga,
      nominalBunga: rincian.nominalBunga,
      totalPinjaman: rincian.totalPinjaman,
      tenorHari,
      angsuranPerHari: rincian.angsuranPerHari,
      tanggalMulai,
      tanggalJatuhTempo,
      hariTerbayar,
      totalTerbayar,
      sisaTagihan,
      status: finalStatus,
      keterangan: keterangan.trim(),
    };

    onSave(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Atur Pinjaman Nasabah
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {pinjaman.noPinjaman}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nasabah: <span className="font-semibold text-slate-700 dark:text-slate-200">{nasabahName}</span> · Sesuaikan tanggal pengambilan & riwayat angsuran manual
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Section 1: Tanggal Pengambilan Pinjaman */}
          <div className="flex flex-col gap-1.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span>Tanggal Pengambilan / Pencairan Uang *</span>
              </label>
              <span className="text-[11px] text-slate-500 font-mono">
                Jatuh Tempo: <span className="font-bold text-slate-800 dark:text-slate-200">{formatTanggalDDMMYYYY(tanggalJatuhTempo)}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                required
                value={tanggalMulai}
                onChange={(e) => setTanggalMulai(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <span className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-amber-600 dark:text-amber-400 shrink-0">
                {formatTanggalDDMMYYYY(tanggalMulai)}
              </span>
            </div>

            {/* Quick date shortcuts */}
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <span className="text-[10px] text-slate-400 font-medium">Pilihan cepat:</span>
              <button
                type="button"
                onClick={() => setTanggalMulai(formatLocalYMD(new Date()))}
                className="px-2 py-0.5 rounded-md text-[11px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-200"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => handleQuickPastDate(7)}
                className="px-2 py-0.5 rounded-md text-[11px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-200"
              >
                -7 Hari Lalu
              </button>
              <button
                type="button"
                onClick={() => handleQuickPastDate(14)}
                className="px-2 py-0.5 rounded-md text-[11px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-200"
              >
                -14 Hari Lalu
              </button>
              <button
                type="button"
                onClick={() => handleQuickPastDate(30)}
                className="px-2 py-0.5 rounded-md text-[11px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-200"
              >
                -30 Hari Lalu
              </button>
            </div>
          </div>

          {/* Section 2: Pokok Pinjaman & Tenor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pokok Pinjaman (Rp)
              </label>
              <input
                type="number"
                step="50000"
                min="100000"
                required
                value={pokokPinjaman}
                onChange={(e) => setPokokPinjaman(parseFloat(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tenor Pinjaman (Hari)
              </label>
              <div className="flex items-center gap-1">
                {[30, 36, 40].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTenorHari(t)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors ${
                      tenorHari === t
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t} hr
                  </button>
                ))}
                <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => setTenorHari(Math.max(5, tenorHari - 1))}
                    className="w-7 h-8 bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 text-slate-700 dark:text-slate-200"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold font-mono-numbers">
                    {tenorHari}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTenorHari(tenorHari + 1)}
                    className="w-7 h-8 bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 text-slate-700 dark:text-slate-200"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Status Progres Angsuran Manual yang Sudah Berjalan */}
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Penyesuaian Angsuran yang Sudah Berjalan
              </span>
              <span className="text-[11px] text-amber-800 dark:text-amber-400 font-mono">
                Wajib Kutip: {formatRupiah(rincian.angsuranPerHari)}/hari
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hari yang Sudah Dicicil (0 - {tenorHari} hari):
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max={tenorHari}
                    value={hariTerbayar}
                    onChange={(e) => handleHariTerbayarChange(parseInt(e.target.value) || 0)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-xs font-bold"
                  />
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleHariTerbayarChange(hariTerbayar - 1)}
                      className="w-8 h-10 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHariTerbayarChange(hariTerbayar + 1)}
                      className="w-8 h-10 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Total Nominal Sudah Terbayar (Rp):
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={totalTerbayar}
                  onChange={(e) => handleTotalTerbayarChange(parseFloat(e.target.value) || 0)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-xs font-bold"
                />
              </div>
            </div>

            {/* Live Progress Summary */}
            <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/60 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-100 dark:border-amber-900/40">
                <span className="text-[10px] text-slate-400 block">Total Pinjaman</span>
                <span className="font-bold font-mono-numbers text-slate-900 dark:text-white">
                  {formatRupiah(rincian.totalPinjaman)}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-100 dark:border-amber-900/40">
                <span className="text-[10px] text-emerald-600 block">Sudah Dibayar</span>
                <span className="font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400">
                  {formatRupiah(totalTerbayar)}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-100 dark:border-amber-900/40">
                <span className="text-[10px] text-rose-600 block">Sisa Tagihan</span>
                <span className="font-bold font-mono-numbers text-rose-600 dark:text-rose-400">
                  {formatRupiah(sisaTagihan)}
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Status & Catatan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Status Pinjaman
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
              >
                <option value="berjalan">Berjalan (Aktif)</option>
                <option value="lunas">Lunas (Selesai)</option>
                <option value="macet">Macet / Bermasalah</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Keterangan / Catatan Migrasi
              </label>
              <input
                type="text"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Contoh: Migrasi pembukuan manual Pasar Minggu per 10 Mei"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Penyesuaian</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
