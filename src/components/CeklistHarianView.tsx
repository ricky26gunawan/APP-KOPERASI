import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  MessageCircle,
  Filter,
  Printer,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { Nasabah, Pinjaman, KutipanHarian } from '../types/koperasi';
import { formatRupiah } from '../utils/koperasiStorage';
import { ModalTidakBayar } from './ModalTidakBayar';

interface CeklistHarianViewProps {
  nasabahList: Nasabah[];
  pinjamanList: Pinjaman[];
  kutipanList: KutipanHarian[];
  onBayarLunas: (pinjamanId: string, nominal: number) => void;
  onBayarSebagian: (pinjamanId: string, nominal: number, catatan: string) => void;
  onTidakBayar: (pinjamanId: string, alasan: string, catatan: string) => void;
  onResetKutipan: (kutipanId: string) => void;
  todayDate: string;
}

export const CeklistHarianView: React.FC<CeklistHarianViewProps> = ({
  nasabahList,
  pinjamanList,
  kutipanList,
  onBayarLunas,
  onBayarSebagian,
  onTidakBayar,
  onResetKutipan,
  todayDate,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(todayDate);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'belum' | 'lunas' | 'tidak_bayar'>('semua');
  const [wilayahFilter, setWilayahFilter] = useState<string>('semua');

  // Modal Alasan Tidak Bayar
  const [isModalAlasanOpen, setIsModalAlasanOpen] = useState(false);
  const [selectedPinjamanForAlasan, setSelectedPinjamanForAlasan] = useState<Pinjaman | null>(null);
  const [selectedNasabahForAlasan, setSelectedNasabahForAlasan] = useState<Nasabah | null>(null);

  // Modal Bayar Sebagian
  const [isModalSebagianOpen, setIsModalSebagianOpen] = useState(false);
  const [sebagianPinjaman, setSebagianPinjaman] = useState<Pinjaman | null>(null);
  const [sebagianNominal, setSebagianNominal] = useState<string>('');
  const [sebagianCatatan, setSebagianCatatan] = useState<string>('');

  // Date Navigation
  const changeDateByDays = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  // Only active loans require daily collection
  const pinjamanAktif = pinjamanList.filter((p) => p.status === 'berjalan');

  // Unique list of Wilayah / Pasar for filter
  const allWilayah = Array.from(new Set(nasabahList.map((n) => n.wilayah).filter(Boolean)));

  // Current kutipan for the selected date
  const kutipanOnDate = kutipanList.filter((k) => k.tanggal === selectedDate);

  // Filtered loans list based on user inputs
  const filteredList = pinjamanAktif.filter((pinj) => {
    const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
    if (!nas) return false;

    // Search query
    const matchSearch =
      nas.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.usaha.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.alamat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.noAnggota.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchSearch) return false;

    // Wilayah filter
    if (wilayahFilter !== 'semua' && nas.wilayah !== wilayahFilter) {
      return false;
    }

    // Status filter
    const kutipan = kutipanOnDate.find((k) => k.pinjamanId === pinj.id);
    if (statusFilter === 'belum') {
      return !kutipan;
    }
    if (statusFilter === 'lunas') {
      return kutipan?.status === 'lunas' || kutipan?.status === 'sebagian';
    }
    if (statusFilter === 'tidak_bayar') {
      return kutipan?.status === 'tidak_bayar';
    }

    return true;
  });

  // Daily statistics
  const targetTotal = pinjamanAktif.reduce((acc, p) => acc + p.angsuranPerHari, 0);
  const terkumpulTotal = kutipanOnDate.reduce((acc, k) => acc + k.nominalBayar, 0);
  const belumTertagih = Math.max(0, targetTotal - terkumpulTotal);
  const jumlahLunas = kutipanOnDate.filter((k) => k.status === 'lunas' || k.status === 'sebagian').length;
  const jumlahTidakBayar = kutipanOnDate.filter((k) => k.status === 'tidak_bayar').length;
  const jumlahBelum = pinjamanAktif.length - (jumlahLunas + jumlahTidakBayar);

  // Trigger Modal Tidak Bayar
  const handleOpenTidakBayar = (pinj: Pinjaman, nas: Nasabah) => {
    setSelectedPinjamanForAlasan(pinj);
    setSelectedNasabahForAlasan(nas);
    setIsModalAlasanOpen(true);
  };

  const handleSaveTidakBayar = (alasan: string, catatan: string) => {
    if (selectedPinjamanForAlasan) {
      onTidakBayar(selectedPinjamanForAlasan.id, alasan, catatan);
    }
  };

  // Trigger Modal Bayar Sebagian
  const handleOpenBayarSebagian = (pinj: Pinjaman) => {
    setSebagianPinjaman(pinj);
    setSebagianNominal(Math.round(pinj.angsuranPerHari / 2).toString());
    setSebagianCatatan('');
    setIsModalSebagianOpen(true);
  };

  const handleSaveBayarSebagian = (e: React.FormEvent) => {
    e.preventDefault();
    if (sebagianPinjaman) {
      const nom = parseFloat(sebagianNominal) || 0;
      onBayarSebagian(sebagianPinjaman.id, nom, sebagianCatatan);
      setIsModalSebagianOpen(false);
    }
  };

  // WhatsApp generator
  const handleSendWhatsApp = (nas: Nasabah, pinj: Pinjaman, kutipan?: KutipanHarian) => {
    let cleanPhone = nas.telepon.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }

    const tgl = new Date(selectedDate).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    let message = '';
    if (kutipan && (kutipan.status === 'lunas' || kutipan.status === 'sebagian')) {
      message = `*KOPERASI PASARIBU*\n_Bukti Pembayaran Kutipan Harian_\n\n` +
        `Yth. Bpk/Ibu *${nas.nama}* (${nas.usaha})\n` +
        `Tanggal: ${tgl}\n` +
        `Setoran Diterima: *${formatRupiah(kutipan.nominalBayar)}*\n` +
        `Sisa Tagihan: *${formatRupiah(pinj.sisaTagihan)}*\n` +
        `Tenor: Hari ke-${pinj.hariTerbayar} dari ${pinj.tenorHari} hari\n\n` +
        `Terima kasih atas kerjasamanya yang baik. Semoga usaha Anda semakin lancar & berkah.`;
    } else {
      message = `*KOPERASI PASARIBU*\n_Pengingat Kutipan Harian_\n\n` +
        `Yth. Bpk/Ibu *${nas.nama}* (${nas.usaha})\n` +
        `Tanggal: ${tgl}\n` +
        `Target Setoran Hari Ini: *${formatRupiah(pinj.angsuranPerHari)}*\n` +
        `Sisa Pinjaman: *${formatRupiah(pinj.sisaTagihan)}*\n\n` +
        `Petugas kami akan segera berkunjung ke lokasi/kios Anda. Terima kasih.`;
    }

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* 1. Header Toolbar & Date Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Lembar Ceklist Kutipan Harian
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kutip harian nasabah Koperasi PASARIBU (Bunga 20%, Tenor 30, 36, 40 & Kustom)
          </p>
        </div>

        {/* Date Selector with Next / Prev */}
        <div className="flex items-center gap-1.5 self-start lg:self-auto bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => changeDateByDays(-1)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            title="Hari Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1 font-semibold text-xs text-slate-800 dark:text-slate-200">
            <Calendar className="w-4 h-4 text-amber-500" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-mono text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => changeDateByDays(1)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            title="Hari Berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSelectedDate(todayDate)}
            className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors ml-1"
          >
            Hari Ini
          </button>
        </div>
      </div>

      {/* 2. Collection Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Target Tagihan Hari Ini
          </span>
          <div className="text-xl font-bold font-mono-numbers text-slate-900 dark:text-white mt-1">
            {formatRupiah(targetTotal)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            Dari {pinjamanAktif.length} pinjaman aktif
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            Uang Terkumpul
          </span>
          <div className="text-xl font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 mt-1">
            {formatRupiah(terkumpulTotal)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            {jumlahLunas} nasabah sudah setor
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
            Tidak Bayar / Tertunda
          </span>
          <div className="text-xl font-bold font-mono-numbers text-rose-600 dark:text-rose-400 mt-1">
            {jumlahTidakBayar} Orang
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            Ada alasan tercatat
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            Belum Dikunjungi
          </span>
          <div className="text-xl font-bold font-mono-numbers text-amber-600 dark:text-amber-400 mt-1">
            {jumlahBelum} Orang
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            Sisa target: {formatRupiah(belumTertagih)}
          </span>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Filters */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setStatusFilter('semua')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === 'semua'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Semua ({pinjamanAktif.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('belum')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === 'belum'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Belum Dikunjungi ({jumlahBelum})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('lunas')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === 'lunas'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Sudah Bayar ({jumlahLunas})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('tidak_bayar')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === 'tidak_bayar'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tidak Bayar ({jumlahTidakBayar})
          </button>
        </div>

        {/* Search & Wilayah dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, kios, pasar..."
              className="w-full h-9 pl-9 pr-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {allWilayah.length > 0 && (
            <select
              value={wilayahFilter}
              onChange={(e) => setWilayahFilter(e.target.value)}
              className="h-9 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
            >
              <option value="semua">Semua Wilayah</option>
              {allWilayah.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="p-2 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 text-xs font-semibold"
            title="Cetak Lembar Kutip Harian"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden md:inline">Cetak</span>
          </button>
        </div>
      </div>

      {/* 4. Daily Collection Cards / List */}
      <div className="flex flex-col gap-3">
        {filteredList.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400 dark:text-slate-500">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-2 opacity-50 stroke-[1.5]" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Tidak ada data penagihan sesuai filter
            </p>
            <p className="text-xs mt-1">
              Coba sesuaikan kata kunci pencarian atau status filter di atas.
            </p>
          </div>
        ) : (
          filteredList.map((pinj) => {
            const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
            if (!nas) return null;

            const kutipan = kutipanOnDate.find((k) => k.pinjamanId === pinj.id);
            const isLunas = kutipan?.status === 'lunas';
            const isSebagian = kutipan?.status === 'sebagian';
            const isTidakBayar = kutipan?.status === 'tidak_bayar';

            return (
              <div
                key={pinj.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  isLunas
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                    : isTidakBayar
                    ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                    : isSebagian
                    ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Info Nasabah & Pinjaman */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        isLunas
                          ? 'bg-emerald-500 text-white'
                          : isTidakBayar
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400'
                      }`}
                    >
                      {nas.nama.charAt(0)}
                    </div>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          {nas.nama}
                        </h2>
                        <span className="text-xs text-slate-400 font-mono">
                          {nas.noAnggota}
                        </span>
                        <span className="text-xs text-slate-500">·</span>
                        <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                          {nas.usaha}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
                        <span>{nas.alamat}</span>
                        {nas.wilayah && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {nas.wilayah}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{nas.telepon}</span>
                      </div>

                      {/* Detail Pinjaman: Pokok + 20% Bunga, Tenor */}
                      <div className="flex items-center gap-2 text-xs mt-2 text-slate-600 dark:text-slate-400 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono-numbers">
                          Pokok: {formatRupiah(pinj.pokokPinjaman)} (+20% Bunga)
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono-numbers">
                          Total: {formatRupiah(pinj.totalPinjaman)}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-semibold">
                          Tenor: {pinj.tenorHari} Hari (Ke-{pinj.hariTerbayar})
                        </span>
                        <span className="font-mono-numbers font-medium text-slate-700 dark:text-slate-300">
                          Sisa: {formatRupiah(pinj.sisaTagihan)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Nominal Harian & Tombol Aksi */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between lg:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                    <div className="text-left sm:text-right pr-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        Wajib Kutip Harian:
                      </span>
                      <div className="font-mono-numbers text-xl font-black text-slate-900 dark:text-white">
                        {formatRupiah(pinj.angsuranPerHari)}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {!kutipan ? (
                        <>
                          {/* 1-Click Lunas */}
                          <button
                            type="button"
                            onClick={() => onBayarLunas(pinj.id, pinj.angsuranPerHari)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 active:scale-95"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Lunas</span>
                          </button>

                          {/* Sebagian */}
                          <button
                            type="button"
                            onClick={() => handleOpenBayarSebagian(pinj)}
                            className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-semibold border border-amber-300 dark:border-amber-700/60 transition-colors"
                          >
                            Sebagian
                          </button>

                          {/* Tidak Bayar */}
                          <button
                            type="button"
                            onClick={() => handleOpenTidakBayar(pinj, nas)}
                            className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-400 text-xs font-semibold border border-rose-200 dark:border-rose-800 transition-colors"
                          >
                            ✕ Tidak Bayar
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          {isLunas && (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>Lunas ({formatRupiah(kutipan.nominalBayar)})</span>
                            </span>
                          )}

                          {isSebagian && (
                            <span className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5">
                              <Clock className="w-4 h-4 text-amber-600" />
                              <span>Sebagian ({formatRupiah(kutipan.nominalBayar)})</span>
                            </span>
                          )}

                          {isTidakBayar && (
                            <div className="flex flex-col text-right">
                              <span className="px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5">
                                <XCircle className="w-4 h-4 text-rose-600" />
                                <span>Tidak Bayar</span>
                              </span>
                              <span className="text-[10px] text-rose-600 dark:text-rose-400 mt-0.5 italic">
                                {kutipan.alasanTidakBayar}
                              </span>
                            </div>
                          )}

                          {/* Reset / Batal Status */}
                          <button
                            type="button"
                            onClick={() => onResetKutipan(kutipan.id)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                            title="Batalkan / Koreksi Status Hari Ini"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Send WhatsApp Confirmation */}
                      <button
                        type="button"
                        onClick={() => handleSendWhatsApp(nas, pinj, kutipan)}
                        className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors border border-emerald-200 dark:border-emerald-800/60"
                        title="Kirim Struk/Pengingat via WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Alasan Tidak Bayar */}
      <ModalTidakBayar
        isOpen={isModalAlasanOpen}
        onClose={() => setIsModalAlasanOpen(false)}
        nasabah={selectedNasabahForAlasan}
        pinjaman={selectedPinjamanForAlasan}
        onSubmit={handleSaveTidakBayar}
      />

      {/* Modal Bayar Sebagian */}
      {isModalSebagianOpen && sebagianPinjaman && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Catat Pembayaran Sebagian
            </h2>
            <form onSubmit={handleSaveBayarSebagian} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nominal Yang Disetor (Rp)
                </label>
                <input
                  type="number"
                  value={sebagianNominal}
                  onChange={(e) => setSebagianNominal(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono-numbers font-bold text-base focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="Contoh: 20000"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={sebagianCatatan}
                  onChange={(e) => setSebagianCatatan(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="Contoh: Sisanya dititip besok sore"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalSebagianOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
