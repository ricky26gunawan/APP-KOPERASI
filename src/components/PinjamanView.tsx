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
  CalendarDays,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Users,
  Layers,
} from 'lucide-react';
import { Nasabah, Pinjaman } from '../types/koperasi';
import { formatRupiah, formatTanggalDDMMYYYY, hitungJatuhTempo, hitungRincianPinjaman } from '../utils/koperasiStorage';
import { ConfirmModal } from './ConfirmModal';
import { EditPinjamanModal } from './EditPinjamanModal';
import { ModalLunasMaju } from './ModalLunasMaju';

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
  onLunasMaju?: (params: {
    pinjamanId: string;
    nominalBayar: number;
    potongan: number;
    tanggalLunas: string;
    catatan: string;
    lanjutPinjamanBaru: boolean;
  }) => void;
  onDeletePinjaman: (pinjamanId: string) => void;
  isCreateModalOpen: boolean;
  onCloseCreateModal: () => void;
  onOpenCreateModal: () => void;
  onOpenPinjamanForNasabah?: (nasabahId: string) => void;
  preselectedNasabahId?: string | null;
  todayDate?: string;
}

function getTodayLocalYMD(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function formatYMDLocal(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function parseYMDLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatTanggalIndo(dateStr: string): string {
  return formatTanggalDDMMYYYY(dateStr);
}

function formatBulanIndo(monthStr: string): string {
  if (!monthStr) return '-';
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

export const PinjamanView: React.FC<PinjamanViewProps> = ({
  nasabahList,
  pinjamanList,
  onCreatePinjaman,
  onEditPinjaman,
  onPelunasanPinjaman,
  onLunasMaju,
  onDeletePinjaman,
  isCreateModalOpen,
  onCloseCreateModal,
  onOpenCreateModal,
  onOpenPinjamanForNasabah,
  preselectedNasabahId,
  todayDate,
}) => {
  const [statusFilter, setStatusFilter] = useState<'semua' | 'berjalan' | 'lunas'>('berjalan');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupByNasabah, setGroupByNasabah] = useState<boolean>(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Filter Tanggal Pengambilan State
  const [dateFilterMode, setDateFilterMode] = useState<'semua' | 'tanggal' | 'bulan' | 'rentang'>('semua');
  const [selectedTanggalMulai, setSelectedTanggalMulai] = useState<string>('');
  const [selectedBulanMulai, setSelectedBulanMulai] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showJadwalPengambilan, setShowJadwalPengambilan] = useState<boolean>(true);

  // Form State
  const [selectedNasabahId, setSelectedNasabahId] = useState<string>(preselectedNasabahId || '');
  const [pokokPinjaman, setPokokPinjaman] = useState<number>(1000000);
  const [persenBunga, setPersenBunga] = useState<number>(20); // Default 20%
  const [tenorHari, setTenorHari] = useState<number>(30); // Default 30 hari
  const [tanggalMulai, setTanggalMulai] = useState<string>(getTodayLocalYMD());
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
    setTanggalMulai(formatYMDLocal(d));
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

  // Pinjaman matching Status & Search (used to compute available disbursement dates)
  const pinjamanMatchingStatusAndSearch = pinjamanList.filter((pinj) => {
    const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
    if (!nas) return false;

    if (statusFilter === 'berjalan' && pinj.status === 'lunas') return false;
    if (statusFilter === 'lunas' && pinj.status !== 'lunas') return false;

    const matchSearch =
      nas.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.usaha.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pinj.noPinjaman.toLowerCase().includes(searchQuery.toLowerCase());

    return matchSearch;
  });

  // Group disbursement dates to show which dates have loan disbursements ("di tanggal berapa nasabah ada pengambilan")
  const jadwalPengambilanList = React.useMemo(() => {
    const map = new Map<
      string,
      {
        tanggal: string;
        count: number;
        totalPokok: number;
        totalTagihan: number;
        namaNasabah: string[];
      }
    >();

    for (const pinj of pinjamanMatchingStatusAndSearch) {
      const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
      const existing = map.get(pinj.tanggalMulai) || {
        tanggal: pinj.tanggalMulai,
        count: 0,
        totalPokok: 0,
        totalTagihan: 0,
        namaNasabah: [],
      };
      existing.count += 1;
      existing.totalPokok += pinj.pokokPinjaman;
      existing.totalTagihan += pinj.totalPinjaman;
      if (nas && !existing.namaNasabah.includes(nas.nama)) {
        existing.namaNasabah.push(nas.nama);
      }
      map.set(pinj.tanggalMulai, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [pinjamanMatchingStatusAndSearch, nasabahList]);

  const availableMonths = React.useMemo(() => {
    const months = new Set<string>();
    for (const item of jadwalPengambilanList) {
      if (item.tanggal.length >= 7) {
        months.add(item.tanggal.slice(0, 7));
      }
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [jadwalPengambilanList]);

  const resetDateFilter = () => {
    setDateFilterMode('semua');
    setSelectedTanggalMulai('');
    setSelectedBulanMulai('');
    setDateFrom('');
    setDateTo('');
  };

  const isDateFilterActive =
    (dateFilterMode === 'tanggal' && !!selectedTanggalMulai) ||
    (dateFilterMode === 'bulan' && !!selectedBulanMulai) ||
    (dateFilterMode === 'rentang' && (!!dateFrom || !!dateTo));

  const filteredPinjaman = pinjamanMatchingStatusAndSearch
    .filter((pinj) => {
      if (dateFilterMode === 'tanggal' && selectedTanggalMulai) {
        return pinj.tanggalMulai === selectedTanggalMulai;
      }
      if (dateFilterMode === 'bulan' && selectedBulanMulai) {
        return pinj.tanggalMulai.startsWith(selectedBulanMulai);
      }
      if (dateFilterMode === 'rentang') {
        if (dateFrom && pinj.tanggalMulai < dateFrom) return false;
        if (dateTo && pinj.tanggalMulai > dateTo) return false;
      }
      return true;
    })
    .sort((a, b) => b.tanggalMulai.localeCompare(a.tanggalMulai) || b.noPinjaman.localeCompare(a.noPinjaman));

  const activeDateFilterLabel = React.useMemo(() => {
    if (dateFilterMode === 'tanggal' && selectedTanggalMulai) {
      return `Tanggal ${formatTanggalIndo(selectedTanggalMulai)}`;
    }
    if (dateFilterMode === 'bulan' && selectedBulanMulai) {
      return `Bulan ${formatBulanIndo(selectedBulanMulai)}`;
    }
    if (dateFilterMode === 'rentang' && (dateFrom || dateTo)) {
      if (dateFrom && dateTo) {
        return `${formatTanggalIndo(dateFrom)} s/d ${formatTanggalIndo(dateTo)}`;
      }
      if (dateFrom) return `Mulai ${formatTanggalIndo(dateFrom)}`;
      return `Sampai ${formatTanggalIndo(dateTo)}`;
    }
    return '';
  }, [dateFilterMode, selectedTanggalMulai, selectedBulanMulai, dateFrom, dateTo]);

  const totalPokokFiltered = filteredPinjaman.reduce((acc, p) => acc + p.pokokPinjaman, 0);
  const totalTagihanFiltered = filteredPinjaman.reduce((acc, p) => acc + p.totalPinjaman, 0);

  // Group filtered loans by nasabahId when groupByNasabah is enabled
  const groupedNasabahLoans = React.useMemo(() => {
    const map = new Map<
      string,
      {
        nasabah: Nasabah;
        loans: Pinjaman[];
        totalPokok: number;
        totalTagihan: number;
        totalTerbayar: number;
        totalSisa: number;
        totalKutipanHarian: number;
        activeCount: number;
      }
    >();

    for (const pinj of filteredPinjaman) {
      const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
      if (!nas) continue;

      const existing = map.get(nas.id) || {
        nasabah: nas,
        loans: [],
        totalPokok: 0,
        totalTagihan: 0,
        totalTerbayar: 0,
        totalSisa: 0,
        totalKutipanHarian: 0,
        activeCount: 0,
      };
      existing.loans.push(pinj);
      existing.totalPokok += pinj.pokokPinjaman;
      existing.totalTagihan += pinj.totalPinjaman;
      existing.totalTerbayar += pinj.totalTerbayar;
      existing.totalSisa += pinj.sisaTagihan;
      if (pinj.status !== 'lunas' && pinj.sisaTagihan > 0) {
        existing.totalKutipanHarian += pinj.angsuranPerHari;
        existing.activeCount += 1;
      }
      map.set(nas.id, existing);
    }

    return Array.from(map.values());
  }, [filteredPinjaman, nasabahList]);

  const multiLoanNasabahCount = groupedNasabahLoans.filter((g) => g.loans.length > 1).length;

  const toggleGroupExpand = (nasId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [nasId]: !prev[nasId] }));
  };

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
            Belum Lunas ({pinjamanList.filter((p) => p.status !== 'lunas').length})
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

        <div className="flex flex-wrap items-center gap-2 flex-1 sm:justify-end">
          {/* Group by Nasabah Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setGroupByNasabah(true)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                groupByNasabah
                  ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="Kelompokkan semua pinjaman milik nasabah yang sama"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Per Nasabah</span>
              {multiLoanNasabahCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  {multiLoanNasabahCount} ganda
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setGroupByNasabah(false)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                !groupByNasabah
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Semua Kartu</span>
            </button>
          </div>

          <div className="relative flex-1 min-w-[180px] max-w-sm">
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
      </div>

      {/* 2B. Filter & Rekap Tanggal Pengambilan Pinjaman */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 mr-1">
              <CalendarDays className="w-4 h-4 text-amber-500" />
              <span>Filter Tanggal Pengambilan:</span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
              <button
                type="button"
                onClick={resetDateFilter}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  dateFilterMode === 'semua'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Semua Tanggal
              </button>
              <button
                type="button"
                onClick={() => {
                  setDateFilterMode('tanggal');
                  if (!selectedTanggalMulai && jadwalPengambilanList.length > 0) {
                    setSelectedTanggalMulai(jadwalPengambilanList[0].tanggal);
                  }
                }}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  dateFilterMode === 'tanggal'
                    ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Pilih Tanggal
              </button>
              <button
                type="button"
                onClick={() => {
                  setDateFilterMode('bulan');
                  if (!selectedBulanMulai && availableMonths.length > 0) {
                    setSelectedBulanMulai(availableMonths[0]);
                  }
                }}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  dateFilterMode === 'bulan'
                    ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Per Bulan
              </button>
              <button
                type="button"
                onClick={() => setDateFilterMode('rentang')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  dateFilterMode === 'rentang'
                    ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Rentang Tanggal
              </button>
            </div>
          </div>

          {/* Dynamic Date Picker Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {dateFilterMode === 'tanggal' && (
              <>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={selectedTanggalMulai}
                    onChange={(e) => setSelectedTanggalMulai(e.target.value)}
                    className="h-9 px-3 text-xs font-mono font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  />
                  {selectedTanggalMulai && (
                    <span className="px-2 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300">
                      {formatTanggalDDMMYYYY(selectedTanggalMulai)}
                    </span>
                  )}
                </div>
                {jadwalPengambilanList.length > 0 && (
                  <select
                    value={selectedTanggalMulai}
                    onChange={(e) => setSelectedTanggalMulai(e.target.value)}
                    className="h-9 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  >
                    <option value="">-- Pilih Tgl Ada Pengambilan --</option>
                    {jadwalPengambilanList.map((item) => (
                      <option key={item.tanggal} value={item.tanggal}>
                        {formatTanggalIndo(item.tanggal)} ({item.count} pinjaman · {formatRupiah(item.totalPokok)})
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}

            {dateFilterMode === 'bulan' && (
              <>
                <input
                  type="month"
                  value={selectedBulanMulai}
                  onChange={(e) => setSelectedBulanMulai(e.target.value)}
                  className="h-9 px-3 text-xs font-mono font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                />
                {availableMonths.length > 0 && (
                  <select
                    value={selectedBulanMulai}
                    onChange={(e) => setSelectedBulanMulai(e.target.value)}
                    className="h-9 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  >
                    <option value="">-- Pilih Bulan Ada Pengambilan --</option>
                    {availableMonths.map((bln) => (
                      <option key={bln} value={bln}>
                        {formatBulanIndo(bln)}
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}

            {dateFilterMode === 'rentang' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 font-medium">Dari:</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9 px-2.5 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                />
                <span className="text-slate-500 font-medium">s/d:</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9 px-2.5 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                />
              </div>
            )}

            {isDateFilterActive && (
              <button
                type="button"
                onClick={resetDateFilter}
                className="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Clickable Summary Strip of Dates with Disbursements */}
        {jadwalPengambilanList.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tanggal yang ada pengambilan pinjaman ({jadwalPengambilanList.length} tanggal) — klik tanggal untuk melihat nasabah:
              </span>
              <button
                type="button"
                onClick={() => setShowJadwalPengambilan(!showJadwalPengambilan)}
                className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>{showJadwalPengambilan ? 'Sembunyikan' : 'Tampilkan'}</span>
                {showJadwalPengambilan ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {showJadwalPengambilan && (
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
                {jadwalPengambilanList.map((item) => {
                  const isSelected =
                    dateFilterMode === 'tanggal' && selectedTanggalMulai === item.tanggal;
                  const previewNames =
                    item.namaNasabah.length <= 2
                      ? item.namaNasabah.join(', ')
                      : `${item.namaNasabah.slice(0, 2).join(', ')} +${item.namaNasabah.length - 2}`;

                  return (
                    <button
                      key={item.tanggal}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          resetDateFilter();
                        } else {
                          setDateFilterMode('tanggal');
                          setSelectedTanggalMulai(item.tanggal);
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5 ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500/15 dark:bg-amber-950/50 ring-1 ring-amber-500'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-amber-400 dark:hover:border-amber-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isSelected
                              ? 'text-amber-900 dark:text-amber-200'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {formatTanggalIndo(item.tanggal)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                          {item.count} Nasabah
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                        {previewNames} · <strong className="font-mono-numbers">{formatRupiah(item.totalPokok)}</strong>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Active Date Filter Summary Banner */}
      {isDateFilterActive && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-amber-900 dark:text-amber-200">
            <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Pengambilan <strong>{activeDateFilterLabel}</strong>: ditemukan{' '}
              <strong>{filteredPinjaman.length} pinjaman</strong>
            </span>
            <span className="hidden sm:inline">·</span>
            <span>
              Total Pokok Cair: <strong className="font-mono-numbers">{formatRupiah(totalPokokFiltered)}</strong>
            </span>
            <span className="hidden sm:inline">·</span>
            <span>
              Total Tagihan (+20%): <strong className="font-mono-numbers">{formatRupiah(totalTagihanFiltered)}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={resetDateFilter}
            className="text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline self-start sm:self-auto cursor-pointer"
          >
            Tampilkan Semua Tanggal
          </button>
        </div>
      )}

      {/* 3. Loan Cards */}
      {filteredPinjaman.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center flex flex-col items-center gap-2">
          <CalendarDays className="w-8 h-8 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Tidak ada pengambilan pinjaman ditemukan
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
            {isDateFilterActive
              ? `Tidak ada nasabah yang melakukan pengambilan pinjaman pada ${activeDateFilterLabel}.`
              : 'Belum ada data pinjaman yang sesuai dengan pencarian atau filter status.'}
          </p>
          {isDateFilterActive && (
            <button
              type="button"
              onClick={resetDateFilter}
              className="mt-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Reset Filter Tanggal
            </button>
          )}
        </div>
      ) : groupByNasabah ? (
        <div className="flex flex-col gap-4">
          {groupedNasabahLoans.map((group) => {
            const { nasabah: nas, loans } = group;
            const isMulti = loans.length > 1;
            const isCollapsed = !!collapsedGroups[nas.id];

            const renderSingleCard = (pinj: Pinjaman, indexBadge?: string) => {
              const isLunas = pinj.status === 'lunas';
              const progressPercent = Math.min(
                100,
                Math.round((pinj.totalTerbayar / pinj.totalPinjaman) * 100)
              );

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
                        <div className="flex items-center gap-2 flex-wrap">
                          {indexBadge && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 dark:bg-slate-700 text-white text-[10px] font-bold">
                              {indexBadge}
                            </span>
                          )}
                          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                            {pinj.noPinjaman}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isLunas
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : pinj.status === 'macet'
                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {isLunas
                              ? pinj.lunasMaju
                                ? 'LUNAS MAJU'
                                : 'LUNAS'
                              : pinj.status === 'macet'
                              ? 'MACET / TERTUNDA'
                              : 'BERJALAN'}
                          </span>
                          {isLunas && pinj.lunasMaju && pinj.potonganLunasMaju ? (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                              Potongan {formatRupiah(pinj.potonganLunasMaju)}
                            </span>
                          ) : null}
                        </div>
                        {!isMulti && (
                          <>
                            <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                              {nas.nama}
                            </h2>
                            <span className="text-xs text-slate-500">
                              {nas.usaha} · {nas.alamat}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="text-right shrink-0">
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
                        <span>Cair: <strong className="font-mono text-slate-700 dark:text-slate-300">{formatTanggalDDMMYYYY(pinj.tanggalMulai)}</strong></span>
                      </span>
                      <span>·</span>
                      <span>Jatuh Tempo: <strong className="font-mono text-slate-700 dark:text-slate-300">{formatTanggalDDMMYYYY(pinj.tanggalJatuhTempo)}</strong></span>
                      {isLunas && pinj.tanggalLunas && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Lunas: <strong className="font-mono">{formatTanggalDDMMYYYY(pinj.tanggalLunas)}</strong>
                          </span>
                        </>
                      )}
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
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 dark:text-emerald-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          title="Lunas Maju / Pelunasan Dipercepat dengan opsi potongan bunga"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Lunas Maju</span>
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
            };

            if (!isMulti) {
              return renderSingleCard(loans[0]);
            }

            return (
              <div
                key={nas.id}
                className="rounded-2xl border-2 border-amber-300/80 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/15 p-4 sm:p-5 flex flex-col gap-4"
              >
                {/* Customer Group Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-amber-200/80 dark:border-amber-800/50">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-base shrink-0">
                      {nas.nama.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {nas.nama}
                        </h2>
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                          {loans.length} Pinjaman
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {nas.noAnggota}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {nas.usaha} · {nas.alamat}
                      </p>
                    </div>
                  </div>

                  {/* Combined Totals + Controls */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="grid grid-cols-3 gap-2 text-xs bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-amber-200/70 dark:border-amber-800/50">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Total Pokok</span>
                        <span className="font-mono-numbers font-bold text-slate-800 dark:text-slate-200">
                          {formatRupiah(group.totalPokok)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Kutip Gabungan</span>
                        <span className="font-mono-numbers font-extrabold text-amber-600 dark:text-amber-400">
                          {formatRupiah(group.totalKutipanHarian)}/hr
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Total Sisa</span>
                        <span className="font-mono-numbers font-extrabold text-rose-600 dark:text-rose-400">
                          {formatRupiah(group.totalSisa)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {onOpenPinjamanForNasabah && (
                        <button
                          type="button"
                          onClick={() => onOpenPinjamanForNasabah(nas.id)}
                          className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>+ Pinjaman Lagi</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleGroupExpand(nas.id)}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isCollapsed ? `Tampilkan (${loans.length})` : 'Ringkas'}</span>
                        {isCollapsed ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronUp className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Individual Loans inside Group */}
                {!isCollapsed && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {loans.map((pinj, idx) => renderSingleCard(pinj, `Pinjaman #${idx + 1}`))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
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
                            : pinj.status === 'macet'
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {isLunas
                          ? pinj.lunasMaju
                            ? 'LUNAS MAJU'
                            : 'LUNAS'
                          : pinj.status === 'macet'
                          ? 'MACET / TERTUNDA'
                          : 'BERJALAN'}
                      </span>
                      {isLunas && pinj.lunasMaju && pinj.potonganLunasMaju ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                          Potongan {formatRupiah(pinj.potonganLunasMaju)}
                        </span>
                      ) : null}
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
                    <span>Cair: <strong className="font-mono text-slate-700 dark:text-slate-300">{formatTanggalDDMMYYYY(pinj.tanggalMulai)}</strong></span>
                  </span>
                  <span>·</span>
                  <span>Jatuh Tempo: <strong className="font-mono text-slate-700 dark:text-slate-300">{formatTanggalDDMMYYYY(pinj.tanggalJatuhTempo)}</strong></span>
                  {isLunas && pinj.tanggalLunas && (
                    <>
                      <span>·</span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Lunas: <strong className="font-mono">{formatTanggalDDMMYYYY(pinj.tanggalLunas)}</strong>
                      </span>
                    </>
                  )}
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
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 dark:text-emerald-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                      title="Lunas Maju / Pelunasan Dipercepat dengan opsi potongan bunga"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Lunas Maju</span>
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
      )}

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
                      setTanggalMulai(getTodayLocalYMD());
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
                    const activeLoanCount = pinjamanList.filter(
                      (p) => p.nasabahId === nas.id && p.status !== 'lunas' && p.sisaTagihan > 0
                    ).length;
                    return (
                      <option key={nas.id} value={nas.id}>
                        {nas.nama} ({nas.noAnggota}) - {nas.usaha}{' '}
                        {activeLoanCount > 0 ? `[${activeLoanCount} Pinjaman Aktif]` : ''}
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
                    <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
                      {formatTanggalDDMMYYYY(tanggalMulai)}
                    </span>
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
                      onClick={() => setTanggalMulai(getTodayLocalYMD())}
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
                  Estimasi Jatuh Tempo: <strong className="font-mono">{formatTanggalDDMMYYYY(estimasiJatuhTempo)}</strong>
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

      {/* Modal Lunas Maju / Pelunasan Dipercepat */}
      {onLunasMaju ? (
        <ModalLunasMaju
          isOpen={!!pinjToLunas}
          onClose={() => setPinjToLunas(null)}
          pinjaman={pinjToLunas}
          nasabah={nasabahList.find((n) => n.id === pinjToLunas?.nasabahId) || null}
          todayDate={todayDate || getTodayLocalYMD()}
          onConfirmLunasMaju={onLunasMaju}
        />
      ) : (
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
      )}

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
