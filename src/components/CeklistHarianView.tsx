import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  MessageCircle,
  Printer,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  LayoutList,
  AlertTriangle,
  Eye,
  X,
  Sparkles,
  Users,
  Layers,
} from 'lucide-react';
import { Nasabah, Pinjaman, KutipanHarian } from '../types/koperasi';
import { formatRupiah, formatTanggalDDMMYYYY } from '../utils/koperasiStorage';
import { ModalTidakBayar } from './ModalTidakBayar';
import { ModalRiwayatTidakBayar } from './ModalRiwayatTidakBayar';
import { ModalLunasMaju } from './ModalLunasMaju';

interface CeklistHarianViewProps {
  nasabahList: Nasabah[];
  pinjamanList: Pinjaman[];
  kutipanList: KutipanHarian[];
  onBayarLunas: (pinjamanId: string, nominal: number, targetDate?: string) => void;
  onBayarLunasGroup?: (pinjamanIds: string[], targetDate?: string) => void;
  onBayarSebagian: (pinjamanId: string, nominal: number, catatan: string, targetDate?: string) => void;
  onTidakBayar: (pinjamanId: string, alasan: string, catatan: string, targetDate?: string) => void;
  onTidakBayarGroup?: (pinjamanIds: string[], alasan: string, catatan: string, targetDate?: string) => void;
  onResetKutipan: (kutipanId: string) => void;
  onLunasMaju?: (params: {
    pinjamanId: string;
    nominalBayar: number;
    potongan: number;
    tanggalLunas: string;
    catatan: string;
    lanjutPinjamanBaru: boolean;
  }) => void;
  todayDate: string;
}

