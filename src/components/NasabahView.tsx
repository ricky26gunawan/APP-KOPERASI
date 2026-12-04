import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Edit2,
  Trash2,
  Search,
  Phone,
  Store,
  MapPin,
  Calendar,
  AlertTriangle,
  FileText,
  X,
  CreditCard,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Nasabah, Pinjaman } from '../types/koperasi';
import { formatLocalYMD, formatRupiah, formatTanggalDDMMYYYY } from '../utils/koperasiStorage';
import { EditPinjamanModal } from './EditPinjamanModal';
import { ModalLunasMaju } from './ModalLunasMaju';

interface NasabahViewProps {
  nasabahList: Nasabah[];
  pinjamanList: Pinjaman[];
  onAddNasabah: (nasabah: Omit<Nasabah, 'id' | 'noAnggota' | 'tanggalGabung' | 'status'> & { tanggalGabung?: string }) => void;
  onEditNasabah: (nasabah: Nasabah) => void;
  onDeleteNasabah: (nasabahId: string) => void;
  onOpenPinjamanForNasabah: (nasabahId: string) => void;
  onEditPinjaman?: (updatedPinjaman: Pinjaman) => void;
  onLunasMaju?: (params: {
    pinjamanId: string;
    nominalBayar: number;
    potongan: number;
    tanggalLunas: string;
    catatan: string;
    lanjutPinjamanBaru: boolean;
  }) => void;
  todayDate?: string;
}

