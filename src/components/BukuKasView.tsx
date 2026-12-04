import React, { useState } from 'react';
import {
  BookOpen,
  ArrowDownLeft,
  ArrowUpRight,
  PlusCircle,
  Filter,
  Calendar,
  Wallet,
  Download,
  X,
  Trash2,
} from 'lucide-react';
import { TransaksiKas } from '../types/koperasi';
import { formatRupiah, formatTanggalDDMMYYYY } from '../utils/koperasiStorage';
import { ConfirmModal } from './ConfirmModal';
import { TambahKasModal } from './TambahKasModal';

interface BukuKasViewProps {
  transaksiKasList: TransaksiKas[];
  onAddTransaksiKas: (trx: Omit<TransaksiKas, 'id'>) => void;
  onDeleteTransaksiKas: (id: string) => void;
  onClearAllKas: () => void;
  uangSedangBerjalan: number;
}

export const BukuKasView: React.FC<BukuKasViewProps> = ({
  transaksiKasList,
  onAddTransaksiKas,
  onDeleteTransaksiKas,
  onClearAllKas,
  uangSedangBerjalan,
}) => {
  const [tipeFilter, setTipeFilter] = useState<'semua' | 'masuk' | 'keluar'>('semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTambahKasOpen, setIsTambahKasOpen] = useState(false);
  const [isConfirmClearKasOpen, setIsConfirmClearKasOpen] = useState(false);
  const [trxToDelete, setTrxToDelete] = useState<TransaksiKas | null>(null);

  // Form
  const [tipe, setTipe] = useState<'masuk' | 'keluar'>('masuk');
  const [kategori, setKategori] = useState<'kutipan_harian' | 'pencairan_pinjaman' | 'modal_awal' | 'biaya_operasional' | 'lainnya'>('modal_awal');
  const [nominal, setNominal] = useState<number>(500000);
  const [keterangan, setKeterangan] = useState<string>('');
  const [tanggal, setTanggal] = useState<string>(new Date().toISOString().split('T')[0]);

  const totalMasuk = transaksiKasList
    .filter((t) => t.tipe === 'masuk')
    .reduce((acc, t) => acc + t.nominal, 0);

  const totalKeluar = transaksiKasList
    .filter((t) => t.tipe === 'keluar')
    .reduce((acc, t) => acc + t.nominal, 0);

  const saldoKasSaatIni = totalMasuk - totalKeluar;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nominal <= 0 || !keterangan.trim()) return;

    onAddTransaksiKas({
      tanggal,
      tipe,
      kategori,
      nominal,
      keterangan,
    });

    setIsModalOpen(false);
    setKeterangan('');
  };

  const filteredList = transaksiKasList
    .filter((t) => {
      if (tipeFilter !== 'semua' && t.tipe !== tipeFilter) return false;
      return true;
    })
    .slice()
    .reverse();

  // Export CSV
  const handleExportCSV = () => {
    if (transaksiKasList.length === 0) return;
    const headers = ['ID', 'Tanggal', 'Tipe', 'Kategori', 'Nominal (Rp)', 'Keterangan'];
    const rows = transaksiKasList.map((t) => [
      t.id,
      formatTanggalDDMMYYYY(t.tanggal),
      t.tipe.toUpperCase(),
      t.kategori,
      t.nominal,
      `"${t.keterangan.replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `buku-kas-pasaribu-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-500" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Buku Arus Kas Koperasi PASARIBU
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pencatatan real-time kas masuk (kutipan harian, modal) dan kas keluar (pencairan pinjaman, operasional)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Primary Action: Tambah Kas Masuk */}
          <button
            type="button"
            onClick={() => setIsTambahKasOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md shadow-emerald-600/20 active:scale-95 cursor-pointer"
          >
            <Wallet className="w-4 h-4" />
            <span>+ Tambah Kas (Setor Modal)</span>
          </button>

          {/* Secondary Action: Catat Pengeluaran */}
          <button
            type="button"
            onClick={() => {
              setTipe('keluar');
              setKategori('biaya_operasional');
              setIsModalOpen(true);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
            <span>- Catat Pengeluaran</span>
          </button>

          {transaksiKasList.length > 0 && (
            <button
              type="button"
              onClick={() => setIsConfirmClearKasOpen(true)}
              className="px-3 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Bersihkan seluruh mutasi kas"
            >
              <Trash2 className="w-4 h-4" />
              <span>Kosongkan Kas</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* 2. Ringkasan Kas 3 Kotak */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Kas Masuk */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Total Arus Kas Masuk
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 mt-2">
            + {formatRupiah(totalMasuk)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Setoran harian & modal awal</span>
        </div>

        {/* Kas Keluar */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              Total Arus Kas Keluar
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono-numbers text-rose-600 dark:text-rose-400 mt-2">
            - {formatRupiah(totalKeluar)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Pencairan pinjaman & operasional</span>
        </div>

        {/* Saldo Riil & Uang Berjalan */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Saldo Kas Tersedia
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono-numbers text-slate-900 dark:text-white mt-2">
            {formatRupiah(saldoKasSaatIni)}
          </div>
          <div className="flex items-center justify-between text-[11px] mt-1">
            <span className="text-amber-600 dark:text-amber-400 font-medium">
              Uang di lapangan: {formatRupiah(uangSedangBerjalan)}
            </span>
            <button
              type="button"
              onClick={() => setIsTambahKasOpen(true)}
              className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              <PlusCircle className="w-3 h-3" />
              <span>Tambah Kas</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Filter tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
        <button
          type="button"
          onClick={() => setTipeFilter('semua')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            tipeFilter === 'semua'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Semua Mutasi ({transaksiKasList.length})
        </button>
        <button
          type="button"
          onClick={() => setTipeFilter('masuk')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            tipeFilter === 'masuk'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Kas Masuk
        </button>
        <button
          type="button"
          onClick={() => setTipeFilter('keluar')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            tipeFilter === 'keluar'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Kas Keluar
        </button>
      </div>

      {/* 4. Table Mutasi Kas */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">Tanggal</th>
                <th className="py-3 px-4 font-semibold">Tipe</th>
                <th className="py-3 px-4 font-semibold">Kategori</th>
                <th className="py-3 px-4 font-semibold">Keterangan</th>
                <th className="py-3 px-4 font-semibold text-right">Nominal</th>
                <th className="py-3 px-3 font-semibold text-center w-12">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-slate-500">
                    Tidak ada catatan transaksi arus kas.
                  </td>
                </tr>
              ) : (
                filteredList.map((trx) => (
                  <tr key={trx.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatTanggalDDMMYYYY(trx.tanggal)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          trx.tipe === 'masuk'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {trx.tipe === 'masuk' ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                        <span>{trx.tipe === 'masuk' ? 'MASUK' : 'KELUAR'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium capitalize">
                      {trx.kategori.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-slate-900 dark:text-white font-medium">
                      {trx.keterangan}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-numbers font-bold text-sm whitespace-nowrap ${
                        trx.tipe === 'masuk'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {trx.tipe === 'masuk' ? '+' : '-'} {formatRupiah(trx.nominal)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => setTrxToDelete(trx)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Hapus transaksi ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Catat Transaksi Kas Manual */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Catat Transaksi Kas Baru
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Jenis Arus Kas
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTipe('masuk')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      tipe === 'masuk'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    + Kas Masuk (Penerimaan)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipe('keluar')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      tipe === 'keluar'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    - Kas Keluar (Pengeluaran)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kategori
                </label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
                >
                  {tipe === 'masuk' ? (
                    <>
                      <option value="modal_awal">Modal Masuk / Tambahan Kas</option>
                      <option value="kutipan_harian">Kutipan Harian Nasabah</option>
                      <option value="lainnya">Pemasukan Lainnya</option>
                    </>
                  ) : (
                    <>
                      <option value="biaya_operasional">Biaya Operasional / Bensin / Makan</option>
                      <option value="pencairan_pinjaman">Pencairan Pinjaman</option>
                      <option value="lainnya">Pengeluaran Lainnya</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  min="1000"
                  required
                  value={nominal}
                  onChange={(e) => setNominal(parseFloat(e.target.value) || 0)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  required
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan Transaksi
                </label>
                <input
                  type="text"
                  required
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Bensin petugas penagih rute Pasar Sentral"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Kosongkan Seluruh Kas */}
      <ConfirmModal
        isOpen={isConfirmClearKasOpen}
        title="Kosongkan Seluruh Kas?"
        message="Apakah Anda yakin ingin menghapus seluruh catatan mutasi buku kas? Seluruh saldo kas masuk dan keluar akan direset menjadi Rp 0. Tindakan ini tidak dapat dibatalkan."
        confirmText="Ya, Kosongkan Kas"
        cancelText="Batal"
        isDanger={true}
        onConfirm={() => {
          onClearAllKas();
          setIsConfirmClearKasOpen(false);
        }}
        onCancel={() => setIsConfirmClearKasOpen(false)}
      />

      {/* Modal Konfirmasi Hapus Transaksi Tertentu */}
      {trxToDelete && (
        <ConfirmModal
          isOpen={true}
          title="Hapus Catatan Transaksi Kas?"
          message={`Hapus transaksi "${trxToDelete.keterangan}" sebesar ${formatRupiah(trxToDelete.nominal)} (${trxToDelete.tipe === 'masuk' ? 'Kas Masuk' : 'Kas Keluar'}) dari buku kas?`}
          confirmText="Ya, Hapus Transaksi"
          cancelText="Batal"
          isDanger={true}
          onConfirm={() => {
            onDeleteTransaksiKas(trxToDelete.id);
            setTrxToDelete(null);
          }}
          onCancel={() => setTrxToDelete(null)}
        />
      )}

      {/* Modal Tambah Kas (Setor Modal) */}
      <TambahKasModal
        isOpen={isTambahKasOpen}
        onClose={() => setIsTambahKasOpen(false)}
        onAddTransaksiKas={onAddTransaksiKas}
        saldoSaatIni={saldoKasSaatIni}
      />
    </div>
  );
};