function parseYMD(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatYMD(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function diffDays(startStr: string, endStr: string): number {
  const s = parseYMD(startStr);
  const e = parseYMD(endStr);
  return Math.max(0, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
}

export const CeklistHarianView: React.FC<CeklistHarianViewProps> = ({
  nasabahList,
  pinjamanList,
  kutipanList,
  onBayarLunas,
  onBayarLunasGroup,
  onBayarSebagian,
  onTidakBayar,
  onTidakBayarGroup,
  onResetKutipan,
  onLunasMaju,
  todayDate,
}) => {
  // Default ke Tampilan Bulanan sesuai kebutuhan agar terlihat penuh 1 bulan & lintas bulan
  const [viewMode, setViewMode] = useState<'bulanan' | 'harian'>('bulanan');
  const [selectedMonth, setSelectedMonth] = useState<string>(todayDate.slice(0, 7)); // YYYY-MM
  const [selectedDate, setSelectedDate] = useState<string>(todayDate);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<
    'semua' | 'belum' | 'lunas' | 'tidak_bayar' | 'molor' | 'multi'
  >('semua');
  const [wilayahFilter, setWilayahFilter] = useState<string>('semua');
  const [tanggalPengambilanFilter, setTanggalPengambilanFilter] = useState<string>('semua');
  const [groupByNasabah, setGroupByNasabah] = useState<boolean>(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Target date used when recording from either Monthly Matrix or Daily View
  const [actionTargetDate, setActionTargetDate] = useState<string>(todayDate);

  // Modal Quick Cell Action (in Monthly Matrix)
  const [quickCell, setQuickCell] = useState<{
    pinjaman: Pinjaman;
    nasabah: Nasabah;
    dateStr: string;
  } | null>(null);

  // Modal Quick Group Cell Action (when clicking group summary row cell in Monthly Matrix)
  const [quickGroupCell, setQuickGroupCell] = useState<{
    nasabah: Nasabah;
    loans: Pinjaman[];
    dateStr: string;
  } | null>(null);

  // Modal Alasan Tidak Bayar
  const [isModalAlasanOpen, setIsModalAlasanOpen] = useState(false);
  const [selectedPinjamanForAlasan, setSelectedPinjamanForAlasan] = useState<Pinjaman | null>(null);
  const [selectedNasabahForAlasan, setSelectedNasabahForAlasan] = useState<Nasabah | null>(null);
  const [selectedGroupForAlasan, setSelectedGroupForAlasan] = useState<{
    nasabah: Nasabah;
    loans: Pinjaman[];
  } | null>(null);

  // Modal Bayar Sebagian
  const [isModalSebagianOpen, setIsModalSebagianOpen] = useState(false);
  const [sebagianPinjaman, setSebagianPinjaman] = useState<Pinjaman | null>(null);
  const [sebagianNominal, setSebagianNominal] = useState<string>('');
  const [sebagianCatatan, setSebagianCatatan] = useState<string>('');

  // Modal Riwayat & Daftar Tanggal Tidak Bayar Nasabah
  const [riwayatModalTarget, setRiwayatModalTarget] = useState<{
    pinjaman: Pinjaman;
    nasabah: Nasabah;
  } | null>(null);

  // Modal Lunas Maju Per Nasabah
  const [lunasMajuTarget, setLunasMajuTarget] = useState<{
    pinjaman: Pinjaman;
    nasabah: Nasabah;
  } | null>(null);

  // Date & Month Navigation Helpers
  const changeDateByDays = (days: number) => {
    const d = parseYMD(selectedDate);
    d.setDate(d.getDate() + days);
    const nextStr = formatYMD(d);
    setSelectedDate(nextStr);
    setSelectedMonth(nextStr.slice(0, 7));
  };

  const changeMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setSelectedMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  // All unpaid loans (baik status 'berjalan' maupun 'macet', TIDAK PERNAH FAKUM 30/40 hari, tetap aktif sampai lunas!)
  const pinjamanAktif = pinjamanList.filter((p) => p.status !== 'lunas' && p.sisaTagihan > 0);

  // Hitung jumlah pinjaman aktif per nasabah untuk pengelompokan & filter multi-pinjaman
  const activeLoanCountByNasabah = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pinjamanAktif) {
      counts.set(p.nasabahId, (counts.get(p.nasabahId) || 0) + 1);
    }
    return counts;
  }, [pinjamanAktif]);

  const jumlahNasabahAktif = activeLoanCountByNasabah.size;
  const jumlahNasabahMulti = useMemo(
    () => Array.from(activeLoanCountByNasabah.values()).filter((c) => c >= 2).length,
    [activeLoanCountByNasabah]
  );

  // Unique list of Wilayah / Pasar for filter
  const allWilayah = Array.from(new Set(nasabahList.map((n) => n.wilayah).filter(Boolean)));

  // Unique list of Tanggal Pengambilan (tanggalMulai) among active loans, sorted newest first
  const allTanggalPengambilan = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pinjamanAktif) {
      if (p.tanggalMulai) {
        counts.set(p.tanggalMulai, (counts.get(p.tanggalMulai) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([tanggal, count]) => ({
        tanggal,
        count,
        label: formatTanggalDDMMYYYY(tanggal),
      }));
  }, [pinjamanAktif]);

  // Monthly calendar metrics for selectedMonth
  const [monthYear, monthNum] = selectedMonth.split('-').map(Number);
  const daysInMonth = new Date(monthYear, monthNum, 0).getDate();
  const monthLabel = new Date(monthYear, monthNum - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
  const monthDays = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    return {
      day,
      dateStr: `${selectedMonth}-${String(day).padStart(2, '0')}`,
    };
  });

  // Kutipan filters
  const kutipanOnDate = kutipanList.filter((k) => k.tanggal === selectedDate);
  const kutipanInMonth = kutipanList.filter((k) => k.tanggal.startsWith(selectedMonth));
  const kutipanToday = kutipanList.filter((k) => k.tanggal === todayDate);

  // Filtered loans list based on user inputs
  const filteredList = pinjamanAktif.filter((pinj) => {
    const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
    if (!nas) return false;

    // Search query
    const matchSearch =
      nas.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.usaha.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.alamat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.noAnggota.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pinj.noPinjaman.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchSearch) return false;

    // Wilayah filter
    if (wilayahFilter !== 'semua' && nas.wilayah !== wilayahFilter) {
      return false;
    }

    // Tanggal Pengambilan filter
    if (tanggalPengambilanFilter !== 'semua' && pinj.tanggalMulai !== tanggalPengambilanFilter) {
      return false;
    }

    // Multi-pinjaman filter
    if (statusFilter === 'multi') {
      return (activeLoanCountByNasabah.get(pinj.nasabahId) || 0) >= 2;
    }

    // Status filter depends on view mode
    if (viewMode === 'bulanan') {
      if (statusFilter === 'tidak_bayar') {
        return kutipanInMonth.some(
          (k) => k.pinjamanId === pinj.id && k.status === 'tidak_bayar'
        );
      }
      if (statusFilter === 'molor') {
        const elapsed = diffDays(pinj.tanggalMulai, todayDate) + 1;
        return elapsed > pinj.tenorHari || pinj.status === 'macet';
      }
      return true;
    } else {
      const kutipan = kutipanOnDate.find((k) => k.pinjamanId === pinj.id);
      if (statusFilter === 'belum') return !kutipan;
      if (statusFilter === 'lunas') {
        return kutipan?.status === 'lunas' || kutipan?.status === 'sebagian';
      }
      if (statusFilter === 'tidak_bayar') {
        return kutipan?.status === 'tidak_bayar';
      }
      if (statusFilter === 'molor') {
        const elapsed = diffDays(pinj.tanggalMulai, todayDate) + 1;
        return elapsed > pinj.tenorHari || pinj.status === 'macet';
      }
      return true;
    }
  });

  // Kelompokkan pinjaman yang sedang tampil berdasarkan nasabahId
  const nasabahGroups = useMemo(() => {
    const groupMap = new Map<
      string,
      {
        nasabah: Nasabah;
        loans: Pinjaman[];
        totalAngsuranHarian: number;
        totalSisaTagihan: number;
        totalPokok: number;
      }
    >();

    for (const pinj of filteredList) {
      const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
      if (!nas) continue;

      const existing = groupMap.get(nas.id);
      if (existing) {
        existing.loans.push(pinj);
        existing.totalAngsuranHarian += pinj.angsuranPerHari;
        existing.totalSisaTagihan += pinj.sisaTagihan;
        existing.totalPokok += pinj.pokokPinjaman;
      } else {
        groupMap.set(nas.id, {
          nasabah: nas,
          loans: [pinj],
          totalAngsuranHarian: pinj.angsuranPerHari,
          totalSisaTagihan: pinj.sisaTagihan,
          totalPokok: pinj.pokokPinjaman,
        });
      }
    }

    return Array.from(groupMap.values()).map((grp) => ({
      ...grp,
      loans: [...grp.loans].sort((a, b) => a.tanggalMulai.localeCompare(b.tanggalMulai)),
    }));
  }, [filteredList, nasabahList]);

  const toggleGroupCollapse = (nasabahId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [nasabahId]: !prev[nasabahId] }));
  };

  // Daily & Monthly statistics
  const targetTotalHariIni = pinjamanAktif.reduce((acc, p) => acc + p.angsuranPerHari, 0);
  const terkumpulOnSelectedDate = kutipanOnDate.reduce((acc, k) => acc + k.nominalBayar, 0);
  const belumTertagih = Math.max(0, targetTotalHariIni - terkumpulOnSelectedDate);
  const jumlahLunasDate = kutipanOnDate.filter(
    (k) => k.status === 'lunas' || k.status === 'sebagian'
  ).length;
  const jumlahTidakBayarDate = kutipanOnDate.filter((k) => k.status === 'tidak_bayar').length;
  const jumlahBelumDate = Math.max(
    0,
    pinjamanAktif.length - (jumlahLunasDate + jumlahTidakBayarDate)
  );

  // Month stats
  const terkumpulBulanIni = kutipanInMonth.reduce((acc, k) => acc + k.nominalBayar, 0);
  const setoranBulanIniCount = kutipanInMonth.filter(
    (k) => k.status === 'lunas' || k.status === 'sebagian'
  ).length;
  const tidakBayarBulanIniList = kutipanInMonth.filter((k) => k.status === 'tidak_bayar');
  const nasabahTidakBayarBulanIniCount = new Set(
    tidakBayarBulanIniList.map((k) => k.pinjamanId)
  ).size;
  const jumlahPinjamanMolor = pinjamanAktif.filter((p) => {
    const elapsed = diffDays(p.tanggalMulai, todayDate) + 1;
    return elapsed > p.tenorHari || p.status === 'macet';
  }).length;
  const terkumpulToday = kutipanToday.reduce((acc, k) => acc + k.nominalBayar, 0);

  // Helper batch lunas
  const triggerBayarLunasGroup = (pinjamanIds: string[], dateStr: string) => {
    if (pinjamanIds.length === 0) return;
    if (onBayarLunasGroup) {
      onBayarLunasGroup(pinjamanIds, dateStr);
    } else {
      pinjamanIds.forEach((id) => {
        const p = pinjamanAktif.find((x) => x.id === id);
        if (p) onBayarLunas(p.id, Math.min(p.angsuranPerHari, p.sisaTagihan), dateStr);
      });
    }
  };

  // Trigger Modal Tidak Bayar (single)
  const handleOpenTidakBayar = (pinj: Pinjaman, nas: Nasabah, dateStr: string) => {
    setActionTargetDate(dateStr);
    setSelectedGroupForAlasan(null);
    setSelectedPinjamanForAlasan(pinj);
    setSelectedNasabahForAlasan(nas);
    setIsModalAlasanOpen(true);
  };

  // Trigger Modal Tidak Bayar (group)
  const handleOpenTidakBayarGroup = (nas: Nasabah, loans: Pinjaman[], dateStr: string) => {
    setActionTargetDate(dateStr);
    setSelectedGroupForAlasan({ nasabah: nas, loans });
    setSelectedPinjamanForAlasan(loans[0] || null);
    setSelectedNasabahForAlasan(nas);
    setIsModalAlasanOpen(true);
  };

  const handleSaveTidakBayar = (alasan: string, catatan: string) => {
    if (selectedGroupForAlasan && selectedGroupForAlasan.loans.length > 0) {
      const ids = selectedGroupForAlasan.loans.map((l) => l.id);
      if (onTidakBayarGroup) {
        onTidakBayarGroup(ids, alasan, catatan, actionTargetDate);
      } else {
        ids.forEach((id) => onTidakBayar(id, alasan, catatan, actionTargetDate));
      }
      setSelectedGroupForAlasan(null);
    } else if (selectedPinjamanForAlasan) {
      onTidakBayar(selectedPinjamanForAlasan.id, alasan, catatan, actionTargetDate);
    }
  };

  // Trigger Modal Bayar Sebagian
  const handleOpenBayarSebagian = (pinj: Pinjaman, dateStr: string) => {
    setActionTargetDate(dateStr);
    setSebagianPinjaman(pinj);
    setSebagianNominal(
      Math.min(pinj.sisaTagihan, Math.round(pinj.angsuranPerHari / 2)).toString()
    );
    setSebagianCatatan('');
    setIsModalSebagianOpen(true);
  };

  const handleSaveBayarSebagian = (e: React.FormEvent) => {
    e.preventDefault();
    if (sebagianPinjaman) {
      const nom = parseFloat(sebagianNominal) || 0;
      if (nom <= 0) return;
      onBayarSebagian(sebagianPinjaman.id, nom, sebagianCatatan, actionTargetDate);
      setIsModalSebagianOpen(false);
    }
  };

  // WhatsApp generator
  const handleSendWhatsApp = (nas: Nasabah, pinj: Pinjaman, kutipan?: KutipanHarian) => {
    let cleanPhone = nas.telepon.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }

    const tgl = formatTanggalDDMMYYYY(selectedDate);

    let message = '';
    if (kutipan && (kutipan.status === 'lunas' || kutipan.status === 'sebagian')) {
      message =
        `*KOPERASI PASARIBU*\n_Bukti Pembayaran Kutipan Harian_\n\n` +
        `Yth. Bpk/Ibu *${nas.nama}* (${nas.usaha})\n` +
        `Tanggal: ${tgl}\n` +
        `Setoran Diterima: *${formatRupiah(kutipan.nominalBayar)}*\n` +
        `Sisa Tagihan: *${formatRupiah(pinj.sisaTagihan)}*\n` +
        `Terbayar: ${pinj.hariTerbayar} dari ${pinj.tenorHari} hari\n\n` +
        `Terima kasih atas kerjasamanya yang baik. Semoga usaha Anda semakin lancar & berkah.`;
    } else {
      message =
        `*KOPERASI PASARIBU*\n_Pengingat Kutipan Harian_\n\n` +
        `Yth. Bpk/Ibu *${nas.nama}* (${nas.usaha})\n` +
        `Tanggal: ${tgl}\n` +
        `Target Setoran Hari Ini: *${formatRupiah(pinj.angsuranPerHari)}*\n` +
        `Sisa Pinjaman: *${formatRupiah(pinj.sisaTagihan)}*\n\n` +
        `Petugas kami akan segera berkunjung ke lokasi/kios Anda. Terima kasih.`;
    }

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  // Quick cell lookup for modal
  const quickCellKutipan = quickCell
    ? kutipanList.find(
        (k) => k.pinjamanId === quickCell.pinjaman.id && k.tanggal === quickCell.dateStr
      )
    : undefined;

  return (
    <div className="w-full flex flex-col gap-5">
      {/* 1. Header Toolbar, View Switcher & Month/Date Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Ceklist Kutipan Bulanan & Harian
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tetap aktif lintas bulan sampai lunas (tidak fakum 30/40 hari). Klik sel tanggal atau nama nasabah untuk melihat tanggal tidak bayar & alasannya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('bulanan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'bulanan'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Tampilan Per Bulan</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('harian')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'harian'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Input Per Hari</span>
            </button>
          </div>

          {/* Month or Day Navigator */}
          {viewMode === 'bulanan' ? (
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 px-3 py-1 font-bold text-xs text-slate-900 dark:text-white min-w-[135px] justify-center">
                <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{monthLabel}</span>
              </div>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Bulan Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setSelectedMonth(todayDate.slice(0, 7))}
                className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 transition-colors ml-1 cursor-pointer"
              >
                Bulan Ini
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => changeDateByDays(-1)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Hari Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <label
                className="relative flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold text-slate-900 dark:text-white cursor-pointer select-none"
                title="Klik untuk memilih tanggal"
              >
                <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{formatTanggalDDMMYYYY(selectedDate)}</span>
                <input
                  type="date"
                  value={selectedDate}
                  onClick={(e) => {
                    try {
                      (e.currentTarget as HTMLInputElement).showPicker?.();
                    } catch {
                      // ignore if browser disallows programmatic showPicker
                    }
                  }}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDate(e.target.value);
                      setSelectedMonth(e.target.value.slice(0, 7));
                    }
                  }}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                />
              </label>

              <button
                type="button"
                onClick={() => changeDateByDays(1)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Hari Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayDate);
                  setSelectedMonth(todayDate.slice(0, 7));
                }}
                className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 transition-colors ml-1 cursor-pointer"
              >
                Hari Ini
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. KPI Strip (Adaptive for Monthly vs Daily) */}
      {viewMode === 'bulanan' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              Terkumpul ({monthLabel})
            </span>
            <div className="text-xl font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 mt-1">
              {formatRupiah(terkumpulBulanIni)}
            </div>
            <span className="text-[10px] text-slate-400 mt-1">
              {setoranBulanIniCount} setoran tercatat bulan ini
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              Tidak Bayar ({monthLabel})
            </span>
            <div className="text-xl font-bold font-mono-numbers text-rose-600 dark:text-rose-400 mt-1">
              {tidakBayarBulanIniList.length} Hari Macet
            </div>
            <span className="text-[10px] text-slate-400 mt-1">
              Dari {nasabahTidakBayarBulanIniCount} nasabah bulan ini
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Masih Aktif / Belum Lunas
            </span>
            <div className="text-xl font-bold font-mono-numbers text-slate-900 dark:text-white mt-1">
              {pinjamanAktif.length} Pinjaman
            </div>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium mt-1">
              {jumlahNasabahAktif} nasabah ({jumlahNasabahMulti} ganda) · {jumlahPinjamanMolor} molor
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              Setoran Masuk Hari Ini
            </span>
            <div className="text-xl font-bold font-mono-numbers text-slate-900 dark:text-white mt-1">
              {formatRupiah(terkumpulToday)}
            </div>
            <span className="text-[10px] text-slate-400 mt-1">
              Target harian: {formatRupiah(targetTotalHariIni)}
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Target Tagihan Hari Ini
            </span>
            <div className="text-xl font-bold font-mono-numbers text-slate-900 dark:text-white mt-1">
              {formatRupiah(targetTotalHariIni)}
            </div>
            <span className="text-[10px] text-slate-400 mt-1">
              Dari {pinjamanAktif.length} pinjaman belum lunas
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              Uang Terkumpul ({formatTanggalDDMMYYYY(selectedDate)})
            </span>
            <div className="text-xl font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 mt-1">
              {formatRupiah(terkumpulOnSelectedDate)}
            </div>
            <span className="text-[10px] text-slate-400 mt-1">
              {jumlahLunasDate} nasabah sudah setor
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              Tidak Bayar / Tertunda
            </span>
            <div className="text-xl font-bold font-mono-numbers text-rose-600 dark:text-rose-400 mt-1">
              {jumlahTidakBayarDate} Orang
            </div>
            <span className="text-[10px] text-slate-400 mt-1">Ada alasan tercatat</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              Belum Dikunjungi
            </span>
            <div className="text-xl font-bold font-mono-numbers text-amber-600 dark:text-amber-400 mt-1">
              {jumlahBelumDate} Orang
            </div>
            <span className="text-[10px] text-slate-400 mt-1">
              Sisa target: {formatRupiah(belumTertagih)}
            </span>
          </div>
        </div>
      )}

      {/* 3. Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Filters */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setStatusFilter('semua')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'semua'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Semua ({pinjamanAktif.length})
          </button>

          {viewMode === 'harian' && (
            <>
              <button
                type="button"
                onClick={() => setStatusFilter('belum')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === 'belum'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Belum Dikunjungi ({jumlahBelumDate})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('lunas')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === 'lunas'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sudah Bayar ({jumlahLunasDate})
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setStatusFilter('tidak_bayar')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'tidak_bayar'
                ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {viewMode === 'bulanan'
              ? `Tidak Bayar Bln Ini (${nasabahTidakBayarBulanIniCount})`
              : `Tidak Bayar (${jumlahTidakBayarDate})`}
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('molor')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'molor'
                ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Lewat Target / Molor ({jumlahPinjamanMolor})
          </button>

          {jumlahNasabahMulti > 0 && (
            <button
              type="button"
              onClick={() => setStatusFilter('multi')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                statusFilter === 'multi'
                  ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Multi-Pinjaman ({jumlahNasabahMulti})</span>
            </button>
          )}
        </div>

        {/* Search & Wilayah dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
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

          {allTanggalPengambilan.length > 0 && (
            <select
              value={tanggalPengambilanFilter}
              onChange={(e) => setTanggalPengambilanFilter(e.target.value)}
              className={`h-9 px-3 text-xs rounded-xl border focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer ${
                tanggalPengambilanFilter !== 'semua'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
              title="Filter berdasarkan tanggal pengambilan pinjaman nasabah"
            >
              <option value="semua">Semua Tgl Pengambilan</option>
              {allTanggalPengambilan.map((t) => (
                <option key={t.tanggal} value={t.tanggal}>
                  Cair {t.label} ({t.count} nasabah)
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="p-2 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Cetak Lembar Ceklist"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden md:inline">Cetak</span>
          </button>
        </div>
      </div>

      {/* 4. MAIN VIEW: TAMPILAN PER BULAN (MATRIX 1..31) OR INPUT PER HARI */}
      {viewMode === 'bulanan' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
          {/* Legend Header & Grouping Toggle */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-4 flex-wrap text-slate-600 dark:text-slate-300 font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-emerald-500 text-white font-bold inline-flex items-center justify-center text-[10px]">
                  ✓
                </span>
                <span>Lunas</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-amber-400 text-slate-950 font-bold inline-flex items-center justify-center text-[10px]">
                  ½
                </span>
                <span>Sebagian</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-rose-500 text-white font-bold inline-flex items-center justify-center text-[10px]">
                  ✕
                </span>
                <span>Tidak Bayar</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-400 inline-flex items-center justify-center text-[10px]">
                  ·
                </span>
                <span>Belum diisi</span>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setGroupByNasabah((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  groupByNasabah
                    ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
                title="Kelompokkan pinjaman milik nasabah yang sama agar mudah dipantau dan dibayar sekaligus"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{groupByNasabah ? 'Dikelompokkan Per Nasabah' : 'Tampilan Baris Terpisah'}</span>
              </button>
              <span className="text-slate-500 dark:text-slate-400 font-semibold">
                {nasabahGroups.length} nasabah · {filteredList.length} pinjaman
              </span>
            </div>
          </div>

          {filteredList.length === 0 ? (
            <div className="p-10 text-center text-slate-400 dark:text-slate-500">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-2 opacity-50 stroke-[1.5]" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Tidak ada data pinjaman aktif sesuai filter
              </p>
              <p className="text-xs mt-1">
                Semua nasabah sudah lunas atau coba ubah filter pencarian di atas.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 min-w-[240px] border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)]">
                      Nasabah & Sisa Tagihan
                    </th>
                    {monthDays.map(({ day, dateStr }) => {
                      const isToday = dateStr === todayDate;
                      const dayOfWeek = parseYMD(dateStr).getDay();
                      const isSunday = dayOfWeek === 0;
                      return (
                        <th
                          key={dateStr}
                          onClick={() => {
                            setSelectedDate(dateStr);
                            setViewMode('harian');
                          }}
                          title={`Klik untuk membuka daftar input harian tanggal ${formatTanggalDDMMYYYY(dateStr)}`}
                          className={`px-0.5 py-2 text-center min-w-[32px] border-r border-slate-100 dark:border-slate-800/70 cursor-pointer hover:bg-amber-100/60 dark:hover:bg-amber-900/30 transition-colors ${
                            isToday
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 ring-1 ring-inset ring-amber-400'
                              : isSunday
                              ? 'bg-rose-50/40 dark:bg-rose-950/20 text-rose-500'
                              : ''
                          }`}
                        >
                          <div className="leading-none">{day}</div>
                          <div className="text-[8px] font-normal opacity-75 mt-0.5">
                            {parseYMD(dateStr).toLocaleDateString('id-ID', { weekday: 'narrow' })}
                          </div>
                        </th>
                      );
                    })}
                    <th className="px-3 py-2.5 min-w-[175px] bg-slate-50 dark:bg-slate-900 text-left">
                      Tgl Tidak Bayar ({monthLabel.split(' ')[0]})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {(groupByNasabah
                    ? nasabahGroups
                    : filteredList.map((p) => {
                        const nas = nasabahList.find((n) => n.id === p.nasabahId)!;
                        return {
                          nasabah: nas,
                          loans: [p],
                          totalAngsuranHarian: p.angsuranPerHari,
                          totalSisaTagihan: p.sisaTagihan,
                          totalPokok: p.pokokPinjaman,
                        };
                      })
                  ).map((group) => {
                    const nas = group.nasabah;
                    if (!nas) return null;
                    const isMulti = groupByNasabah && group.loans.length > 1;
                    const isCollapsed = !!collapsedGroups[nas.id];

                    const renderSingleLoanRow = (pinj: Pinjaman, loanIdx?: number) => {
                      const pinjAllKutipan = kutipanList.filter((k) => k.pinjamanId === pinj.id);
                      const allTidakBayar = pinjAllKutipan
                        .filter((k) => k.status === 'tidak_bayar')
                        .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
                      const monthTidakBayar = allTidakBayar.filter((k) =>
                        k.tanggal.startsWith(selectedMonth)
                      );

                      const elapsedCalendarDays = diffDays(pinj.tanggalMulai, todayDate) + 1;
                      const bulanKe = Math.max(1, Math.ceil(elapsedCalendarDays / 30));
                      const isMolor = elapsedCalendarDays > pinj.tenorHari || pinj.status === 'macet';
                      const isSubRow = typeof loanIdx === 'number';

                      return (
                        <tr
                          key={pinj.id}
                          className={`transition-colors ${
                            isSubRow
                              ? 'bg-amber-50/20 dark:bg-amber-950/10 hover:bg-amber-50/40 dark:hover:bg-amber-950/20'
                              : 'hover:bg-slate-50/70 dark:hover:bg-slate-850/40'
                          }`}
                        >
                          {/* Sticky Nasabah / Sub-Loan Column */}
                          <td
                            className={`sticky left-0 z-10 px-3.5 py-2.5 border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)] ${
                              isSubRow
                                ? 'bg-amber-50/90 dark:bg-slate-900 pl-6 border-l-4 border-l-amber-400'
                                : 'bg-white dark:bg-slate-900'
                            }`}
                          >
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRiwayatModalTarget({ pinjaman: pinj, nasabah: nas })
                                  }
                                  className="font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400 text-left truncate cursor-pointer"
                                  title="Klik untuk melihat seluruh tanggal tidak bayar & kalender nasabah"
                                >
                                  {isSubRow ? (
                                    <span className="flex items-center gap-1.5 text-[11px]">
                                      <span className="px-1.5 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-bold">
                                        #{loanIdx + 1}
                                      </span>
                                      <span className="font-mono">{pinj.noPinjaman}</span>
                                      <span className="text-[10px] font-normal text-slate-500">
                                        · Cair {formatTanggalDDMMYYYY(pinj.tanggalMulai)}
                                      </span>
                                    </span>
                                  ) : (
                                    nas.nama
                                  )}
                                </button>
                                {!isSubRow && (
                                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                    {nas.noAnggota}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 flex-wrap">
                                <span className="font-mono-numbers font-bold text-slate-800 dark:text-slate-200">
                                  {formatRupiah(pinj.angsuranPerHari)}/hr
                                </span>
                                <span>·</span>
                                <span className="font-mono-numbers">
                                  Sisa:{' '}
                                  <strong className="text-rose-600 dark:text-rose-400">
                                    {formatRupiah(pinj.sisaTagihan)}
                                  </strong>
                                </span>
                              </div>

                              <div className="flex items-center gap-1 flex-wrap mt-0.5">
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                                  Bayar {pinj.hariTerbayar}/{pinj.tenorHari}x
                                </span>
                                {isMolor && (
                                  <span
                                    className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold"
                                    title={`Pinjaman mulai ${formatTanggalDDMMYYYY(pinj.tanggalMulai)}, sudah ${elapsedCalendarDays} hari kalender berjalan (tetap aktif sampai lunas)`}
                                  >
                                    Bln ke-{bulanKe} ({elapsedCalendarDays} hr)
                                  </span>
                                )}
                                {allTidakBayar.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRiwayatModalTarget({ pinjaman: pinj, nasabah: nas })
                                    }
                                    className="px-1.5 py-0.5 rounded bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold cursor-pointer transition-colors"
                                    title="Klik untuk melihat semua tanggal tidak bayar"
                                  >
                                    {allTidakBayar.length}x Tdk Bayar
                                  </button>
                                )}
                                {onLunasMaju && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLunasMajuTarget({ pinjaman: pinj, nasabah: nas })
                                    }
                                    className="px-1.5 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold cursor-pointer transition-colors inline-flex items-center gap-0.5"
                                    title="Lunas Maju / Pelunasan Dipercepat nasabah ini"
                                  >
                                    <Sparkles className="w-2.5 h-2.5" />
                                    <span>Lunas Maju</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Day 1..31 Cells */}
                          {monthDays.map(({ dateStr }) => {
                            const kut = pinjAllKutipan.find((k) => k.tanggal === dateStr);
                            const isBeforeStart = dateStr < pinj.tanggalMulai;
                            const isToday = dateStr === todayDate;

                            let cellBg =
                              'bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-slate-800 text-slate-300 dark:text-slate-600';
                            let cellSymbol = '·';
                            let tooltipText = `${nas.nama} (${formatTanggalDDMMYYYY(dateStr)}): Belum diisi — klik untuk catat`;

                            if (kut?.status === 'lunas') {
                              cellBg =
                                'bg-emerald-500/90 hover:bg-emerald-600 text-white font-bold shadow-2xs';
                              cellSymbol = '✓';
                              tooltipText = `${nas.nama} (${formatTanggalDDMMYYYY(dateStr)}): LUNAS ${formatRupiah(kut.nominalBayar)}`;
                            } else if (kut?.status === 'sebagian') {
                              cellBg =
                                'bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold';
                              cellSymbol = '½';
                              tooltipText = `${nas.nama} (${formatTanggalDDMMYYYY(dateStr)}): SEBAGIAN ${formatRupiah(kut.nominalBayar)}${kut.catatanPetugas ? ' · ' + kut.catatanPetugas : ''}`;
                            } else if (kut?.status === 'tidak_bayar') {
                              cellBg =
                                'bg-rose-500 hover:bg-rose-600 text-white font-bold';
                              cellSymbol = '✕';
                              tooltipText = `${nas.nama} (${formatTanggalDDMMYYYY(dateStr)}): TIDAK BAYAR — ${kut.alasanTidakBayar || 'Tanpa alasan'}${kut.catatanPetugas ? ' (' + kut.catatanPetugas + ')' : ''}`;
                            } else if (isBeforeStart) {
                              cellBg =
                                'bg-slate-50/80 dark:bg-slate-950/40 text-slate-200 dark:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/50';
                              cellSymbol = '—';
                              tooltipText = `${nas.nama} (${formatTanggalDDMMYYYY(dateStr)}): Sebelum tanggal cair (${formatTanggalDDMMYYYY(pinj.tanggalMulai)}) — klik jika tetap ingin mengisi`;
                            }

                            return (
                              <td
                                key={dateStr}
                                className={`p-0.5 text-center border-r border-slate-100 dark:border-slate-800/60 align-middle ${
                                  isToday ? 'bg-amber-50/70 dark:bg-amber-950/20' : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuickCell({
                                      pinjaman: pinj,
                                      nasabah: nas,
                                      dateStr,
                                    })
                                  }
                                  title={tooltipText}
                                  className={`w-7 h-7 mx-auto rounded-lg text-[11px] flex items-center justify-center transition-all cursor-pointer ${cellBg} ${
                                    isToday ? 'ring-1 ring-amber-500/80' : ''
                                  }`}
                                >
                                  {cellSymbol}
                                </button>
                              </td>
                            );
                          })}

                          {/* Right Column: Tanggal Tidak Bayar Bulan Ini & Detail Button */}
                          <td className="px-3 py-2 align-middle">
                            <div className="flex flex-col gap-1">
                              {monthTidakBayar.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {monthTidakBayar.slice(0, 5).map((k) => (
                                    <button
                                      key={k.id}
                                      type="button"
                                      onClick={() =>
                                        setQuickCell({
                                          pinjaman: pinj,
                                          nasabah: nas,
                                          dateStr: k.tanggal,
                                        })
                                      }
                                      title={`${formatTanggalDDMMYYYY(k.tanggal)}: ${k.alasanTidakBayar}`}
                                      className="px-1.5 py-0.5 rounded bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold font-mono cursor-pointer"
                                    >
                                      {formatTanggalDDMMYYYY(k.tanggal)}
                                    </button>
                                  ))}
                                  {monthTidakBayar.length > 5 && (
                                    <span className="text-[10px] font-bold text-rose-600">
                                      +{monthTidakBayar.length - 5} lagi
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400">
                                  0 tgl tidak bayar bln ini
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setRiwayatModalTarget({ pinjaman: pinj, nasabah: nas })
                                }
                                className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 self-start cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Lihat Semua Tanggal & Alasan</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    };

                    if (!isMulti) {
                      return renderSingleLoanRow(group.loans[0]);
                    }

                    // Group Summary Row + Indented Sub-rows
                    const groupLoanIds = new Set(group.loans.map((l) => l.id));
                    const groupMonthTidakBayarCount = kutipanInMonth.filter(
                      (k) => groupLoanIds.has(k.pinjamanId) && k.status === 'tidak_bayar'
                    ).length;

                    return (
                      <React.Fragment key={`grp-${nas.id}`}>
                        {/* Group Header Summary Row */}
                        <tr className="bg-amber-50/70 dark:bg-amber-950/25 border-t-2 border-amber-200 dark:border-amber-800/60">
                          <td className="sticky left-0 z-10 bg-amber-50 dark:bg-slate-900 px-3.5 py-2.5 border-r border-amber-200 dark:border-slate-800 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)]">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => toggleGroupCollapse(nas.id)}
                                  className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white hover:text-amber-700 dark:hover:text-amber-400 text-left truncate cursor-pointer"
                                  title={
                                    isCollapsed
                                      ? `Tampilkan ${group.loans.length} pinjaman`
                                      : 'Ringkas rincian pinjaman'
                                  }
                                >
                                  {isCollapsed ? (
                                    <ChevronRight className="w-4 h-4 text-amber-600 shrink-0" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-amber-600 shrink-0" />
                                  )}
                                  <span className="truncate">{nas.nama}</span>
                                </button>
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold shrink-0">
                                  {group.loans.length} Pinjaman
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-300 flex-wrap">
                                <span className="font-mono-numbers font-extrabold text-amber-800 dark:text-amber-300">
                                  Total: {formatRupiah(group.totalAngsuranHarian)}/hr
                                </span>
                                <span>·</span>
                                <span className="font-mono-numbers">
                                  Sisa:{' '}
                                  <strong className="text-rose-600 dark:text-rose-400">
                                    {formatRupiah(group.totalSisaTagihan)}
                                  </strong>
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Aggregate Day Cells for Group */}
                          {monthDays.map(({ dateStr }) => {
                            const dayKuts = group.loans.map((l) =>
                              kutipanList.find((k) => k.pinjamanId === l.id && k.tanggal === dateStr)
                            );
                            const lunasCount = dayKuts.filter((k) => k?.status === 'lunas').length;
                            const paidCount = dayKuts.filter(
                              (k) => k?.status === 'lunas' || k?.status === 'sebagian'
                            ).length;
                            const tbCount = dayKuts.filter(
                              (k) => k?.status === 'tidak_bayar'
                            ).length;
                            const isToday = dateStr === todayDate;

                            let cellBg =
                              'bg-white/80 dark:bg-slate-900 hover:bg-amber-100 dark:hover:bg-slate-800 text-slate-400 border border-amber-200/70 dark:border-slate-700';
                            let cellSymbol = '·';

                            if (lunasCount === group.loans.length) {
                              cellBg = 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold';
                              cellSymbol = '✓';
                            } else if (paidCount === group.loans.length) {
                              cellBg = 'bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold';
                              cellSymbol = '½';
                            } else if (tbCount === group.loans.length) {
                              cellBg = 'bg-rose-600 hover:bg-rose-700 text-white font-bold';
                              cellSymbol = '✕';
                            } else if (paidCount > 0 || tbCount > 0) {
                              cellBg =
                                'bg-amber-200 hover:bg-amber-300 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 font-bold text-[10px]';
                              cellSymbol = `${paidCount}/${group.loans.length}`;
                            }

                            return (
                              <td
                                key={dateStr}
                                className={`p-0.5 text-center border-r border-amber-200/50 dark:border-slate-800/60 align-middle ${
                                  isToday ? 'bg-amber-100/80 dark:bg-amber-950/30' : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuickGroupCell({
                                      nasabah: nas,
                                      loans: group.loans,
                                      dateStr,
                                    })
                                  }
                                  title={`${nas.nama} (${group.loans.length} Pinjaman) · ${formatTanggalDDMMYYYY(dateStr)} — klik untuk aksi gabungan`}
                                  className={`w-7 h-7 mx-auto rounded-lg text-[11px] flex items-center justify-center transition-all cursor-pointer ${cellBg} ${
                                    isToday ? 'ring-1 ring-amber-600' : ''
                                  }`}
                                >
                                  {cellSymbol}
                                </button>
                              </td>
                            );
                          })}

                          <td className="px-3 py-2 align-middle">
                            <div className="flex flex-col gap-1">
                              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                                {groupMonthTidakBayarCount > 0
                                  ? `${groupMonthTidakBayarCount}x tidak bayar (gabungan)`
                                  : 'Semua pinjaman aman bln ini'}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleGroupCollapse(nas.id)}
                                className="text-[10px] font-bold text-amber-700 dark:text-amber-400 hover:underline self-start cursor-pointer"
                              >
                                {isCollapsed
                                  ? `Buka ${group.loans.length} Pinjaman →`
                                  : 'Ringkas Baris'}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Individual Sub-rows when expanded */}
                        {!isCollapsed &&
                          group.loans.map((pinj, idx) => renderSingleLoanRow(pinj, idx))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* 4B. Daily Collection Cards / List */
        <div className="flex flex-col gap-3">
          {/* Quick Grouping Toggle Bar for Daily View */}
          {filteredList.length > 0 && (
            <div className="flex items-center justify-between gap-2 px-1 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                Menampilkan {nasabahGroups.length} nasabah ({filteredList.length} pinjaman aktif)
              </span>
              <button
                type="button"
                onClick={() => setGroupByNasabah((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  groupByNasabah
                    ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{groupByNasabah ? 'Dikelompokkan Per Nasabah' : 'Kartu Terpisah'}</span>
              </button>
            </div>
          )}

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
            (groupByNasabah
              ? nasabahGroups
              : filteredList.map((p) => {
                  const nas = nasabahList.find((n) => n.id === p.nasabahId)!;
                  return {
                    nasabah: nas,
                    loans: [p],
                    totalAngsuranHarian: p.angsuranPerHari,
                    totalSisaTagihan: p.sisaTagihan,
                    totalPokok: p.pokokPinjaman,
                  };
                })
            ).map((group) => {
              const nas = group.nasabah;
              if (!nas) return null;

              const isMulti = groupByNasabah && group.loans.length > 1;
              const isCollapsed = !!collapsedGroups[nas.id];

              const renderLoanCardContent = (pinj: Pinjaman, loanIdx?: number) => {
                const kutipan = kutipanOnDate.find((k) => k.pinjamanId === pinj.id);
                const isLunas = kutipan?.status === 'lunas';
                const isSebagian = kutipan?.status === 'sebagian';
                const isTidakBayar = kutipan?.status === 'tidak_bayar';

                const allTidakBayar = kutipanList
                  .filter((k) => k.pinjamanId === pinj.id && k.status === 'tidak_bayar')
                  .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

                const elapsedCalendarDays = diffDays(pinj.tanggalMulai, todayDate) + 1;
                const bulanKe = Math.max(1, Math.ceil(elapsedCalendarDays / 30));
                const isMolor = elapsedCalendarDays > pinj.tenorHari || pinj.status === 'macet';
                const isSubItem = typeof loanIdx === 'number';

                return (
                  <div
                    key={pinj.id}
                    className={
                      isSubItem
                        ? `p-4 transition-colors ${
                            isLunas
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                              : isTidakBayar
                              ? 'bg-rose-50/50 dark:bg-rose-950/15'
                              : isSebagian
                              ? 'bg-amber-50/40 dark:bg-amber-950/15'
                              : ''
                          }`
                        : `p-4 sm:p-5 rounded-2xl border transition-all ${
                            isLunas
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                              : isTidakBayar
                              ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                              : isSebagian
                              ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`
                    }
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Info Nasabah & Pinjaman */}
                      <div className="flex items-start gap-3.5 min-w-0">
                        {!isSubItem ? (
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
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold text-xs shrink-0">
                            #{loanIdx + 1}
                          </div>
                        )}

                        <div className="flex flex-col min-w-0">
                          {!isSubItem ? (
                            <>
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
                            </>
                          ) : (
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                                {pinj.noPinjaman}
                              </span>
                              <span className="text-xs text-slate-500">
                                Cair {formatTanggalDDMMYYYY(pinj.tanggalMulai)}
                              </span>
                            </div>
                          )}

                          {/* Detail Pinjaman */}
                          <div className="flex items-center gap-2 text-xs mt-2 text-slate-600 dark:text-slate-400 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono-numbers">
                              Pokok: {formatRupiah(pinj.pokokPinjaman)} (+20% Bunga)
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-semibold">
                              Cicilan: {pinj.hariTerbayar} / {pinj.tenorHari} Hari
                            </span>
                            {isMolor && (
                              <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold">
                                Molor · Bulan ke-{bulanKe} ({elapsedCalendarDays} hr)
                              </span>
                            )}
                            <span className="font-mono-numbers font-medium text-slate-700 dark:text-slate-300">
                              Sisa: {formatRupiah(pinj.sisaTagihan)}
                            </span>
                          </div>

                          {/* Tanggal Tidak Bayar Strip */}
                          {allTidakBayar.length > 0 && (
                            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Tidak Bayar ({allTidakBayar.length}x):
                              </span>
                              {allTidakBayar.slice(0, 5).map((k) => (
                                <span
                                  key={k.id}
                                  title={k.alasanTidakBayar}
                                  className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[10px] font-mono font-semibold"
                                >
                                  {formatTanggalDDMMYYYY(k.tanggal)}
                                </span>
                              ))}
                              {allTidakBayar.length > 5 && (
                                <span className="text-[10px] text-rose-500 font-bold">
                                  +{allTidakBayar.length - 5} tgl
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setRiwayatModalTarget({ pinjaman: pinj, nasabah: nas })
                                }
                                className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline ml-1 cursor-pointer"
                              >
                                Lihat Semua Tanggal & Alasan →
                              </button>
                            </div>
                          )}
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
                              <button
                                type="button"
                                onClick={() =>
                                  onBayarLunas(
                                    pinj.id,
                                    Math.min(pinj.angsuranPerHari, pinj.sisaTagihan),
                                    selectedDate
                                  )
                                }
                                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 active:scale-95 cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Lunas</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenBayarSebagian(pinj, selectedDate)}
                                className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-semibold border border-amber-300 dark:border-amber-700/60 transition-colors cursor-pointer"
                              >
                                Sebagian
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenTidakBayar(pinj, nas, selectedDate)}
                                className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-400 text-xs font-semibold border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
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

                              <button
                                type="button"
                                onClick={() => onResetKutipan(kutipan.id)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                                title="Batalkan / Koreksi Status Tanggal Ini"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {onLunasMaju && (
                            <button
                              type="button"
                              onClick={() => setLunasMajuTarget({ pinjaman: pinj, nasabah: nas })}
                              className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800/70 transition-colors flex items-center gap-1 cursor-pointer"
                              title="Lunaskan pinjaman lebih cepat (dengan opsi potongan)"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Lunas Maju</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setRiwayatModalTarget({ pinjaman: pinj, nasabah: nas })
                            }
                            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            title="Lihat Kalender Bulanan & Daftar Tanggal Tidak Bayar"
                          >
                            <CalendarDays className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendWhatsApp(nas, pinj, kutipan)}
                            className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors border border-emerald-200 dark:border-emerald-800/60 cursor-pointer"
                            title="Kirim Struk/Pengingat via WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              };

              if (!isMulti) {
                return renderLoanCardContent(group.loans[0]);
              }

              // Multi-loan Grouped Customer Card in Daily View
              const notLunasLoans = group.loans.filter(
                (l) => kutipanOnDate.find((k) => k.pinjamanId === l.id)?.status !== 'lunas'
              );
              const totalBayarGroup = notLunasLoans.reduce(
                (acc, l) => acc + Math.min(l.angsuranPerHari, l.sisaTagihan),
                0
              );

              return (
                <div
                  key={`grp-card-${nas.id}`}
                  className="rounded-2xl border-2 border-amber-300/80 dark:border-amber-700/60 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                >
                  {/* Group Card Header */}
                  <div className="p-4 sm:p-5 bg-amber-50/70 dark:bg-amber-950/25 border-b border-amber-200/80 dark:border-amber-800/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-sm shrink-0">
                        {nas.nama.charAt(0)}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {nas.nama}
                          </h2>
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[11px] font-bold">
                            {group.loans.length} Pinjaman Aktif
                          </span>
                          <span className="text-xs text-slate-400 font-mono">{nas.noAnggota}</span>
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
                          <span>{nas.usaha}</span>
                          <span>·</span>
                          <span>{nas.alamat}</span>
                          {nas.wilayah && (
                            <>
                              <span>·</span>
                              <span className="font-semibold">{nas.wilayah}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1.5 text-xs flex-wrap">
                          <span className="font-mono-numbers font-bold text-amber-800 dark:text-amber-300">
                            Total Wajib Kutip: {formatRupiah(group.totalAngsuranHarian)}/hari
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono-numbers font-bold text-rose-600 dark:text-rose-400">
                            Total Sisa Tagihan: {formatRupiah(group.totalSisaTagihan)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Batch Actions */}
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      {notLunasLoans.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            triggerBayarLunasGroup(
                              notLunasLoans.map((l) => l.id),
                              selectedDate
                            )
                          }
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            Lunas Semua ({notLunasLoans.length} · {formatRupiah(totalBayarGroup)})
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleOpenTidakBayarGroup(nas, group.loans, selectedDate)
                        }
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
                      >
                        ✕ Tidak Bayar Semua
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleGroupCollapse(nas.id)}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {isCollapsed ? (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            <span>Buka ({group.loans.length})</span>
                          </>
                        ) : (
                          <>
                            <ChevronRight className="w-3.5 h-3.5" />
                            <span>Ringkas</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Individual Loans inside Group */}
                  {!isCollapsed && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {group.loans.map((pinj, idx) => renderLoanCardContent(pinj, idx))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Quick Action Modal saat klik Sel Tanggal di Tampilan Bulanan */}
      {quickCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 font-mono">
                  {parseYMD(quickCell.dateStr).toLocaleDateString('id-ID', {
                    weekday: 'long',
                  })}, {formatTanggalDDMMYYYY(quickCell.dateStr)}
                </span>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {quickCell.nasabah.nama}
                </h2>
                <p className="text-xs text-slate-500">
                  {quickCell.nasabah.usaha} · Wajib: {formatRupiah(quickCell.pinjaman.angsuranPerHari)}/hr
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickCell(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Existing Status Display */}
            {quickCellKutipan && (
              <div
                className={`p-3.5 rounded-2xl border text-xs ${
                  quickCellKutipan.status === 'lunas'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : quickCellKutipan.status === 'sebagian'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold mb-1">
                  <span>
                    Status Tercatat:{' '}
                    {quickCellKutipan.status === 'lunas'
                      ? 'LUNAS'
                      : quickCellKutipan.status === 'sebagian'
                      ? 'BAYAR SEBAGIAN'
                      : 'TIDAK BAYAR'}
                  </span>
                  {quickCellKutipan.waktuInput && (
                    <span className="font-mono text-[10px] opacity-75">
                      Jam {quickCellKutipan.waktuInput}
                    </span>
                  )}
                </div>
                {quickCellKutipan.nominalBayar > 0 && (
                  <div className="font-mono-numbers font-bold text-sm">
                    Nominal: {formatRupiah(quickCellKutipan.nominalBayar)}
                  </div>
                )}
                {quickCellKutipan.alasanTidakBayar && (
                  <div className="mt-1 font-semibold">
                    Alasan: {quickCellKutipan.alasanTidakBayar}
                  </div>
                )}
                {quickCellKutipan.catatanPetugas && (
                  <div className="mt-0.5 italic opacity-85">
                    Catatan: &ldquo;{quickCellKutipan.catatanPetugas}&rdquo;
                  </div>
                )}
              </div>
            )}

            {/* Quick Action Buttons */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  onBayarLunas(
                    quickCell.pinjaman.id,
                    Math.min(
                      quickCell.pinjaman.angsuranPerHari,
                      quickCell.pinjaman.sisaTagihan + (quickCellKutipan?.nominalBayar || 0)
                    ),
                    quickCell.dateStr
                  );
                  setQuickCell(null);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Catat Lunas ({formatRupiah(quickCell.pinjaman.angsuranPerHari)})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const p = quickCell.pinjaman;
                  const d = quickCell.dateStr;
                  setQuickCell(null);
                  handleOpenBayarSebagian(p, d);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                <span>Catat Bayar Sebagian</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const p = quickCell.pinjaman;
                  const n = quickCell.nasabah;
                  const d = quickCell.dateStr;
                  setQuickCell(null);
                  handleOpenTidakBayar(p, n, d);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Catat Tidak Bayar (+ Pilih Alasan)</span>
              </button>

              {quickCellKutipan && (
                <button
                  type="button"
                  onClick={() => {
                    onResetKutipan(quickCellKutipan.id);
                    setQuickCell(null);
                  }}
                  className="w-full py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors mt-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Hapus / Kosongkan Status Tanggal Ini</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Group Action Modal saat klik Sel Tanggal pada Baris Gabungan Nasabah */}
      {quickGroupCell && (() => {
        const unpaidOrNotLunas = quickGroupCell.loans.filter((l) => {
          const k = kutipanList.find(
            (item) => item.pinjamanId === l.id && item.tanggal === quickGroupCell.dateStr
          );
          return k?.status !== 'lunas';
        });
        const totalTagihanBatch = unpaidOrNotLunas.reduce(
          (acc, l) => acc + Math.min(l.angsuranPerHari, l.sisaTagihan),
          0
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 font-mono">
                    {parseYMD(quickGroupCell.dateStr).toLocaleDateString('id-ID', {
                      weekday: 'long',
                    })}, {formatTanggalDDMMYYYY(quickGroupCell.dateStr)}
                  </span>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5 flex items-center gap-2">
                    <span>{quickGroupCell.nasabah.nama}</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                      {quickGroupCell.loans.length} Pinjaman
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Total Wajib Harian:{' '}
                    <strong className="font-mono-numbers text-slate-700 dark:text-slate-200">
                      {formatRupiah(
                        quickGroupCell.loans.reduce((a, l) => a + l.angsuranPerHari, 0)
                      )}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickGroupCell(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Per-loan status list (clickable to manage individually) */}
              <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto">
                {quickGroupCell.loans.map((loan, idx) => {
                  const k = kutipanList.find(
                    (item) => item.pinjamanId === loan.id && item.tanggal === quickGroupCell.dateStr
                  );
                  return (
                    <button
                      key={loan.id}
                      type="button"
                      onClick={() => {
                        const nas = quickGroupCell.nasabah;
                        const d = quickGroupCell.dateStr;
                        setQuickGroupCell(null);
                        setQuickCell({ pinjaman: loan, nasabah: nas, dateStr: d });
                      }}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 dark:text-white">
                          #{idx + 1} · {loan.noPinjaman}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Cair {formatTanggalDDMMYYYY(loan.tanggalMulai)} ·{' '}
                          {formatRupiah(loan.angsuranPerHari)}/hr
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${
                          k?.status === 'lunas'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : k?.status === 'sebagian'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : k?.status === 'tidak_bayar'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {k?.status === 'lunas'
                          ? 'Lunas'
                          : k?.status === 'sebagian'
                          ? 'Sebagian'
                          : k?.status === 'tidak_bayar'
                          ? 'Tidak Bayar'
                          : 'Belum Diisi'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Group Action Buttons */}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {unpaidOrNotLunas.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerBayarLunasGroup(
                        unpaidOrNotLunas.map((l) => l.id),
                        quickGroupCell.dateStr
                      );
                      setQuickGroupCell(null);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Catat Lunas Semua ({unpaidOrNotLunas.length} Pinjaman ·{' '}
                      {formatRupiah(totalTagihanBatch)})
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const n = quickGroupCell.nasabah;
                    const ls = quickGroupCell.loans;
                    const d = quickGroupCell.dateStr;
                    setQuickGroupCell(null);
                    handleOpenTidakBayarGroup(n, ls, d);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>
                    Catat Tidak Bayar Semua ({quickGroupCell.loans.length} Pinjaman)
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Alasan Tidak Bayar */}
      <ModalTidakBayar
        isOpen={isModalAlasanOpen}
        onClose={() => {
          setIsModalAlasanOpen(false);
          setSelectedGroupForAlasan(null);
        }}
        nasabah={selectedNasabahForAlasan}
        pinjaman={selectedPinjamanForAlasan}
        targetDate={actionTargetDate}
        multiLoanCount={selectedGroupForAlasan?.loans.length}
        onSubmit={handleSaveTidakBayar}
      />

      {/* Modal Bayar Sebagian */}
      {isModalSebagianOpen && sebagianPinjaman && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Catat Pembayaran Sebagian
              </h2>
              <span className="text-[11px] text-slate-500">
                Tanggal: {formatTanggalDDMMYYYY(actionTargetDate)}
              </span>
            </div>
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

      {/* Modal Detail Riwayat & Daftar Tanggal Tidak Bayar Lintas Bulan */}
      <ModalRiwayatTidakBayar
        isOpen={!!riwayatModalTarget}
        onClose={() => setRiwayatModalTarget(null)}
        nasabah={riwayatModalTarget?.nasabah || null}
        pinjaman={riwayatModalTarget?.pinjaman || null}
        kutipanList={kutipanList}
        todayDate={todayDate}
        initialMonth={selectedMonth}
        onSelectDateAction={(pinj, nas, dateStr) => {
          setRiwayatModalTarget(null);
          setQuickCell({ pinjaman: pinj, nasabah: nas, dateStr });
        }}
      />

      {/* Modal Lunas Maju Per Nasabah */}
      {onLunasMaju && (
        <ModalLunasMaju
          isOpen={!!lunasMajuTarget}
          onClose={() => setLunasMajuTarget(null)}
          pinjaman={lunasMajuTarget?.pinjaman || null}
          nasabah={lunasMajuTarget?.nasabah || null}
          todayDate={todayDate}
          onConfirmLunasMaju={onLunasMaju}
        />
      )}
    </div>
  );
};
