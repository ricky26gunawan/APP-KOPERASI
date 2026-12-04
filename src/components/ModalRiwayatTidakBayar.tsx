import React, { useState, useMemo } from 'react';
import {
  X,
  Calendar,
  XCircle,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  MessageCircle,
  ListChecks,
  CalendarDays,
} from 'lucide-react';
import { Nasabah, Pinjaman, KutipanHarian } from '../types/koperasi';
import { formatRupiah, formatTanggalDDMMYYYY } from '../utils/koperasiStorage';

interface ModalRiwayatTidakBayarProps {
  isOpen: boolean;
  onClose: () => void;
  nasabah: Nasabah | null;
  pinjaman: Pinjaman | null;
  kutipanList: KutipanHarian[];
  todayDate: string;
  initialMonth?: string; // YYYY-MM
  onSelectDateAction: (pinjaman: Pinjaman, nasabah: Nasabah, dateStr: string) => void;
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

export const ModalRiwayatTidakBayar: React.FC<ModalRiwayatTidakBayarProps> = ({
  isOpen,
  onClose,
  nasabah,
  pinjaman,
  kutipanList,
  todayDate,
  initialMonth,
  onSelectDateAction,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'daftar_macet' | 'kalender'>('daftar_macet');
  const [viewMonth, setViewMonth] = useState<string>(initialMonth || todayDate.slice(0, 7));

  React.useEffect(() => {
    if (isOpen) {
      setViewMonth(initialMonth || todayDate.slice(0, 7));
    }
  }, [isOpen, initialMonth, todayDate]);

  const pinjamanKutipan = useMemo(() => {
    if (!pinjaman) return [];
    return kutipanList
      .filter((k) => k.pinjamanId === pinjaman.id)
      .slice()
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [kutipanList, pinjaman]);

  if (!isOpen || !nasabah || !pinjaman) return null;

  const tidakBayarList = pinjamanKutipan.filter((k) => k.status === 'tidak_bayar');
  const bayarList = pinjamanKutipan.filter((k) => k.status === 'lunas' || k.status === 'sebagian');

  const hariKalenderBerjalan = diffDays(pinjaman.tanggalMulai, todayDate) + 1;
  const bulanKe = Math.max(1, Math.ceil(hariKalenderBerjalan / 30));
  const isMolor = hariKalenderBerjalan > pinjaman.tenorHari;

  // Month Calendar Builder
  const [yearNum, monthNum] = viewMonth.split('-').map(Number);
  const firstDayOfMonth = new Date(yearNum, monthNum - 1, 1);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  // Convert JS Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

  const monthTitle = firstDayOfMonth.toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const dt = new Date(yearNum, monthNum - 1 + delta, 1);
    setViewMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const tidakBayarBulanIni = tidakBayarList.filter((k) => k.tanggal.startsWith(viewMonth));

  const handleWhatsAppFollowUp = () => {
    let cleanPhone = nasabah.telepon.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }

    const daftarTgl = tidakBayarList
      .slice(0, 10)
      .map((k) => {
        return `• ${formatTanggalDDMMYYYY(k.tanggal)} (${k.alasanTidakBayar || 'Tidak bayar'})`;
      })
      .join('\n');

    const msg =
      `*KOPERASI PASARIBU*\n_Informasi Riwayat Angsuran & Tagihan_\n\n` +
      `Yth. Bpk/Ibu *${nasabah.nama}* (${nasabah.usaha})\n` +
      `No. Pinjaman: ${pinjaman.noPinjaman}\n` +
      `Sisa Tagihan Saat Ini: *${formatRupiah(pinjaman.sisaTagihan)}*\n` +
      `Angsuran Harian: ${formatRupiah(pinjaman.angsuranPerHari)}\n\n` +
      (tidakBayarList.length > 0
        ? `Catatan tanggal belum setor (${tidakBayarList.length} hari):\n${daftarTgl}\n\n`
        : '') +
      `Mohon kerjasamanya untuk kelancaran setoran hari ini. Terima kasih.`;

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center font-black text-base shrink-0">
              {nasabah.nama.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                  {nasabah.nama}
                </h2>
                <span className="text-xs font-mono text-slate-400">{nasabah.noAnggota}</span>
                {isMolor && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                    Molor · Bulan ke-{bulanKe} ({hariKalenderBerjalan} hr kalender)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {nasabah.usaha} · {nasabah.alamat} · Cair: <strong className="font-mono">{formatTanggalDDMMYYYY(pinjaman.tanggalMulai)}</strong> (Target {pinjaman.tenorHari} hr)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleWhatsAppFollowUp}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer"
              title="Kirim rekap tanggal belum setor ke WhatsApp nasabah"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Kirim Rekap WA</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 sm:px-6 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50">
            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase block">
              Total Tidak Bayar
            </span>
            <span className="text-lg font-black text-rose-600 dark:text-rose-400 font-mono-numbers">
              {tidakBayarList.length} Tanggal
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase block">
              Sudah Setor
            </span>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono-numbers">
              {pinjaman.hariTerbayar} / {pinjaman.tenorHari} Hr
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">
              Sisa Tagihan
            </span>
            <span className="text-base font-black text-slate-900 dark:text-white font-mono-numbers">
              {formatRupiah(pinjaman.sisaTagihan)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50">
            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase block">
              Umur Pinjaman
            </span>
            <span className="text-base font-black text-amber-700 dark:text-amber-300 font-mono-numbers">
              {hariKalenderBerjalan} Hr (Bln ke-{bulanKe})
            </span>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveSubTab('daftar_macet')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeSubTab === 'daftar_macet'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5 text-rose-500" />
              <span>Daftar Tanggal Tidak Bayar ({tidakBayarList.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('kalender')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeSubTab === 'kalender'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 text-amber-500" />
              <span>Kalender Per Bulan</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-400">
            Tetap berjalan lintas bulan sampai sisa tagihan Rp 0
          </span>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {activeSubTab === 'daftar_macet' ? (
            <div className="flex flex-col gap-4">
              {tidakBayarList.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
                  <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500 opacity-70" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Belum Ada Catatan Tidak Bayar
                  </p>
                  <p className="text-xs mt-1">
                    Nasabah ini belum memiliki riwayat tidak bayar di ceklist harian.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>Semua Tanggal Tidak Bayar (Lintas Bulan):</span>
                    <span className="text-[11px] font-normal text-slate-400">
                      Klik tanggal untuk mengubah/mencatat pembayaran susulan
                    </span>
                  </div>

                  {tidakBayarList.map((kut, idx) => {
                    const weekdayName = parseYMD(kut.tanggal).toLocaleDateString('id-ID', {
                      weekday: 'long',
                    });

                    return (
                      <div
                        key={kut.id}
                        className="p-3.5 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-bold text-xs flex items-center justify-center shrink-0">
                            #{tidakBayarList.length - idx}
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                              <span className="font-mono">{formatTanggalDDMMYYYY(kut.tanggal)}</span>
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400">
                                {weekdayName}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-rose-700 dark:text-rose-300 mt-1 flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Alasan: {kut.alasanTidakBayar || 'Tidak ada keterangan'}</span>
                            </div>
                            {kut.catatanPetugas && (
                              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 italic">
                                Catatan: &ldquo;{kut.catatanPetugas}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectDateAction(pinjaman, nasabah, kut.tanggal)}
                          className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0 transition-colors cursor-pointer"
                        >
                          Input / Ubah Tanggal Ini
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Ringkasan Riwayat Pembayaran Masuk juga ditampilkan di bawah untuk pembanding */}
              {bayarList.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-2">
                    Riwayat Setoran Masuk ({bayarList.length} tanggal):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {bayarList.slice(0, 20).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onSelectDateAction(pinjaman, nasabah, b.tanggal)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          b.status === 'lunas'
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                        }`}
                        title={`Klik untuk melihat detail ${formatTanggalDDMMYYYY(b.tanggal)}`}
                      >
                        {formatTanggalDDMMYYYY(b.tanggal)} ({formatRupiah(b.nominalBayar)})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Month Switcher */}
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="text-center">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center justify-center gap-1.5">
                    <Calendar className="w-4 h-4 text-amber-500" />
                    <span>{monthTitle}</span>
                  </div>
                  <span className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                    {tidakBayarBulanIni.length}x tidak bayar di bulan ini
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* 7-column Calendar Grid */}
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((dayName) => (
                  <div
                    key={dayName}
                    className="py-1.5 text-[11px] font-bold text-slate-400 uppercase"
                  >
                    {dayName}
                  </div>
                ))}

                {Array.from({ length: startOffset }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-16 rounded-xl bg-slate-50/40 dark:bg-slate-800/20" />
                ))}

                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const cellDate = formatYMD(new Date(yearNum, monthNum - 1, day));
                  const kut = pinjamanKutipan.find((k) => k.tanggal === cellDate);
                  const isBeforeLoan = cellDate < pinjaman.tanggalMulai;
                  const isToday = cellDate === todayDate;

                  return (
                    <button
                      key={cellDate}
                      type="button"
                      disabled={isBeforeLoan}
                      onClick={() => onSelectDateAction(pinjaman, nasabah, cellDate)}
                      className={`h-16 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                        isBeforeLoan
                          ? 'bg-slate-50/50 dark:bg-slate-900/30 border-slate-100 dark:border-slate-800/50 opacity-40 cursor-not-allowed'
                          : kut?.status === 'lunas'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 hover:brightness-95 cursor-pointer'
                          : kut?.status === 'sebagian'
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 hover:brightness-95 cursor-pointer'
                          : kut?.status === 'tidak_bayar'
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 hover:brightness-95 cursor-pointer'
                          : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-amber-400 cursor-pointer'
                      } ${isToday ? 'ring-2 ring-amber-500' : ''}`}
                      title={
                        kut
                          ? kut.status === 'tidak_bayar'
                            ? `Tidak Bayar: ${kut.alasanTidakBayar}`
                            : `${kut.status.toUpperCase()} (${formatRupiah(kut.nominalBayar)})`
                          : isBeforeLoan
                          ? 'Sebelum tanggal pengambilan pinjaman'
                          : 'Klik untuk catat setoran atau tidak bayar'
                      }
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-xs font-bold ${
                            isToday
                              ? 'text-amber-600 dark:text-amber-400'
                              : kut?.status === 'tidak_bayar'
                              ? 'text-rose-700 dark:text-rose-300'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {day}
                        </span>
                        {kut?.status === 'lunas' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        {kut?.status === 'sebagian' && (
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                        )}
                        {kut?.status === 'tidak_bayar' && (
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        )}
                      </div>

                      <div className="text-[9px] leading-tight truncate w-full font-semibold">
                        {kut?.status === 'lunas' && (
                          <span className="text-emerald-700 dark:text-emerald-300 font-mono">
                            {formatRupiah(kut.nominalBayar).replace('Rp ', '')}
                          </span>
                        )}
                        {kut?.status === 'sebagian' && (
                          <span className="text-amber-700 dark:text-amber-300 font-mono">
                            {formatRupiah(kut.nominalBayar).replace('Rp ', '')}
                          </span>
                        )}
                        {kut?.status === 'tidak_bayar' && (
                          <span className="text-rose-600 dark:text-rose-400">
                            {kut.alasanTidakBayar || 'Macet'}
                          </span>
                        )}
                        {!kut && !isBeforeLoan && (
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 flex-wrap text-[11px] text-slate-500 pt-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400 inline-block" />
                  Lunas
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-amber-100 border border-amber-400 inline-block" />
                  Sebagian
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-rose-100 border border-rose-400 inline-block" />
                  Tidak Bayar (Klik untuk lihat alasan)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-white border border-slate-300 inline-block ring-1 ring-amber-500" />
                  Hari Ini
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
