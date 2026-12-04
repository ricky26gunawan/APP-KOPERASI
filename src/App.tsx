/**
 * Koperasi PASARIBU - Sistem Pinjaman & Kutipan Harian
 */

import { useState, useEffect, useCallback } from 'react';
import { KoperasiNavbar, KoperasiNavTab } from './components/KoperasiNavbar';
import { DashboardView } from './components/DashboardView';
import { CeklistHarianView } from './components/CeklistHarianView';
import { NasabahView } from './components/NasabahView';
import { PinjamanView } from './components/PinjamanView';
import { BukuKasView } from './components/BukuKasView';
import { TambahKasModal } from './components/TambahKasModal';
import {
  Nasabah,
  Pinjaman,
  KutipanHarian,
  TransaksiKas,
  StatusPinjaman,
} from './types/koperasi';
import {
  loadKoperasiData,
  saveKoperasiData,
  getInitialData,
  hitungJatuhTempo,
  hitungRincianPinjaman,
  formatRupiah,
  formatTanggalDDMMYYYY,
} from './utils/koperasiStorage';
import { playKeySound } from './utils/sound';

export default function App() {
  const [activeTab, setActiveTab] = useState<KoperasiNavTab>('dashboard');

  // Theme
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('pasaribu_theme');
    if (saved) return saved === 'dark';
    return false; // Default light clean modern enterprise feel
  });

  // Database State
  const [nasabahList, setNasabahList] = useState<Nasabah[]>([]);
  const [pinjamanList, setPinjamanList] = useState<Pinjaman[]>([]);
  const [kutipanList, setKutipanList] = useState<KutipanHarian[]>([]);
  const [transaksiKasList, setTransaksiKasList] = useState<TransaksiKas[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // Global modals
  const [isCreatePinjamanOpen, setIsCreatePinjamanOpen] = useState(false);
  const [isTambahKasOpen, setIsTambahKasOpen] = useState(false);
  const [preselectedNasabahId, setPreselectedNasabahId] = useState<string | null>(null);

  // Today Date (Local YYYY-MM-DD)
  const now = new Date();
  const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Theme sync
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('pasaribu_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('pasaribu_theme', 'light');
    }
  }, [isDark]);

  // Load initial data and run orphan-cleanup pass
  useEffect(() => {
    const data = loadKoperasiData();

    // Check if any loans belong to non-existent nasabah
    const validNasabahIds = new Set(data.nasabahList.map((n) => n.id));
    const validPinjaman = data.pinjamanList.filter((p) => validNasabahIds.has(p.nasabahId));
    const validPinjamanIds = new Set(validPinjaman.map((p) => p.id));

    // Check if any kutipan belong to non-existent loans or nasabah
    const validKutipan = data.kutipanList.filter(
      (k) => validNasabahIds.has(k.nasabahId) && validPinjamanIds.has(k.pinjamanId)
    );
    const validKutipanIds = new Set(validKutipan.map((k) => k.id));

    // Clean orphan cash transactions:
    // If a transaction is related to a loan or collection, ensure that loan/collection still exists!
    const validKas = data.transaksiKasList.filter((trx) => {
      if (trx.kategori === 'pencairan_pinjaman' && trx.referensiId) {
        if (!validPinjamanIds.has(trx.referensiId)) return false;
      }
      if (trx.kategori === 'kutipan_harian' && trx.referensiId) {
        if (!validKutipanIds.has(trx.referensiId) && !validPinjamanIds.has(trx.referensiId)) {
          return false;
        }
      }
      return true;
    });

    setNasabahList(data.nasabahList);
    setPinjamanList(validPinjaman);
    setKutipanList(validKutipan);
    setTransaksiKasList(validKas);
    setIsDataLoaded(true);
  }, []);

  // Save data on change
  useEffect(() => {
    if (!isDataLoaded) return;
    saveKoperasiData({
      nasabahList,
      pinjamanList,
      kutipanList,
      transaksiKasList,
    });
  }, [nasabahList, pinjamanList, kutipanList, transaksiKasList, isDataLoaded]);

  // 1. Nasabah Handlers
  const handleAddNasabah = useCallback(
    (data: Omit<Nasabah, 'id' | 'noAnggota' | 'tanggalGabung' | 'status'> & { tanggalGabung?: string }) => {
      playKeySound('action');
      const nextNum = nasabahList.length + 1;
      const noAnggota = `PSB-${String(nextNum).padStart(3, '0')}`;
      const newNasabah: Nasabah = {
        ...data,
        id: `nas-${Date.now()}`,
        noAnggota,
        tanggalGabung: data.tanggalGabung || todayDate,
        status: 'aktif',
      };
      setNasabahList((prev) => [newNasabah, ...prev]);
    },
    [nasabahList.length, todayDate]
  );

  const handleEditNasabah = useCallback((updated: Nasabah) => {
    playKeySound('action');
    setNasabahList((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  }, []);

  const handleDeleteNasabah = useCallback(
    (nasabahId: string) => {
      playKeySound('clear');
      const nasToDelete = nasabahList.find((n) => n.id === nasabahId);
      const loansToDelete = pinjamanList.filter((p) => p.nasabahId === nasabahId);
      const loanIdsToDelete = new Set(loansToDelete.map((p) => p.id));
      const loanNumbersToDelete = new Set(loansToDelete.map((p) => p.noPinjaman));

      const kutipanToDelete = kutipanList.filter((k) => k.nasabahId === nasabahId);
      const kutipanIdsToDelete = new Set(kutipanToDelete.map((k) => k.id));

      // 1. Remove Nasabah
      setNasabahList((prev) => prev.filter((n) => n.id !== nasabahId));

      // 2. Remove Loans
      setPinjamanList((prev) => prev.filter((p) => p.nasabahId !== nasabahId));

      // 3. Remove Daily Collections
      setKutipanList((prev) => prev.filter((k) => k.nasabahId !== nasabahId));

      // 4. CRITICAL: Remove all corresponding Cash Transactions!
      setTransaksiKasList((prev) =>
        prev.filter((trx) => {
          // If referensiId matches any loan or collection of this nasabah
          if (trx.referensiId) {
            if (loanIdsToDelete.has(trx.referensiId) || kutipanIdsToDelete.has(trx.referensiId)) {
              return false;
            }
          }
          // If description mentions the nasabah's name
          if (nasToDelete?.nama && trx.keterangan.toLowerCase().includes(nasToDelete.nama.toLowerCase())) {
            return false;
          }
          // If description mentions any of the loan numbers
          for (const noPinj of loanNumbersToDelete) {
            if (trx.keterangan.includes(noPinj)) return false;
          }
          return true;
        })
      );
    },
    [nasabahList, pinjamanList, kutipanList]
  );

  const handleDeletePinjaman = useCallback(
    (pinjamanId: string) => {
      playKeySound('clear');
      const pinjToDelete = pinjamanList.find((p) => p.id === pinjamanId);
      const kutipanToDelete = kutipanList.filter((k) => k.pinjamanId === pinjamanId);
      const kutipanIds = new Set(kutipanToDelete.map((k) => k.id));

      setPinjamanList((prev) => prev.filter((p) => p.id !== pinjamanId));
      setKutipanList((prev) => prev.filter((k) => k.pinjamanId !== pinjamanId));

      setTransaksiKasList((prev) =>
        prev.filter((trx) => {
          if (trx.referensiId === pinjamanId || (trx.referensiId && kutipanIds.has(trx.referensiId))) {
            return false;
          }
          if (pinjToDelete && trx.keterangan.includes(pinjToDelete.noPinjaman)) {
            return false;
          }
          return true;
        })
      );
    },
    [pinjamanList, kutipanList]
  );

  const handleDeleteTransaksiKas = useCallback((transaksiId: string) => {
    playKeySound('clear');
    setTransaksiKasList((prev) => prev.filter((t) => t.id !== transaksiId));
  }, []);

  const handleClearAllKas = useCallback(() => {
    playKeySound('clear');
    setTransaksiKasList([]);
    saveKoperasiData({
      nasabahList,
      pinjamanList,
      kutipanList,
      transaksiKasList: [],
    });
  }, [nasabahList, pinjamanList, kutipanList]);

  const handleClearAllData = useCallback(() => {
    playKeySound('clear');
    setNasabahList([]);
    setPinjamanList([]);
    setKutipanList([]);
    setTransaksiKasList([]);
    saveKoperasiData({
      nasabahList: [],
      pinjamanList: [],
      kutipanList: [],
      transaksiKasList: [],
    });
  }, []);

  // 2. Pinjaman Handlers (Bunga 20%, Tenor 30, 36, 40, Custom)
  const handleCreatePinjaman = useCallback(
    (data: {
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
    }) => {
      playKeySound('action');
      const rincian = hitungRincianPinjaman(data.pokokPinjaman, data.tenorHari, data.persenBunga);
      const jatuhTempo = hitungJatuhTempo(data.tanggalMulai, data.tenorHari);
      const maxNum = pinjamanList.reduce((max, p) => {
        const match = p.noPinjaman.match(/(\d+)$/);
        const num = match ? parseInt(match[1], 10) : 0;
        return Math.max(max, num);
      }, pinjamanList.length);
      const noPinjaman = `PINJ-2026-${String(maxNum + 1).padStart(3, '0')}`;

      const hariTerbayar = data.isSudahBerjalan ? Math.max(0, data.hariTerbayar || 0) : 0;
      const totalTerbayar = data.isSudahBerjalan
        ? (data.totalTerbayarManual !== undefined ? data.totalTerbayarManual : hariTerbayar * rincian.angsuranPerHari)
        : 0;
      const sisaTagihan = Math.max(0, rincian.totalPinjaman - totalTerbayar);
      const status: StatusPinjaman = sisaTagihan <= 0 ? 'lunas' : 'berjalan';

      const newPinjaman: Pinjaman = {
        id: `pinj-${Date.now()}`,
        noPinjaman,
        nasabahId: data.nasabahId,
        pokokPinjaman: data.pokokPinjaman,
        persenBunga: data.persenBunga,
        nominalBunga: rincian.nominalBunga,
        totalPinjaman: rincian.totalPinjaman,
        tenorHari: data.tenorHari,
        angsuranPerHari: rincian.angsuranPerHari,
        tanggalMulai: data.tanggalMulai,
        tanggalJatuhTempo: jatuhTempo,
        totalTerbayar,
        sisaTagihan,
        hariTerbayar,
        status,
        keterangan: data.keterangan,
      };

      // Add loan
      setPinjamanList((prev) => [newPinjaman, ...prev]);

      // Catat Kas Keluar jika diminta (default true untuk pinjaman baru, false untuk migrasi manual)
      if (data.catatKasKeluar !== false) {
        const nas = nasabahList.find((n) => n.id === data.nasabahId);
        const trxKeluar: TransaksiKas = {
          id: `kas-out-${Date.now()}`,
          tanggal: data.tanggalMulai,
          tipe: 'keluar',
          kategori: 'pencairan_pinjaman',
          nominal: data.pokokPinjaman,
          keterangan: `Pencairan Pinjaman ${nas?.nama || 'Nasabah'} (${noPinjaman})`,
          referensiId: newPinjaman.id,
        };
        setTransaksiKasList((prev) => [...prev, trxKeluar]);
      }
    },
    [pinjamanList, nasabahList]
  );

  const handleEditPinjaman = useCallback((updatedPinjaman: Pinjaman) => {
    playKeySound('action');
    setPinjamanList((prev) =>
      prev.map((p) => (p.id === updatedPinjaman.id ? updatedPinjaman : p))
    );

    // Sync cash ledger transaction if exists
    setTransaksiKasList((prev) =>
      prev.map((trx) => {
        if (trx.kategori === 'pencairan_pinjaman' && trx.referensiId === updatedPinjaman.id) {
          return {
            ...trx,
            tanggal: updatedPinjaman.tanggalMulai,
            nominal: updatedPinjaman.pokokPinjaman,
          };
        }
        return trx;
      })
    );
  }, []);

  const handlePelunasanPinjaman = useCallback(
    (pinjamanId: string) => {
      playKeySound('action');
      const pinj = pinjamanList.find((p) => p.id === pinjamanId);
      if (!pinj) return;

      const sisa = pinj.sisaTagihan;
      const nas = nasabahList.find((n) => n.id === pinj.nasabahId);

      // Update pinjaman ke lunas
      setPinjamanList((prev) =>
        prev.map((p) =>
          p.id === pinjamanId
            ? {
                ...p,
                totalTerbayar: p.totalPinjaman,
                sisaTagihan: 0,
                status: 'lunas',
                tanggalLunas: todayDate,
              }
            : p
        )
      );

      // Catat Kas Masuk Pelunasan
      const trxMasuk: TransaksiKas = {
        id: `kas-in-${Date.now()}`,
        tanggal: todayDate,
        tipe: 'masuk',
        kategori: 'kutipan_harian',
        nominal: sisa,
        keterangan: `Pelunasan Pinjaman ${nas?.nama || 'Nasabah'} (${pinj.noPinjaman})`,
        referensiId: pinjamanId,
      };
      setTransaksiKasList((prev) => [...prev, trxMasuk]);
    },
    [pinjamanList, nasabahList, todayDate]
  );

  const handleLunasMaju = useCallback(
    (params: {
      pinjamanId: string;
      nominalBayar: number;
      potongan: number;
      tanggalLunas: string;
      catatan: string;
      lanjutPinjamanBaru: boolean;
    }) => {
      playKeySound('action');
      const pinj = pinjamanList.find((p) => p.id === params.pinjamanId);
      if (!pinj) return;

      const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
      const tgl = params.tanggalLunas || todayDate;
      const keteranganParts: string[] = [];
      if (pinj.keterangan) keteranganParts.push(pinj.keterangan);
      const lunasMajuNote = [
        `Lunas Maju (${formatTanggalDDMMYYYY(tgl)})`,
        params.potongan > 0 ? `Potongan ${params.potongan.toLocaleString('id-ID')}` : '',
        params.catatan || '',
      ]
        .filter(Boolean)
        .join(' · ');
      keteranganParts.push(lunasMajuNote);

      // Update pinjaman ke status lunas (Lunas Maju)
      setPinjamanList((prev) =>
        prev.map((p) =>
          p.id === params.pinjamanId
            ? {
                ...p,
                totalTerbayar: p.totalTerbayar + params.nominalBayar,
                sisaTagihan: 0,
                status: 'lunas',
                lunasMaju: true,
                tanggalLunas: tgl,
                potonganLunasMaju: params.potongan,
                keterangan: keteranganParts.join(' | '),
              }
            : p
        )
      );

      if (params.nominalBayar > 0) {
        const kutId = `kut-lm-${Date.now()}`;
        const newKutipan: KutipanHarian = {
          id: kutId,
          pinjamanId: pinj.id,
          nasabahId: pinj.nasabahId,
          tanggal: tgl,
          status: 'lunas',
          nominalWajib: pinj.sisaTagihan,
          nominalBayar: params.nominalBayar,
          waktuInput: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          catatanPetugas: lunasMajuNote,
        };
        setKutipanList((prev) => [newKutipan, ...prev]);

        const trxMasuk: TransaksiKas = {
          id: `kas-lm-${Date.now()}`,
          tanggal: tgl,
          tipe: 'masuk',
          kategori: 'kutipan_harian',
          nominal: params.nominalBayar,
          keterangan: `Lunas Maju ${nas?.nama || 'Nasabah'} (${pinj.noPinjaman})${
            params.potongan > 0 ? ` [Potongan Rp ${params.potongan.toLocaleString('id-ID')}]` : ''
          }`,
          referensiId: kutId,
        };
        setTransaksiKasList((prev) => [...prev, trxMasuk]);
      }

      if (params.lanjutPinjamanBaru) {
        setPreselectedNasabahId(pinj.nasabahId);
        setIsCreatePinjamanOpen(true);
      }
    },
    [pinjamanList, nasabahList, todayDate]
  );

  // 3. Kutipan Harian Handlers (Ceklist, Bayar Lunas, Sebagian, Alasan Tidak Bayar)
  const handleBayarLunas = useCallback(
    (pinjamanId: string, nominal: number, targetDate?: string) => {
      playKeySound('action');
      const pinj = pinjamanList.find((p) => p.id === pinjamanId);
      if (!pinj) return;

      const tgl = targetDate || todayDate;
      const existingOnDate = kutipanList.find((k) => k.pinjamanId === pinjamanId && k.tanggal === tgl);
      const nas = nasabahList.find((n) => n.id === pinj.nasabahId);

      const newKutipan: KutipanHarian = {
        id: `kut-${Date.now()}`,
        pinjamanId,
        nasabahId: pinj.nasabahId,
        tanggal: tgl,
        status: 'lunas',
        nominalWajib: pinj.angsuranPerHari,
        nominalBayar: nominal,
        waktuInput: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        catatanPetugas: 'Setoran harian lunas',
      };

      // Replace if there was an entry on the same date, otherwise prepend
      setKutipanList((prev) => [
        newKutipan,
        ...prev.filter((k) => !(k.pinjamanId === pinjamanId && k.tanggal === tgl)),
      ]);

      // Update loan (adjusting for any previous payment on that same date)
      const prevPaidOnDate = existingOnDate ? existingOnDate.nominalBayar : 0;
      const prevDayCount = existingOnDate && existingOnDate.status === 'lunas' ? 1 : 0;
      const newTotalTerbayar = Math.max(0, pinj.totalTerbayar - prevPaidOnDate + nominal);
      const newSisaTagihan = Math.max(0, pinj.totalPinjaman - newTotalTerbayar);
      const newHariTerbayar = Math.max(0, pinj.hariTerbayar - prevDayCount + 1);
      const isLunas = newSisaTagihan <= 0;

      setPinjamanList((prev) =>
        prev.map((p) =>
          p.id === pinjamanId
            ? {
                ...p,
                totalTerbayar: newTotalTerbayar,
                sisaTagihan: newSisaTagihan,
                hariTerbayar: newHariTerbayar,
                status: isLunas ? 'lunas' : p.status === 'macet' ? 'macet' : 'berjalan',
              }
            : p
        )
      );

      // Record Kas Masuk (remove old kas entry for replaced kutipan if any)
      const trxMasuk: TransaksiKas = {
        id: `kas-in-${Date.now()}`,
        tanggal: tgl,
        tipe: 'masuk',
        kategori: 'kutipan_harian',
        nominal: nominal,
        keterangan: `Kutipan Harian ${nas?.nama || 'Nasabah'} (${pinj.noPinjaman})`,
        referensiId: newKutipan.id,
      };
      setTransaksiKasList((prev) => [
        ...(existingOnDate ? prev.filter((t) => t.referensiId !== existingOnDate.id) : prev),
        trxMasuk,
      ]);
    },
    [pinjamanList, nasabahList, kutipanList, todayDate]
  );

  const handleBayarSebagian = useCallback(
    (pinjamanId: string, nominal: number, catatan: string, targetDate?: string) => {
      playKeySound('action');
      const pinj = pinjamanList.find((p) => p.id === pinjamanId);
      if (!pinj) return;

      const tgl = targetDate || todayDate;
      const existingOnDate = kutipanList.find((k) => k.pinjamanId === pinjamanId && k.tanggal === tgl);
      const nas = nasabahList.find((n) => n.id === pinj.nasabahId);

      const newKutipan: KutipanHarian = {
        id: `kut-${Date.now()}`,
        pinjamanId,
        nasabahId: pinj.nasabahId,
        tanggal: tgl,
        status: 'sebagian',
        nominalWajib: pinj.angsuranPerHari,
        nominalBayar: nominal,
        waktuInput: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        catatanPetugas: catatan || 'Setoran sebagian',
      };

      setKutipanList((prev) => [
        newKutipan,
        ...prev.filter((k) => !(k.pinjamanId === pinjamanId && k.tanggal === tgl)),
      ]);

      // Update loan
      const prevPaidOnDate = existingOnDate ? existingOnDate.nominalBayar : 0;
      const prevDayCount = existingOnDate && existingOnDate.status === 'lunas' ? 1 : 0;
      const newTotalTerbayar = Math.max(0, pinj.totalTerbayar - prevPaidOnDate + nominal);
      const newSisaTagihan = Math.max(0, pinj.totalPinjaman - newTotalTerbayar);
      const newHariTerbayar = Math.max(0, pinj.hariTerbayar - prevDayCount);

      setPinjamanList((prev) =>
        prev.map((p) =>
          p.id === pinjamanId
            ? {
                ...p,
                totalTerbayar: newTotalTerbayar,
                sisaTagihan: newSisaTagihan,
                hariTerbayar: newHariTerbayar,
                status: newSisaTagihan <= 0 ? 'lunas' : p.status === 'macet' ? 'macet' : 'berjalan',
              }
            : p
        )
      );

      // Record Kas Masuk
      const trxMasuk: TransaksiKas = {
        id: `kas-in-${Date.now()}`,
        tanggal: tgl,
        tipe: 'masuk',
        kategori: 'kutipan_harian',
        nominal: nominal,
        keterangan: `Kutipan Sebagian ${nas?.nama || 'Nasabah'} (${pinj.noPinjaman})`,
        referensiId: newKutipan.id,
      };
      setTransaksiKasList((prev) => [
        ...(existingOnDate ? prev.filter((t) => t.referensiId !== existingOnDate.id) : prev),
        trxMasuk,
      ]);
    },
    [pinjamanList, nasabahList, kutipanList, todayDate]
  );

  const handleTidakBayar = useCallback(
    (pinjamanId: string, alasan: string, catatan: string, targetDate?: string) => {
      playKeySound('operator');
      const pinj = pinjamanList.find((p) => p.id === pinjamanId);
      if (!pinj) return;

      const tgl = targetDate || todayDate;
      const existingOnDate = kutipanList.find((k) => k.pinjamanId === pinjamanId && k.tanggal === tgl);

      const newKutipan: KutipanHarian = {
        id: `kut-${Date.now()}`,
        pinjamanId,
        nasabahId: pinj.nasabahId,
        tanggal: tgl,
        status: 'tidak_bayar',
        nominalWajib: pinj.angsuranPerHari,
        nominalBayar: 0,
        alasanTidakBayar: alasan,
        catatanPetugas: catatan,
        waktuInput: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setKutipanList((prev) => [
        newKutipan,
        ...prev.filter((k) => !(k.pinjamanId === pinjamanId && k.tanggal === tgl)),
      ]);

      // If previous entry on this date had payment, revert it
      if (existingOnDate && existingOnDate.nominalBayar > 0) {
        setPinjamanList((prev) =>
          prev.map((p) => {
            if (p.id === pinjamanId) {
              const newTotalTerbayar = Math.max(0, p.totalTerbayar - existingOnDate.nominalBayar);
              const newSisa = p.totalPinjaman - newTotalTerbayar;
              const newHariTerbayar = Math.max(
                0,
                p.hariTerbayar - (existingOnDate.status === 'lunas' ? 1 : 0)
              );
              return {
                ...p,
                totalTerbayar: newTotalTerbayar,
                sisaTagihan: newSisa,
                hariTerbayar: newHariTerbayar,
                status: 'berjalan',
              };
            }
            return p;
          })
        );
        setTransaksiKasList((prev) => prev.filter((t) => t.referensiId !== existingOnDate.id));
      }
    },
    [pinjamanList, kutipanList, todayDate]
  );

  const handleBayarLunasGroup = useCallback(
    (pinjamanIds: string[], targetDate?: string) => {
      if (pinjamanIds.length === 0) return;
      playKeySound('action');
      const tgl = targetDate || todayDate;
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const baseStamp = Date.now();
      const targetIdSet = new Set(pinjamanIds);

      const newKutipanEntries: KutipanHarian[] = [];
      const newKasEntries: TransaksiKas[] = [];
      const replacedKutipanIds = new Set<string>();
      const updatedLoanMap = new Map<string, Partial<Pinjaman>>();

      pinjamanIds.forEach((pinjamanId, idx) => {
        const pinj = pinjamanList.find((p) => p.id === pinjamanId);
        if (!pinj || pinj.status === 'lunas' || pinj.sisaTagihan <= 0) return;

        const existingOnDate = kutipanList.find(
          (k) => k.pinjamanId === pinjamanId && k.tanggal === tgl
        );
        if (existingOnDate) {
          replacedKutipanIds.add(existingOnDate.id);
        }

        const prevPaidOnDate = existingOnDate ? existingOnDate.nominalBayar : 0;
        const prevDayCount = existingOnDate && existingOnDate.status === 'lunas' ? 1 : 0;
        const maxCanPay = Math.max(0, pinj.totalPinjaman - (pinj.totalTerbayar - prevPaidOnDate));
        const nominal = Math.min(pinj.angsuranPerHari, maxCanPay);
        if (nominal <= 0) return;

        const nas = nasabahList.find((n) => n.id === pinj.nasabahId);
        const kutId = `kut-grp-${baseStamp}-${idx}`;

        newKutipanEntries.push({
          id: kutId,
          pinjamanId,
          nasabahId: pinj.nasabahId,
          tanggal: tgl,
          status: 'lunas',
          nominalWajib: pinj.angsuranPerHari,
          nominalBayar: nominal,
          waktuInput: nowTime,
          catatanPetugas: 'Setoran harian lunas (gabungan)',
        });

        const newTotalTerbayar = Math.max(0, pinj.totalTerbayar - prevPaidOnDate + nominal);
        const newSisaTagihan = Math.max(0, pinj.totalPinjaman - newTotalTerbayar);
        const newHariTerbayar = Math.max(0, pinj.hariTerbayar - prevDayCount + 1);
        const isLunas = newSisaTagihan <= 0;

        updatedLoanMap.set(pinjamanId, {
          totalTerbayar: newTotalTerbayar,
          sisaTagihan: newSisaTagihan,
          hariTerbayar: newHariTerbayar,
          status: isLunas ? 'lunas' : pinj.status === 'macet' ? 'macet' : 'berjalan',
        });

        newKasEntries.push({
          id: `kas-grp-${baseStamp}-${idx}`,
          tanggal: tgl,
          tipe: 'masuk',
          kategori: 'kutipan_harian',
          nominal,
          keterangan: `Kutipan Harian ${nas?.nama || 'Nasabah'} (${pinj.noPinjaman})`,
          referensiId: kutId,
        });
      });

      if (newKutipanEntries.length === 0) return;

      setKutipanList((prev) => [
        ...newKutipanEntries,
        ...prev.filter((k) => !(targetIdSet.has(k.pinjamanId) && k.tanggal === tgl)),
      ]);

      setPinjamanList((prev) =>
        prev.map((p) => {
          const patch = updatedLoanMap.get(p.id);
          return patch ? { ...p, ...patch } : p;
        })
      );

      setTransaksiKasList((prev) => [
        ...prev.filter((t) => !(t.referensiId && replacedKutipanIds.has(t.referensiId))),
        ...newKasEntries,
      ]);
    },
    [pinjamanList, nasabahList, kutipanList, todayDate]
  );

  const handleTidakBayarGroup = useCallback(
    (pinjamanIds: string[], alasan: string, catatan: string, targetDate?: string) => {
      if (pinjamanIds.length === 0) return;
      playKeySound('operator');
      const tgl = targetDate || todayDate;
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const baseStamp = Date.now();
      const targetIdSet = new Set(pinjamanIds);

      const newKutipanEntries: KutipanHarian[] = [];
      const revertedKasIds = new Set<string>();
      const updatedLoanMap = new Map<string, Partial<Pinjaman>>();

      pinjamanIds.forEach((pinjamanId, idx) => {
        const pinj = pinjamanList.find((p) => p.id === pinjamanId);
        if (!pinj) return;

        const existingOnDate = kutipanList.find(
          (k) => k.pinjamanId === pinjamanId && k.tanggal === tgl
        );

        newKutipanEntries.push({
          id: `kut-tbg-${baseStamp}-${idx}`,
          pinjamanId,
          nasabahId: pinj.nasabahId,
          tanggal: tgl,
          status: 'tidak_bayar',
          nominalWajib: pinj.angsuranPerHari,
          nominalBayar: 0,
          alasanTidakBayar: alasan,
          catatanPetugas: catatan,
          waktuInput: nowTime,
        });

        if (existingOnDate && existingOnDate.nominalBayar > 0) {
          revertedKasIds.add(existingOnDate.id);
          const newTotalTerbayar = Math.max(0, pinj.totalTerbayar - existingOnDate.nominalBayar);
          const newSisa = pinj.totalPinjaman - newTotalTerbayar;
          const newHariTerbayar = Math.max(
            0,
            pinj.hariTerbayar - (existingOnDate.status === 'lunas' ? 1 : 0)
          );
          updatedLoanMap.set(pinjamanId, {
            totalTerbayar: newTotalTerbayar,
            sisaTagihan: newSisa,
            hariTerbayar: newHariTerbayar,
            status: 'berjalan',
          });
        }
      });

      if (newKutipanEntries.length === 0) return;

      setKutipanList((prev) => [
        ...newKutipanEntries,
        ...prev.filter((k) => !(targetIdSet.has(k.pinjamanId) && k.tanggal === tgl)),
      ]);

      if (updatedLoanMap.size > 0) {
        setPinjamanList((prev) =>
          prev.map((p) => {
            const patch = updatedLoanMap.get(p.id);
            return patch ? { ...p, ...patch } : p;
          })
        );
      }

      if (revertedKasIds.size > 0) {
        setTransaksiKasList((prev) =>
          prev.filter((t) => !(t.referensiId && revertedKasIds.has(t.referensiId)))
        );
      }
    },
    [pinjamanList, kutipanList, todayDate]
  );

  const handleResetKutipan = useCallback(
    (kutipanId: string) => {
      playKeySound('clear');
      const kut = kutipanList.find((k) => k.id === kutipanId);
      if (!kut) return;

      // Revert pinjaman amount if was paid
      if (kut.nominalBayar > 0) {
        setPinjamanList((prev) =>
          prev.map((p) => {
            if (p.id === kut.pinjamanId) {
              const newTotalTerbayar = Math.max(0, p.totalTerbayar - kut.nominalBayar);
              const newSisa = p.totalPinjaman - newTotalTerbayar;
              const newHariTerbayar = Math.max(
                0,
                p.hariTerbayar - (kut.status === 'lunas' ? 1 : 0)
              );
              return {
                ...p,
                totalTerbayar: newTotalTerbayar,
                sisaTagihan: newSisa,
                hariTerbayar: newHariTerbayar,
                status: newSisa <= 0 ? 'lunas' : 'berjalan',
              };
            }
            return p;
          })
        );

        // Remove from kas
        setTransaksiKasList((prev) => prev.filter((t) => t.referensiId !== kut.id));
      }

      // Remove from kutipan list
      setKutipanList((prev) => prev.filter((k) => k.id !== kutipanId));
    },
    [kutipanList]
  );

  // 4. Buku Kas Handlers
  const handleAddTransaksiKas = useCallback((trx: Omit<TransaksiKas, 'id'>) => {
    playKeySound('action');
    const newTrx: TransaksiKas = {
      ...trx,
      id: `kas-manual-${Date.now()}`,
    };
    setTransaksiKasList((prev) => [...prev, newTrx]);
  }, []);

  // 5. Reset Data to initial
  const handleResetAllData = useCallback(() => {
    const initial = getInitialData();
    setNasabahList(initial.nasabahList);
    setPinjamanList(initial.pinjamanList);
    setKutipanList(initial.kutipanList);
    setTransaksiKasList(initial.transaksiKasList);
    saveKoperasiData(initial);
    playKeySound('action');
  }, []);

  // Calculate uang berjalan (all unpaid loans including overdue/macet)
  const pinjamanAktif = pinjamanList.filter((p) => p.status !== 'lunas' && p.sisaTagihan > 0);
  const uangSedangBerjalan = pinjamanAktif.reduce((acc, p) => acc + p.sisaTagihan, 0);

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors selection:bg-amber-500/20">
      {/* 1. Koperasi Top Navigation Bar */}
      <KoperasiNavbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        onToggleDark={() => setIsDark(!isDark)}
        onOpenPinjamanBaru={() => {
          setPreselectedNasabahId(null);
          setIsCreatePinjamanOpen(true);
        }}
        onResetData={handleResetAllData}
        onClearAllData={handleClearAllData}
        onOpenTambahKas={() => setIsTambahKasOpen(true)}
        uangBerjalan={uangSedangBerjalan}
      />

      {/* 2. Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            nasabahList={nasabahList}
            pinjamanList={pinjamanList}
            kutipanList={kutipanList}
            transaksiKasList={transaksiKasList}
            onNavigate={setActiveTab}
            onOpenPinjamanBaru={() => {
              setPreselectedNasabahId(null);
              setIsCreatePinjamanOpen(true);
            }}
            onOpenTambahKas={() => setIsTambahKasOpen(true)}
            todayDate={todayDate}
          />
        )}

        {activeTab === 'ceklist' && (
          <CeklistHarianView
            nasabahList={nasabahList}
            pinjamanList={pinjamanList}
            kutipanList={kutipanList}
            onBayarLunas={handleBayarLunas}
            onBayarLunasGroup={handleBayarLunasGroup}
            onBayarSebagian={handleBayarSebagian}
            onTidakBayar={handleTidakBayar}
            onTidakBayarGroup={handleTidakBayarGroup}
            onResetKutipan={handleResetKutipan}
            onLunasMaju={handleLunasMaju}
            todayDate={todayDate}
          />
        )}

        {activeTab === 'nasabah' && (
          <NasabahView
            nasabahList={nasabahList}
            pinjamanList={pinjamanList}
            onAddNasabah={handleAddNasabah}
            onEditNasabah={handleEditNasabah}
            onDeleteNasabah={handleDeleteNasabah}
            onOpenPinjamanForNasabah={(nasId) => {
              setPreselectedNasabahId(nasId);
              setIsCreatePinjamanOpen(true);
            }}
            onEditPinjaman={handleEditPinjaman}
            onLunasMaju={handleLunasMaju}
            todayDate={todayDate}
          />
        )}

        {activeTab === 'pinjaman' && (
          <PinjamanView
            nasabahList={nasabahList}
            pinjamanList={pinjamanList}
            onCreatePinjaman={handleCreatePinjaman}
            onEditPinjaman={handleEditPinjaman}
            onPelunasanPinjaman={handlePelunasanPinjaman}
            onLunasMaju={handleLunasMaju}
            onDeletePinjaman={handleDeletePinjaman}
            isCreateModalOpen={isCreatePinjamanOpen}
            onCloseCreateModal={() => setIsCreatePinjamanOpen(false)}
            onOpenCreateModal={() => {
              setPreselectedNasabahId(null);
              setIsCreatePinjamanOpen(true);
            }}
            onOpenPinjamanForNasabah={(nasId) => {
              setPreselectedNasabahId(nasId);
              setIsCreatePinjamanOpen(true);
            }}
            preselectedNasabahId={preselectedNasabahId}
            todayDate={todayDate}
          />
        )}

        {activeTab === 'buku_kas' && (
          <BukuKasView
            transaksiKasList={transaksiKasList}
            onAddTransaksiKas={handleAddTransaksiKas}
            onDeleteTransaksiKas={handleDeleteTransaksiKas}
            onClearAllKas={handleClearAllKas}
            uangSedangBerjalan={uangSedangBerjalan}
          />
        )}
      </main>

      {/* Pinjaman Baru Global Modal (Accessible anytime from Navbar or Action Buttons) */}
      {isCreatePinjamanOpen && activeTab !== 'pinjaman' && (
        <PinjamanView
          nasabahList={nasabahList}
          pinjamanList={pinjamanList}
          onCreatePinjaman={handleCreatePinjaman}
          onEditPinjaman={handleEditPinjaman}
          onPelunasanPinjaman={handlePelunasanPinjaman}
          onLunasMaju={handleLunasMaju}
          onDeletePinjaman={handleDeletePinjaman}
          isCreateModalOpen={isCreatePinjamanOpen}
          onCloseCreateModal={() => setIsCreatePinjamanOpen(false)}
          onOpenCreateModal={() => setIsCreatePinjamanOpen(true)}
          preselectedNasabahId={preselectedNasabahId}
          todayDate={todayDate}
        />
      )}

      {/* Global Tambah Kas Modal */}
      <TambahKasModal
        isOpen={isTambahKasOpen}
        onClose={() => setIsTambahKasOpen(false)}
        onAddTransaksiKas={handleAddTransaksiKas}
        saldoSaatIni={
          transaksiKasList.reduce((acc, t) => (t.tipe === 'masuk' ? acc + t.nominal : acc - t.nominal), 0)
        }
      />
    </div>
  );
}
