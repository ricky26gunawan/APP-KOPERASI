import React, { useState } from 'react';
import {
  HandCoins,
  PlusCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  DollarSign,
  Minus,
  Plus,
  Percent,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import { Nasabah, Pinjaman } from '../types/koperasi';
import { formatRupiah, hitungJatuhTempo, hitungRincianPinjaman } from '../utils/koperasiStorage';
import { ConfirmModal } from './ConfirmModal';
import { EditPinjamanModal } from './EditPinjamanModal';

interface PinjamanViewProps {
  nasabahList: Nasabah[];
  pinjamanList: Pinjaman[];
  onCreatePinjaman: (pinjamanData: {
    nasabahId: string;
    pokokPinjaman: number;
    persenBunga: number;
    tenorHari: number;
    tanggalMulai: string;
    keterangan?: string;
    isSudahBerjalan?: boolean;
    hariTerbayar?: number;
    totalTerbayarManual?: number;
    catatKasKeluar?: boolean;
  }) => void;
  onEditPinjaman: (updatedPinjaman: Pinjaman) => void;
  onPelunasanPinjaman: (pinjamanId: string) => void;
  onDeletePinjaman: (pinjamanId: string) => void;
  isCreateModalOpen: boolean;
  onCloseCreateModal: () => void;
  onOpenCreateModal: () => void;
  preselectedNasabahId?: string | null;
}

export const PinjamanView: React.FC<PinjamanViewProps> = ({
  nasabahList,
  pinjamanList,
  onCreatePinjaman,
  onEditPinjaman,
  onPelunasanPinjaman,
  onDeletePinjaman,
  isCreateModalOpen,
  onCloseCreateModal,
  onOpenCreateModal,
  preselectedNasabahId,
}) => {
  const [statusFilter, setStatusFilter] = useState<'semua' | 'berjalan' | 'lunas'>('berjalan');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [selectedNasabahId, setSelectedNasabahId] = useState<string>(preselectedNasabahId || '');
  const [pokokPinjaman, setPokokPinjaman] = useState<number>(1000000);
  const [persenBunga, setPersenBunga] = useState<number>(20); // Default 20%
  const [tenorHari, setTenorHari] = useState<number>(30); // Default 30 hari
  const [tanggalMulai, setTanggalMulai] = useState<string>(new Date().toISOString().split('T')[0]);
  const [keterangan, setKeterangan] = useState<string>('');

  // Migration & Running Loan Form State
  const [isSudahBerjalan, setIsSudahBerjalan] = useState<boolean>(false);
  const [hariTerbayarManual, setHariTerbayarManual] = useState<number>(0);
  const [totalTerbayarManual, setTotalTerbayarManual] = useState<number>(0);
  const [catatKasKeluar, setCatatKasKeluar] = useState<boolean>(true);

  // Edit Pinjaman State
  const [pinjToEdit, setPinjToEdit] = useState<Pinjaman | null>(null);

  // Confirmation Modals State
  const [pinjToLunas, setPinjToLunas] = useState<Pinjaman | null>(null);
  const [pinjToDelete, setPinjToDelete] = useState<Pinjaman | null>(null);

  // Update selected nasabah if prop changes
  React.useEffect(() => {
    if (preselectedNasabahId) {
      setSelectedNasabahId(preselectedNasabahId);
    }
  }, [preselectedNasabahId]);

  // Live calculation of loan details with 20% interest
  const rincian = hitungRincianPinjaman(pokokPinjaman, tenorHari, persenBunga);
  const estimasiJatuhTempo = hitungJatuhTempo(tanggalMulai, tenorHari);

  const handleHariManualChange = (days: number) => {
    const valid = Math.max(0, Math.min(tenorHari, days));
    setHariTerbayarManual(valid);
    setTotalTerbayarManual(valid * rincian.angsuranPerHari);
  };

  const handleQuickPastDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    setTanggalMulai(d.toISOString().split('T')[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNasabahId || pokokPinjaman <= 0 || tenorHari <= 0) return;

    onCreatePinjaman({
      nasabahId: selectedNasabahId,
      pokokPinjaman,
      persenBunga,
      tenorHari,
      tanggalMulai,
      keterangan,
      isSudahBerjalan,
      hariTerbayar: isSudahBerjalan ? hariTerbayarManual : 0,
      totalTerbayarManual: isSudahBerjalan ? totalTerbayarManual : 0,
      catatKasKeluar: isSudahBerjalan ? catatKasKeluar : true,
    });

    onCloseCreateModal();
    // Reset form
    setKeterangan('');
    setIsSudahBerjalan(false);
    setHariTerbayarManual(0);
    setTotalTerbayarManual(0);
    setCatatKasKeluar(true);
  };

  const filteredPinjaman = pinjamanList.filter((pinj) => {
    const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
    if (!nas) return false;

    if (statusFilter !== 'semua' && pinj.status !== statusFilter) return false;

    const matchSearch =
      nas.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.usaha.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pinj.noPinjaman.toLowerCase().includes(searchQuery.toLowerCase());

    return matchSearch;
  });

  return (
    <div className="w-full flex flex-col gap-6">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <HandCoins className="w-5 h-5 text-emerald-500" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Daftar Pinjaman Bunga 20%
            </h1>
            <span className="text-xs text-slate-400 font-mono">({pinjamanList.length} Pinjaman)</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sistem pinjaman harian Koperasi PASARIBU: Pokok + 20% bunga, tenor 30, 36, 40 hari fleksibel
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95"
        >
          <PlusCircle className="w-4 h-4" />
          <span>+ Buat Pinjaman Baru</span>
        </button>
      </div>

      {/* 2. Filter & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('berjalan')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === 'berjalan'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sedang Berjalan ({pinjamanList.filter((p) => p.status === 'berjalan').length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('lunas')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === 'lunas'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sudah Lunas ({pinjamanList.filter((p) => p.status === 'lunas').length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('semua')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === 'semua'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Semua ({pinjamanList.length})
          </button>
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no pinjaman, nasabah..."
            className="w-full h-9 pl-9 pr-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* 3. Loan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPinjaman.map((pinj) => {
          const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
          const isLunas = pinj.status === 'lunas';
          const progressPercent = Math.min(100, Math.round((pinj.totalTerbayar / pinj.totalPinjaman) * 100));

          return (
            <div
              key={pinj.id}
              className={`p-5 rounded-2xl border bg-white dark:bg-slate-900 transition-all flex flex-col justify-between ${
                isLunas
                  ? 'border-emerald-200 dark:border-emerald-900/60 opacity-90'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs'
              }`}
            >
              <div>
                {/* Header card */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                        {pinj.noPinjaman}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLunas
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {isLunas ? 'LUNAS' : 'BERJALAN'}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                      {nas?.nama || 'Nasabah'}
                    </h2>
                    <span className="text-xs text-slate-500">
                      {nas?.usaha} · {nas?.alamat}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Kutipan Harian</span>
                    <span className="font-mono-numbers text-lg font-black text-amber-600 dark:text-amber-400">
                      {formatRupiah(pinj.angsuranPerHari)}
                    </span>
                  </div>
                </div>

                {/* Financial calculations */}
                <div className="py-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-400 block text-[10px]">Pinjaman Pokok</span>
                    <span className="font-mono-numbers font-bold text-slate-900 dark:text-white">
                      {formatRupiah(pinj.pokokPinjaman)}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-400 block text-[10px]">Bunga (20%)</span>
                    <span className="font-mono-numbers font-bold text-amber-600 dark:text-amber-400">
                      + {formatRupiah(pinj.nominalBunga)}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-500/10 dark:bg-amber-950/30 col-span-2 sm:col-span-1">
                    <span className="text-amber-800 dark:text-amber-300 block text-[10px] font-semibold">
                      Total Tagihan
                    </span>
                    <span className="font-mono-numbers font-extrabold text-slate-900 dark:text-white">
                      {formatRupiah(pinj.totalPinjaman)}
                    </span>
                  </div>
                </div>

                {/* Progress Bar & Tenor Status */}
                <div className="py-2">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-slate-500">
                      Tenor: <strong>{pinj.tenorHari} Hari</strong> (Terbayar {pinj.hariTerbayar} hari)
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {progressPercent}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isLunas ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1 font-mono-numbers">
                    <span>Terbayar: {formatRupiah(pinj.totalTerbayar)}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Sisa: {formatRupiah(pinj.sisaTagihan)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs flex-wrap">
                <div className="text-slate-500 dark:text-slate-400 text-[11px] flex items-center gap-1.5 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" />
                    <span>Cair: <strong className="text-slate-700 dark:text-slate-300">{pinj.tanggalMulai}</strong></span>
                  </span>
                  <span>·</span>
                  <span>Jatuh Tempo: <strong className="text-slate-700 dark:text-slate-300">{pinj.tanggalJatuhTempo}</strong></span>
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => setPinjToEdit(pinj)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer"
                    title="Sesuaikan tanggal pengambilan & riwayat angsuran manual"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Atur Pinjaman</span>
                  </button>

                  {!isLunas && (
                    <button
                      type="button"
                      onClick={() => setPinjToLunas(pinj)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 dark:text-emerald-300 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Pelunasan Penuh
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPinjToDelete(pinj)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title="Hapus pinjaman ini"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Modal Buat Pinjaman Baru (With 20% Interest & Flexible Tenor 30, 36, 40, Custom) */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Buat Pinjaman Baru
                </h2>
                <span className="text-xs text-slate-500">
                  Perhitungan otomatis bunga 20% & tenor fleksibel (30, 36, 40 hari)
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Mode Pinjaman: Baru vs Migrasi Data Manual */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Status / Jenis Input Pinjaman
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSudahBerjalan(false);
                      setCatatKasKeluar(true);
                      setTanggalMulai(new Date().toISOString().split('T')[0]);
                    }}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      !isSudahBerjalan
                        ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      🟢 Pinjaman Baru
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Dicairkan hari ini, memotong kas keluar resmi
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsSudahBerjalan(true);
                      setCatatKasKeluar(false);
                    }}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      isSudahBerjalan
                        ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      📋 Pinjaman Sudah Berjalan (Manual)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Migrasi buku lama, bisa atur hari yang sudah dicicil
                    </span>
                  </button>
                </div>
              </div>

              {/* Nasabah Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Pilih Anggota Nasabah *
                </label>
                <select
                  required
                  value={selectedNasabahId}
                  onChange={(e) => setSelectedNasabahId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                >
                  <option value="">-- Pilih Nasabah --</option>
                  {nasabahList.map((nas) => {
                    const hasActiveLoan = pinjamanList.some(
                      (p) => p.nasabahId === nas.id && p.status === 'berjalan'
                    );
                    return (
                      <option key={nas.id} value={nas.id}>
                        {nas.nama} ({nas.noAnggota}) - {nas.usaha} {hasActiveLoan ? '[Ada Pinjaman Berjalan]' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Pokok Pinjaman with Quick Presets */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Jumlah Pokok Pinjaman (Rp) *
                  </label>
                  <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                    {formatRupiah(pokokPinjaman)}
                  </span>
                </div>
                <input
                  type="number"
                  min="100000"
                  step="50000"
                  required
                  value={pokokPinjaman}
                  onChange={(e) => setPokokPinjaman(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-base font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  {[500000, 1000000, 1500000, 2000000, 3000000, 5000000].map((nominal) => (
                    <button
                      key={nominal}
                      type="button"
                      onClick={() => setPokokPinjaman(nominal)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all ${
                        pokokPinjaman === nominal
                          ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {formatRupiah(nominal)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tenor Controls: 30, 36, 40 & Flexible Options */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Pilihan Tenor Hari (Kutip Harian)
                </label>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {[30, 36, 40].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTenorHari(t)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        tenorHari === t
                          ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {t} Hari
                    </button>
                  ))}
                </div>

                {/* Flexible Tenor Stepper (+ / -) */}
                <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium pl-1">
                    Atau Atur Tenor Fleksibel:
                  </span>
                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      onClick={() => setTenorHari(Math.max(5, tenorHari - 1))}
                      className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                      title="Kurangi 1 Hari"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    <div className="w-16 text-center font-mono-numbers font-bold text-sm text-slate-900 dark:text-white">
                      {tenorHari} hr
                    </div>

                    <button
                      type="button"
                      onClick={() => setTenorHari(tenorHari + 1)}
                      className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                      title="Tambah 1 Hari"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Tanggal Mulai / Pengambilan Pinjaman */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Tanggal Pengambilan Pinjaman *
                    </label>
                  </div>
                  <input
                    type="date"
                    required
                    value={tanggalMulai}
                    onChange={(e) => setTanggalMulai(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                  />
                  {/* Quick Past Date Chips */}
                  <div className="flex items-center gap-1 flex-wrap mt-0.5">
                    <button
                      type="button"
                      onClick={() => setTanggalMulai(new Date().toISOString().split('T')[0])}
                      className="px-2 py-0.5 rounded text-[10px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-medium"
                    >
                      Hari Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPastDate(7)}
                      className="px-2 py-0.5 rounded text-[10px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-medium"
                    >
                      -7 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPastDate(14)}
                      className="px-2 py-0.5 rounded text-[10px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-medium"
                    >
                      -14 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPastDate(30)}
                      className="px-2 py-0.5 rounded text-[10px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-medium"
                    >
                      -30 Hari
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Suku Bunga (%)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="1"
                      value={persenBunga}
                      onChange={(e) => setPersenBunga(parseFloat(e.target.value) || 0)}
                      className="w-full h-10 px-3 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono-numbers font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3" />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Bunga standar koperasi PASARIBU 20%
                  </span>
                </div>
              </div>

              {/* Special Section: Jika Pinjaman Sudah Berjalan dari Buku Manual */}
              {isSudahBerjalan && (
                <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      Pengaturan Angsuran Buku Manual Terdahulu
                    </span>
                    <span className="text-[11px] text-amber-800 dark:text-amber-300 font-mono">
                      Wajib: {formatRupiah(rincian.angsuranPerHari)}/hari
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Berapa hari sudah dicicil nasabah? (0 - {tenorHari} hari)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={tenorHari}
                        value={hariTerbayarManual}
                        onChange={(e) => handleHariManualChange(parseInt(e.target.value) || 0)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Total yang sudah masuk di buku manual (Rp)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={totalTerbayarManual}
                        onChange={(e) => setTotalTerbayarManual(parseFloat(e.target.value) || 0)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers text-xs font-bold"
                      />
                    </div>
                  </div>

                  {/* Ringkasan status berjalan */}
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Sudah Tercicil:</span>
                      <span className="font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(totalTerbayarManual)} ({hariTerbayarManual} hari)
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Sisa Tagihan Berjalan:</span>
                      <span className="font-bold font-mono-numbers text-rose-600 dark:text-rose-400">
                        {formatRupiah(Math.max(0, rincian.totalPinjaman - totalTerbayarManual))}
                      </span>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={catatKasKeluar}
                      onChange={(e) => setCatatKasKeluar(e.target.checked)}
                      className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Catat pencairan uang pinjaman ini di buku kas sekarang</span>
                  </label>
                  {!catatKasKeluar && (
                    <span className="text-[10px] text-slate-500 italic">
                      * Uang keluar tidak akan memotong saldo kas hari ini karena dianggap sudah cair di pembukuan manual masa lalu.
                    </span>
                  )}
                </div>
              )}

              {/* LIVE SIMULATION BOX */}
              <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 flex flex-col gap-2.5">
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                  Rincian Resmi Pinjaman (Koperasi PASARIBU)
                </span>

                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Pinjaman Pokok:</span>
                  <span className="font-mono-numbers font-semibold">{formatRupiah(rincian.pokok)}</span>
                </div>

                <div className="flex justify-between items-center text-xs text-amber-700 dark:text-amber-400 font-semibold">
                  <span>Bunga Pinjaman ({rincian.persenBunga}%):</span>
                  <span className="font-mono-numbers">+ {formatRupiah(rincian.nominalBunga)}</span>
                </div>

                <div className="flex justify-between items-center text-xs border-t border-amber-200 dark:border-amber-800 pt-2 font-bold text-slate-900 dark:text-white">
                  <span>Total Yang Harus Dikembalikan:</span>
                  <span className="font-mono-numbers text-base text-slate-900 dark:text-white">
                    {formatRupiah(rincian.totalPinjaman)}
                  </span>
                </div>

                <div className="flex justify-between items-baseline border-t border-amber-200 dark:border-amber-800 pt-2">
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                    Kutipan Harian ({rincian.tenorHari} Hari):
                  </span>
                  <span className="font-mono-numbers text-xl font-black text-amber-600 dark:text-amber-400">
                    {formatRupiah(rincian.angsuranPerHari)} / hari
                  </span>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Estimasi Jatuh Tempo: <strong>{estimasiJatuhTempo}</strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan / Keperluan Usaha (Opsional)
                </label>
                <input
                  type="text"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Tambahan modal belanja barang dagangan"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={onCloseCreateModal}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm"
                >
                  Cairkan Pinjaman
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Pelunasan */}
      <ConfirmModal
        isOpen={!!pinjToLunas}
        title="Konfirmasi Pelunasan Penuh"
        message={
          pinjToLunas
            ? `Konfirmasi pelunasan sekaligus sisa tagihan ${formatRupiah(pinjToLunas.sisaTagihan)} untuk nasabah ${
                nasabahList.find((n) => n.id === pinjToLunas.nasabahId)?.nama || 'Nasabah'
              }? Status pinjaman akan berubah menjadi Lunas dan arus kas masuk dicatat.`
            : ''
        }
        confirmText="Ya, Lunaskan Sekarang"
        cancelText="Batal"
        isDanger={false}
        onConfirm={() => {
          if (pinjToLunas) {
            onPelunasanPinjaman(pinjToLunas.id);
            setPinjToLunas(null);
          }
        }}
        onCancel={() => setPinjToLunas(null)}
      />

      {/* Modal Konfirmasi Hapus Pinjaman */}
      <ConfirmModal
        isOpen={!!pinjToDelete}
        title="Hapus Catatan Pinjaman"
        message={
          pinjToDelete
            ? `Hapus catatan pinjaman ${pinjToDelete.noPinjaman} (${
                nasabahList.find((n) => n.id === pinjToDelete.nasabahId)?.nama || 'Nasabah'
              })? Catatan pencairan pinjaman pada arus kas dan seluruh riwayat kutipan terkait juga akan dihapus secara otomatis.`
            : ''
        }
        confirmText="Ya, Hapus Pinjaman"
        cancelText="Batal"
        isDanger={true}
        onConfirm={() => {
          if (pinjToDelete) {
            onDeletePinjaman(pinjToDelete.id);
            setPinjToDelete(null);
          }
        }}
        onCancel={() => setPinjToDelete(null)}
      />

      {/* Modal Edit / Penyesuaian Pinjaman Berjalan */}
      <EditPinjamanModal
        isOpen={!!pinjToEdit}
        onClose={() => setPinjToEdit(null)}
        pinjaman={pinjToEdit}
        nasabahName={nasabahList.find((n) => n.id === pinjToEdit?.nasabahId)?.nama || 'Nasabah'}
        onSave={onEditPinjaman}
      />
    </div>
  );
};