export const NasabahView: React.FC<NasabahViewProps> = ({
  nasabahList,
  pinjamanList,
  onAddNasabah,
  onEditNasabah,
  onDeleteNasabah,
  onOpenPinjamanForNasabah,
  onEditPinjaman,
  onLunasMaju,
  todayDate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [wilayahFilter, setWilayahFilter] = useState('semua');

  // Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingNasabah, setEditingNasabah] = useState<Nasabah | null>(null);

  // Form Fields
  const [nama, setNama] = useState('');
  const [nik, setNik] = useState('');
  const [telepon, setTelepon] = useState('');
  const [alamat, setAlamat] = useState('');
  const [usaha, setUsaha] = useState('');
  const [wilayah, setWilayah] = useState('');
  const [catatan, setCatatan] = useState('');
  const [tanggalGabung, setTanggalGabung] = useState(formatLocalYMD(new Date()));

  // Loan editing & Lunas Maju state
  const [pinjToEdit, setPinjToEdit] = useState<Pinjaman | null>(null);
  const [pinjToLunasMaju, setPinjToLunasMaju] = useState<{
    pinjaman: Pinjaman;
    nasabah: Nasabah;
  } | null>(null);

  // Delete Confirmation Modal
  const [nasabahToDelete, setNasabahToDelete] = useState<Nasabah | null>(null);

  // Detail Modal
  const [selectedDetailNasabah, setSelectedDetailNasabah] = useState<Nasabah | null>(null);

  const allWilayah = Array.from(new Set(nasabahList.map((n) => n.wilayah).filter(Boolean)));

  const handleOpenAdd = () => {
    setEditingNasabah(null);
    setNama('');
    setNik('');
    setTelepon('');
    setAlamat('');
    setUsaha('');
    setWilayah('');
    setCatatan('');
    setTanggalGabung(formatLocalYMD(new Date()));
    setIsFormOpen(true);
  };

  const handleOpenEdit = (nas: Nasabah) => {
    setEditingNasabah(nas);
    setNama(nas.nama);
    setNik(nas.nik);
    setTelepon(nas.telepon);
    setAlamat(nas.alamat);
    setUsaha(nas.usaha);
    setWilayah(nas.wilayah);
    setCatatan(nas.catatan || '');
    setTanggalGabung(nas.tanggalGabung || formatLocalYMD(new Date()));
    setIsFormOpen(true);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;

    if (editingNasabah) {
      onEditNasabah({
        ...editingNasabah,
        nama,
        nik,
        telepon,
        alamat,
        usaha,
        wilayah,
        catatan,
        tanggalGabung,
      });
    } else {
      onAddNasabah({
        nama,
        nik,
        telepon,
        alamat,
        usaha,
        wilayah,
        catatan,
        tanggalGabung,
      });
    }
    setIsFormOpen(false);
  };

  const filteredNasabah = nasabahList.filter((nas) => {
    const matchSearch =
      nas.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.usaha.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.alamat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.noAnggota.toLowerCase().includes(searchQuery.toLowerCase()) ||
      nas.telepon.includes(searchQuery);

    if (!matchSearch) return false;
    if (wilayahFilter !== 'semua' && nas.wilayah !== wilayahFilter) return false;
    return true;
  });

  return (
    <div className="w-full flex flex-col gap-6">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-500" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Data Anggota Nasabah
            </h1>
            <span className="text-xs text-slate-400 font-mono">({nasabahList.length} Orang)</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kelola data nasabah peminjam harian Koperasi PASARIBU
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Tambah Nasabah Baru</span>
        </button>
      </div>

      {/* 2. Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama nasabah, NIK, toko, no HP..."
            className="w-full h-10 pl-9 pr-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {allWilayah.length > 0 && (
          <select
            value={wilayahFilter}
            onChange={(e) => setWilayahFilter(e.target.value)}
            className="h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
          >
            <option value="semua">Semua Wilayah / Pasar</option>
            {allWilayah.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 3. Nasabah List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredNasabah.map((nas) => {
          const pinjamanNasabah = pinjamanList.filter((p) => p.nasabahId === nas.id);
          const pinjamanAktifList = pinjamanNasabah
            .filter((p) => p.status !== 'lunas' && p.sisaTagihan > 0)
            .sort((a, b) => b.tanggalMulai.localeCompare(a.tanggalMulai));
          const pinjamanAktifUtama = pinjamanAktifList[0];
          const totalKutipanGabungan = pinjamanAktifList.reduce((sum, p) => sum + p.angsuranPerHari, 0);
          const totalSisaGabungan = pinjamanAktifList.reduce((sum, p) => sum + p.sisaTagihan, 0);
          const totalPinjamanPernah = pinjamanNasabah.length;

          return (
            <div
              key={nas.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            >
              <div>
                {/* Header card */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-400 font-bold flex items-center justify-center text-sm">
                      {nas.nama.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        {nas.nama}
                      </h2>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {nas.noAnggota} · NIK: {nas.nik ? nas.nik.slice(0, 6) + '...' : '-'}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      pinjamanAktifList.length > 1
                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        : pinjamanAktifList.length === 1
                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {pinjamanAktifList.length > 0
                      ? `${pinjamanAktifList.length} Pinjaman Aktif`
                      : 'Tidak Ada Pinjaman'}
                  </span>
                </div>

                {/* Details */}
                <div className="py-3 flex flex-col gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {nas.usaha || '-'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{nas.alamat}</span>
                    {nas.wilayah && (
                      <span className="text-slate-400 shrink-0">({nas.wilayah})</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono">{nas.telepon}</span>
                  </div>

                  {/* Grouped Active Loans Banner */}
                  {pinjamanAktifList.length === 1 && pinjamanAktifUtama && (
                    <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 flex flex-col gap-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">Pinjaman Berjalan:</span>
                        <span className="font-mono-numbers font-bold text-slate-900 dark:text-white">
                          {formatRupiah(pinjamanAktifUtama.pokokPinjaman)} (+20% Bunga)
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">Pencairan Uang:</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {formatTanggalDDMMYYYY(pinjamanAktifUtama.tanggalMulai)} (Ke-{pinjamanAktifUtama.hariTerbayar}/{pinjamanAktifUtama.tenorHari} hr)
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">Kutipan Harian:</span>
                        <span className="font-mono-numbers font-bold text-amber-600 dark:text-amber-400">
                          {formatRupiah(pinjamanAktifUtama.angsuranPerHari)} / hari
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">Sisa Tagihan:</span>
                        <span className="font-mono-numbers font-semibold text-rose-600 dark:text-rose-400">
                          {formatRupiah(pinjamanAktifUtama.sisaTagihan)}
                        </span>
                      </div>
                    </div>
                  )}

                  {pinjamanAktifList.length > 1 && (
                    <div className="mt-2 p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 flex flex-col gap-2">
                      {/* Combined Total Header */}
                      <div className="flex items-center justify-between text-[11px] pb-1.5 border-b border-amber-200/70 dark:border-amber-800/60">
                        <div>
                          <span className="text-[10px] text-amber-800 dark:text-amber-300 font-bold block">
                            Total Gabungan ({pinjamanAktifList.length} Pinjaman)
                          </span>
                          <span className="font-mono-numbers font-extrabold text-amber-700 dark:text-amber-400">
                            Kutip: {formatRupiah(totalKutipanGabungan)}/hr
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-500 block">Total Sisa</span>
                          <span className="font-mono-numbers font-extrabold text-rose-600 dark:text-rose-400">
                            {formatRupiah(totalSisaGabungan)}
                          </span>
                        </div>
                      </div>

                      {/* Individual active loan items */}
                      <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                        {pinjamanAktifList.map((pinjItem, idx) => (
                          <div
                            key={pinjItem.id}
                            className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/70 flex flex-col gap-1 text-[11px]"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                #{idx + 1} · {pinjItem.noPinjaman}
                              </span>
                              <span className="font-mono text-[10px] text-slate-500">
                                Cair {formatTanggalDDMMYYYY(pinjItem.tanggalMulai)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono-numbers text-amber-600 dark:text-amber-400 font-bold">
                                {formatRupiah(pinjItem.angsuranPerHari)}/hr
                              </span>
                              <span className="font-mono-numbers text-rose-600 dark:text-rose-400 font-semibold">
                                Sisa {formatRupiah(pinjItem.sisaTagihan)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 pt-0.5">
                              <span className="text-[10px] text-slate-400">
                                Cicilan {pinjItem.hariTerbayar}/{pinjItem.tenorHari} hr
                              </span>
                              <div className="flex items-center gap-1">
                                {onLunasMaju && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPinjToLunasMaju({ pinjaman: pinjItem, nasabah: nas })
                                    }
                                    className="px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] cursor-pointer"
                                  >
                                    Lunas Maju
                                  </button>
                                )}
                                {onEditPinjaman && (
                                  <button
                                    type="button"
                                    onClick={() => setPinjToEdit(pinjItem)}
                                    className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[10px] cursor-pointer"
                                  >
                                    Atur
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1 text-xs flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedDetailNasabah(nas)}
                  className="px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors cursor-pointer"
                >
                  Riwayat ({totalPinjamanPernah})
                </button>

                <div className="flex items-center gap-1 ml-auto flex-wrap">
                  {pinjamanAktifList.length === 1 && pinjamanAktifUtama && onLunasMaju && (
                    <button
                      type="button"
                      onClick={() => setPinjToLunasMaju({ pinjaman: pinjamanAktifUtama, nasabah: nas })}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                      title="Lunas Maju / Pelunasan Dipercepat"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Lunas Maju</span>
                    </button>
                  )}
                  {pinjamanAktifList.length === 1 && pinjamanAktifUtama && onEditPinjaman && (
                    <button
                      type="button"
                      onClick={() => setPinjToEdit(pinjamanAktifUtama)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                      title="Sesuaikan tanggal pengambilan & riwayat angsuran manual"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Atur</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenPinjamanForNasabah(nas.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 font-bold transition-colors flex items-center gap-1 cursor-pointer"
                    title={pinjamanAktifList.length > 0 ? 'Tambah Pinjaman Baru lagi untuk nasabah ini' : 'Buka Pinjaman Baru'}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>{pinjamanAktifList.length > 0 ? '+ Pinjam' : 'Pinjam'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(nas)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Edit Data Nasabah"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setNasabahToDelete(nas)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    title="Hapus Nasabah"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Add / Edit Nasabah */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingNasabah ? 'Edit Data Nasabah' : 'Tambah Nasabah Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap Nasabah *
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Ibu Tiurma Pasaribu"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    NIK / No KTP
                  </label>
                  <input
                    type="text"
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    placeholder="16 Digit NIK"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    No Telepon / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    placeholder="08123456789"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Usaha / Dagangan
                  </label>
                  <input
                    type="text"
                    value={usaha}
                    onChange={(e) => setUsaha(e.target.value)}
                    placeholder="Contoh: Pedagang Sembako, Daging, Warung"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Wilayah / Pasar
                  </label>
                  <input
                    type="text"
                    value={wilayah}
                    onChange={(e) => setWilayah(e.target.value)}
                    placeholder="Contoh: Pasar Sentral, Pasar Pagi"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Alamat Lengkap / Nomor Kios / Lapak
                </label>
                <textarea
                  rows={2}
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Contoh: Kios Blok A No. 14, Pasar Sentral"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              {/* Tanggal Bergabung */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tanggal Bergabung / Terdaftar Sebagai Anggota *
                  </label>
                  <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
                    {formatTanggalDDMMYYYY(tanggalGabung)}
                  </span>
                </div>
                <input
                  type="date"
                  required
                  value={tanggalGabung}
                  onChange={(e) => setTanggalGabung(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Bisa dipilih tanggal lampau untuk memindahkan data nasabah lama yang tercatat manual di buku
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Karakter / Waktu Kunjungan (Opsional)
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Setor jam 9 pagi setelah bongkar sayur"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950"
                >
                  {editingNasabah ? 'Simpan Perubahan' : 'Daftarkan Nasabah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Nasabah */}
      {nasabahToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Hapus Nasabah?
                </h2>
                <span className="text-xs text-slate-500">
                  {nasabahToDelete.nama} ({nasabahToDelete.noAnggota})
                </span>
              </div>
            </div>

            {pinjamanList.some(
              (p) => p.nasabahId === nasabahToDelete.id && p.status !== 'lunas' && p.sisaTagihan > 0
            ) ? (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300">
                <strong>Peringatan Penting:</strong> Nasabah ini masih memiliki pinjaman yang belum lunas di lapangan! Jika dihapus, catatan pinjaman terkait juga akan dibersihkan.
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Apakah Anda yakin ingin menghapus nasabah ini dari database Koperasi PASARIBU? Tindakan ini tidak dapat dibatalkan.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setNasabahToDelete(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteNasabah(nasabahToDelete.id);
                  setNasabahToDelete(null);
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
              >
                Ya, Hapus Nasabah
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail & Riwayat Pinjaman Nasabah */}
      {selectedDetailNasabah && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Profil & Riwayat Pinjaman Nasabah
                </h2>
                <span className="text-xs text-slate-500">
                  {selectedDetailNasabah.nama} · {selectedDetailNasabah.noAnggota}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailNasabah(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">No WhatsApp</span>
                <span className="font-mono font-semibold">{selectedDetailNasabah.telepon}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Usaha</span>
                <span className="font-semibold">{selectedDetailNasabah.usaha}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Wilayah</span>
                <span className="font-semibold">{selectedDetailNasabah.wilayah}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Bergabung</span>
                <span className="font-mono">{formatTanggalDDMMYYYY(selectedDetailNasabah.tanggalGabung)}</span>
              </div>
            </div>

            {/* Riwayat Pinjaman */}
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
                Daftar Riwayat Pinjaman:
              </span>
              <div className="flex flex-col gap-2">
                {pinjamanList
                  .filter((p) => p.nasabahId === selectedDetailNasabah.id)
                  .map((pinj) => (
                    <div
                      key={pinj.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {pinj.noPinjaman}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              pinj.status === 'lunas'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : pinj.status === 'macet'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {pinj.status === 'lunas' && pinj.lunasMaju
                              ? 'LUNAS MAJU'
                              : pinj.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-slate-500 mt-1">
                          Pokok: {formatRupiah(pinj.pokokPinjaman)} (+20% = {formatRupiah(pinj.totalPinjaman)}) · Tenor {pinj.tenorHari} Hari
                        </div>
                        {pinj.lunasMaju && pinj.tanggalLunas && (
                          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                            Lunas Maju pada {formatTanggalDDMMYYYY(pinj.tanggalLunas)}
                            {pinj.potonganLunasMaju ? ` (Potongan ${formatRupiah(pinj.potonganLunasMaju)})` : ''}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <div className="text-left sm:text-right font-mono-numbers">
                          <div className="font-bold text-slate-900 dark:text-white">
                            Kutipan: {formatRupiah(pinj.angsuranPerHari)} / hr
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            Sisa: {formatRupiah(pinj.sisaTagihan)}
                          </div>
                        </div>

                        {pinj.status !== 'lunas' && pinj.sisaTagihan > 0 && onLunasMaju && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDetailNasabah(null);
                              setPinjToLunasMaju({
                                pinjaman: pinj,
                                nasabah: selectedDetailNasabah,
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Lunas Maju</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedDetailNasabah(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit / Penyesuaian Pinjaman Berjalan */}
      <EditPinjamanModal
        isOpen={!!pinjToEdit}
        onClose={() => setPinjToEdit(null)}
        pinjaman={pinjToEdit}
        nasabahName={nasabahList.find((n) => n.id === pinjToEdit?.nasabahId)?.nama || 'Nasabah'}
        onSave={(updated) => {
          if (onEditPinjaman) onEditPinjaman(updated);
        }}
      />

      {/* Modal Lunas Maju Per Nasabah */}
      {onLunasMaju && (
        <ModalLunasMaju
          isOpen={!!pinjToLunasMaju}
          onClose={() => setPinjToLunasMaju(null)}
          pinjaman={pinjToLunasMaju?.pinjaman || null}
          nasabah={pinjToLunasMaju?.nasabah || null}
          todayDate={todayDate || formatLocalYMD(new Date())}
          onConfirmLunasMaju={onLunasMaju}
        />
      )}
    </div>
  );
};
