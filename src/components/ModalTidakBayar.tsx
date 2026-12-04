import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { ALASAN_TIDAK_BAYAR_OPTIONS, Nasabah, Pinjaman } from '../types/koperasi';
import { formatTanggalDDMMYYYY, parseLocalYMD } from '../utils/koperasiStorage';

interface ModalTidakBayarProps {
  isOpen: boolean;
  onClose: () => void;
  nasabah: Nasabah | null;
  pinjaman: Pinjaman | null;
  targetDate?: string;
  multiLoanCount?: number;
  onSubmit: (alasan: string, catatan: string) => void;
}

export const ModalTidakBayar: React.FC<ModalTidakBayarProps> = ({
  isOpen,
  onClose,
  nasabah,
  pinjaman,
  targetDate,
  multiLoanCount,
  onSubmit,
}) => {
  const [selectedAlasan, setSelectedAlasan] = useState<string>(ALASAN_TIDAK_BAYAR_OPTIONS[0]);
  const [catatan, setCatatan] = useState<string>('');

  if (!isOpen || !nasabah || !pinjaman) return null;

  const formattedTargetDate = targetDate
    ? `${parseLocalYMD(targetDate).toLocaleDateString('id-ID', {
        weekday: 'long',
      })}, ${formatTanggalDDMMYYYY(targetDate)}`
    : 'Hari Ini';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(selectedAlasan, catatan);
    setCatatan('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-rose-50/50 dark:bg-rose-950/20">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
            <AlertCircle className="w-5 h-5" />
            <div>
              <h2 className="text-base font-bold leading-tight">
                Catat Alasan Tidak Bayar
                {multiLoanCount && multiLoanCount > 1 ? ` (${multiLoanCount} Pinjaman)` : ''}
              </h2>
              <span className="text-[11px] font-medium text-rose-600/80 dark:text-rose-300/80">
                Tanggal: {formattedTargetDate}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
            <div className="flex justify-between items-baseline mb-1">
              <span className="font-bold text-slate-900 dark:text-white text-sm">
                {nasabah.nama}
              </span>
              <span className="text-slate-500 font-mono">{nasabah.noAnggota}</span>
            </div>
            <div className="text-slate-600 dark:text-slate-400">
              {nasabah.usaha} · {nasabah.alamat}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Pilih Alasan Tidak Bayar ({formattedTargetDate}):
            </label>
            <div className="flex flex-col gap-2">
              {ALASAN_TIDAK_BAYAR_OPTIONS.map((alasan) => (
                <label
                  key={alasan}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                    selectedAlasan === alasan
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 font-semibold'
                      : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                  }`}
                >
                  <input
                    type="radio"
                    name="alasan"
                    value={alasan}
                    checked={selectedAlasan === alasan}
                    onChange={(e) => setSelectedAlasan(e.target.value)}
                    className="w-4 h-4 text-rose-600 focus:ring-rose-500 border-slate-300"
                  />
                  <span>{alasan}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Catatan Petugas Lapangan (Opsional):
            </label>
            <textarea
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Janji bayar dobel besok jam 11 siang..."
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-sm"
            >
              Simpan Status Tidak Bayar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
