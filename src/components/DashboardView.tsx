import React from 'react';
import {
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Coins,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  UserCheck,
  PlusCircle,
  CheckSquare,
} from 'lucide-react';
import { Nasabah, Pinjaman, KutipanHarian, TransaksiKas } from '../types/koperasi';
import { formatRupiah, formatTanggalDDMMYYYY, parseLocalYMD } from '../utils/koperasiStorage';

interface DashboardViewProps {
  nasabahList: Nasabah[];
  pinjamanList: Pinjaman[];
  kutipanList: KutipanHarian[];
  transaksiKasList: TransaksiKas[];
  onNavigate: (tab: 'dashboard' | 'ceklist' | 'nasabah' | 'pinjaman' | 'buku_kas') => void;
  onOpenPinjamanBaru: () => void;
  onOpenTambahKas?: () => void;
  todayDate: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  nasabahList,
  pinjamanList,
  kutipanList,
  transaksiKasList,
  onNavigate,
  onOpenPinjamanBaru,
  onOpenTambahKas,
  todayDate,
}) => {
  // 1. Calculate Uang Yang Sedang Berjalan (Active & overdue/macet outstanding loans)
  const pinjamanAktif = pinjamanList.filter((p) => p.status !== 'lunas' && p.sisaTagihan > 0);
  const uangSedangBerjalan = pinjamanAktif.reduce((acc, p) => acc + p.sisaTagihan, 0);
  const totalPokokTersalurkan = pinjamanList.reduce((acc, p) => acc + p.pokokPinjaman, 0);

  // 2. Arus Kas
  const totalKasMasuk = transaksiKasList
    .filter((t) => t.tipe === 'masuk')
    .reduce((acc, t) => acc + t.nominal, 0);

  const totalKasKeluar = transaksiKasList
    .filter((t) => t.tipe === 'keluar')
    .reduce((acc, t) => acc + t.nominal, 0);

  const saldoKasSaatIni = totalKasMasuk - totalKasKeluar;

  // 3. Kutipan Hari Ini
  const kutipanHariIni = kutipanList.filter((k) => k.tanggal === todayDate);
  const nominalTerkumpulHariIni = kutipanHariIni.reduce((acc, k) => acc + k.nominalBayar, 0);
  const targetKutipanHariIni = pinjamanAktif.reduce((acc, p) => acc + p.angsuranPerHari, 0);
  const persentaseCapaianHariIni =
    targetKutipanHariIni > 0
      ? Math.round((nominalTerkumpulHariIni / targetKutipanHariIni) * 100)
      : 0;

  // 4. Potensi & Realisasi Keuntungan Bunga (20%)
  const totalBungaSemua = pinjamanList.reduce((acc, p) => acc + p.nominalBunga, 0);

  // 5. Status Nasabah yang tidak bayar hari ini
  const nasabahTidakBayarHariIni = kutipanHariIni.filter((k) => k.status === 'tidak_bayar');

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Hero Welcome & Quick Action Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8 border border-slate-700/60 shadow-lg">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1.5 max-w-xl">
            <span className="text-amber-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>
                Hari Ini: {parseLocalYMD(todayDate).toLocaleDateString('id-ID', { weekday: 'long' })},{' '}
                {formatTanggalDDMMYYYY(todayDate)}
              </span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Sistem Operasional Koperasi PASARIBU
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm">
              Pantau arus kas masuk dan keluar secara akurat, kelola pinjaman bunga 20%, dan catat kutipan harian nasabah di lapangan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('ceklist')}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md shadow-amber-500/20 active:scale-95"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Ceklist Harian Hari Ini</span>
            </button>

            {onOpenTambahKas && (
              <button
                type="button"
                onClick={onOpenTambahKas}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md shadow-emerald-600/20 active:scale-95 cursor-pointer"
              >
                <Wallet className="w-4 h-4" />
                <span>+ Tambah Kas</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenPinjamanBaru}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Pinjaman Baru</span>
            </button>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 5 Key Metric Cards (Tabular Figures, Single Elevation) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Uang Yang Sedang Berjalan */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Uang Sedang Berjalan
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono-numbers text-slate-900 dark:text-white">
              {formatRupiah(uangSedangBerjalan)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
              <span>{pinjamanAktif.length} pinjaman aktif di lapangan</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Kas Masuk Hari Ini (Kutipan) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kutipan Masuk Hari Ini
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400">
              {formatRupiah(nominalTerkumpulHariIni)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
              <span>Target: {formatRupiah(targetKutipanHariIni)}</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {persentaseCapaianHariIni}%
              </span>
            </div>
          </div>
        </div>

        {/* Metric 3: Total Kas Keluar (Pencairan) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Kas Keluar (Pencairan)
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono-numbers text-slate-900 dark:text-white">
              {formatRupiah(totalKasKeluar)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span>Pokok tersalurkan: {formatRupiah(totalPokokTersalurkan)}</span>
            </div>
          </div>
        </div>

        {/* Metric 4: Saldo Kas Koperasi */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Saldo Kas Riil Koperasi
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono-numbers text-slate-900 dark:text-white">
              {formatRupiah(saldoKasSaatIni)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                <span>Est. Laba: {formatRupiah(totalBungaSemua)}</span>
              </span>
              {onOpenTambahKas && (
                <button
                  type="button"
                  onClick={onOpenTambahKas}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <span>+ Tambah</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid 2 Columns: Ceklist Harian Ringkas & Arus Kas Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Status Penagihan Harian (7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Progres Ceklist Kutipan Hari Ini
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ceklist')}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              <span>Buka Selengkapnya</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Progress bar visual */}
          <div className="py-4">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
              <span>Terkumpul: {formatRupiah(nominalTerkumpulHariIni)}</span>
              <span className="font-bold text-slate-900 dark:text-white">{persentaseCapaianHariIni}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${Math.min(100, persentaseCapaianHariIni)}%` }}
              />
            </div>
          </div>

          {/* Perhatian: Nasabah Tidak Bayar Hari Ini */}
          {nasabahTidakBayarHariIni.length > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 mb-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300 mb-1">
                <AlertTriangle className="w-4 h-4" />
                <span>{nasabahTidakBayarHariIni.length} Nasabah Tidak Bayar Hari Ini:</span>
              </div>
              <div className="flex flex-col gap-1.5 text-xs">
                {nasabahTidakBayarHariIni.map((kut) => {
                  const nas = nasabahList.find((n) => n.id === kut.nasabahId);
                  return (
                    <div key={kut.id} className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                      <span className="font-medium">{nas?.nama || 'Nasabah'}</span>
                      <span className="text-[11px] text-rose-600 dark:text-rose-400 italic">
                        {kut.alasanTidakBayar || 'Belum ada alasan'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick list of active loans */}
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-2 font-medium">Nasabah</th>
                  <th className="py-2 font-medium">Wilayah / Kios</th>
                  <th className="py-2 font-medium text-right">Wajib Harian</th>
                  <th className="py-2 font-medium text-center">Status Hari Ini</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {pinjamanAktif.slice(0, 5).map((pinj) => {
                  const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
                  const kutipan = kutipanHariIni.find((k) => k.pinjamanId === pinj.id);

                  let statusBadge = (
                    <span className="text-[11px] text-slate-500 font-medium">Belum dikutipkan</span>
                  );

                  if (kutipan?.status === 'lunas') {
                    statusBadge = (
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Lunas</span>
                      </span>
                    );
                  } else if (kutipan?.status === 'tidak_bayar') {
                    statusBadge = (
                      <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                        Tidak Bayar
                      </span>
                    );
                  }

                  return (
                    <tr key={pinj.id} className="hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors">
                      <td className="py-2.5 font-medium text-slate-900 dark:text-white">
                        {nas?.nama || 'N/A'}
                      </td>
                      <td className="py-2.5 text-slate-500 dark:text-slate-400">
                        {nas?.wilayah || '-'}
                      </td>
                      <td className="py-2.5 font-mono-numbers text-right font-semibold text-slate-800 dark:text-slate-200">
                        {formatRupiah(pinj.angsuranPerHari)}
                      </td>
                      <td className="py-2.5 text-center">{statusBadge}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kolom Kanan: Arus Kas Keluar Masuk Terbaru (5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-500" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Laporan Arus Kas Keluar Masuk
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('buku_kas')}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
              >
                <span>Buku Kas</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* List 5 transaksi kas terakhir */}
            <div className="py-3 flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
              {transaksiKasList.slice(-5).reverse().map((trx) => (
                <div key={trx.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        trx.tipe === 'masuk'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {trx.tipe === 'masuk' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {trx.keterangan}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {formatTanggalDDMMYYYY(trx.tanggal)}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`font-mono-numbers font-bold text-right shrink-0 ${
                      trx.tipe === 'masuk'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {trx.tipe === 'masuk' ? '+' : '-'} {formatRupiah(trx.nominal)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ringkasan Kas Bawah */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
            <span className="text-slate-500">Saldo Riil Saat Ini:</span>
            <span className="font-mono-numbers text-base font-bold text-slate-900 dark:text-white">
              {formatRupiah(saldoKasSaatIni)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
