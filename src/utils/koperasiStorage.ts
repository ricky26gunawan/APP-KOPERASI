/**
 * Storage and calculations for Koperasi PASARIBU
 */

import { Nasabah, Pinjaman, KutipanHarian, TransaksiKas } from '../types/koperasi';

const STORAGE_KEYS = {
  NASABAH: 'pasaribu_nasabah_v1',
  PINJAMAN: 'pasaribu_pinjaman_v1',
  KUTIPAN: 'pasaribu_kutipan_v1',
  KAS: 'pasaribu_kas_v1',
};

// Parse YYYY-MM-DD safely in local timezone
export function parseLocalYMD(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
}

// Format Date to internal YYYY-MM-DD in local timezone
export function formatLocalYMD(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

// Format YYYY-MM-DD (or ISO string) to DD/MM/YYYY for UI display
export function formatTanggalDDMMYYYY(dateStr?: string): string {
  if (!dateStr) return '-';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  if (!y || !m || !d) return dateStr;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

// Calculate Due Date based on starting date and tenor days
export function hitungJatuhTempo(tanggalMulai: string, tenorHari: number): string {
  if (!tanggalMulai) return tanggalMulai;
  const date = parseLocalYMD(tanggalMulai);
  if (isNaN(date.getTime())) return tanggalMulai;
  date.setDate(date.getDate() + tenorHari);
  return formatLocalYMD(date);
}

// Format Rupiah currency
export function formatRupiah(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return 'Rp 0';
  return 'Rp ' + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// Calculate loan breakdown with 20% interest
export function hitungRincianPinjaman(pokok: number, tenorHari: number, persenBunga: number = 20) {
  const nominalBunga = Math.round(pokok * (persenBunga / 100));
  const totalPinjaman = pokok + nominalBunga;
  const angsuranPerHari = tenorHari > 0 ? Math.ceil(totalPinjaman / tenorHari) : totalPinjaman;

  return {
    pokok,
    persenBunga,
    nominalBunga,
    totalPinjaman,
    tenorHari,
    angsuranPerHari,
  };
}

// Sample realistic initial data for Koperasi Pasaribu
export function getInitialData(): {
  nasabahList: Nasabah[];
  pinjamanList: Pinjaman[];
  kutipanList: KutipanHarian[];
  transaksiKasList: TransaksiKas[];
} {
  const today = new Date().toISOString().split('T')[0];

  const nasabahList: Nasabah[] = [
    {
      id: 'nas-1',
      noAnggota: 'PSB-001',
      nama: 'Ibu Tiurma Pasaribu',
      nik: '1201025508820001',
      telepon: '081264889123',
      alamat: 'Kios Blok A No. 14, Pasar Sentral',
      usaha: 'Grosir Sembako & Bumbu Dapur',
      wilayah: 'Pasar Sentral',
      tanggalGabung: '2026-01-10',
      status: 'aktif',
      catatan: 'Nasabah prioritas, pembayaran selalu lancar setiap pagi.',
    },
    {
      id: 'nas-2',
      noAnggota: 'PSB-002',
      nama: 'Pak Sahat Nababan',
      nik: '1201021203790004',
      telepon: '085277123984',
      alamat: 'Lapak Sayur No. 08, Pasar Pagi',
      usaha: 'Pedagang Sayur Mayur & Cabai',
      wilayah: 'Pasar Pagi',
      tanggalGabung: '2026-01-15',
      status: 'aktif',
      catatan: 'Biasa setor jam 10 siang setelah sayur laku.',
    },
    {
      id: 'nas-3',
      noAnggota: 'PSB-003',
      nama: 'Ibu Ratna Simanjuntak',
      nik: '1201026011850002',
      telepon: '081399824411',
      alamat: 'Los Daging No. 05, Pasar Sentral',
      usaha: 'Daging Segar & Ayam Potong',
      wilayah: 'Pasar Sentral',
      tanggalGabung: '2026-02-01',
      status: 'aktif',
      catatan: 'Pengambilan pinjaman ke-3, komitmen baik.',
    },
    {
      id: 'nas-4',
      noAnggota: 'PSB-004',
      nama: 'Pak Parlindungan Siregar',
      nik: '1201020407760003',
      telepon: '082165004312',
      alamat: 'Kios Elektronik & Pulsa No. 22, Jl. Merdeka',
      usaha: 'Konter Pulsa & Aksesoris',
      wilayah: 'Ruko Merdeka',
      tanggalGabung: '2026-02-10',
      status: 'aktif',
      catatan: 'Usaha stabil di pinggir jalan utama.',
    },
    {
      id: 'nas-5',
      noAnggota: 'PSB-005',
      nama: 'Ibu Rosdiana Situmorang',
      nik: '1201024805890005',
      telepon: '087890123456',
      alamat: 'Kantin No. 02, Terminal Kota',
      usaha: 'Warung Nasi & Kopi',
      wilayah: 'Terminal Kota',
      tanggalGabung: '2026-02-14',
      status: 'aktif',
      catatan: 'Buka jam 6 pagi sampai sore.',
    },
  ];

  // Pinjaman contoh (bunga 20%)
  // Nasabah 1: Pinjam 2.000.000 -> Total 2.400.000 tenor 30 hari -> 80.000/hari
  // Nasabah 2: Pinjam 1.000.000 -> Total 1.200.000 tenor 30 hari -> 40.000/hari
  // Nasabah 3: Pinjam 3.000.000 -> Total 3.600.000 tenor 36 hari -> 100.000/hari
  // Nasabah 4: Pinjam 1.000.000 -> Total 1.200.000 tenor 40 hari -> 30.000/hari
  // Nasabah 5: Pinjam 500.000 -> Total 600.000 tenor 25 hari (custom) -> 24.000/hari
  const pinjamanList: Pinjaman[] = [
    {
      id: 'pinj-1',
      noPinjaman: 'PINJ-2026-001',
      nasabahId: 'nas-1',
      pokokPinjaman: 2000000,
      persenBunga: 20,
      nominalBunga: 400000,
      totalPinjaman: 2400000,
      tenorHari: 30,
      angsuranPerHari: 80000,
      tanggalMulai: '2026-02-15',
      tanggalJatuhTempo: '2026-03-17',
      totalTerbayar: 1120000, // 14 hari terbayar
      sisaTagihan: 1280000,
      hariTerbayar: 14,
      status: 'berjalan',
      keterangan: 'Tambahan modal stok beras & minyak',
    },
    {
      id: 'pinj-2',
      noPinjaman: 'PINJ-2026-002',
      nasabahId: 'nas-2',
      pokokPinjaman: 1000000,
      persenBunga: 20,
      nominalBunga: 200000,
      totalPinjaman: 1200000,
      tenorHari: 30,
      angsuranPerHari: 40000,
      tanggalMulai: '2026-02-20',
      tanggalJatuhTempo: '2026-03-22',
      totalTerbayar: 400000, // 10 hari
      sisaTagihan: 800000,
      hariTerbayar: 10,
      status: 'berjalan',
      keterangan: 'Modal belanja cabai dari petani',
    },
    {
      id: 'pinj-3',
      noPinjaman: 'PINJ-2026-003',
      nasabahId: 'nas-3',
      pokokPinjaman: 3000000,
      persenBunga: 20,
      nominalBunga: 600000,
      totalPinjaman: 3600000,
      tenorHari: 36,
      angsuranPerHari: 100000,
      tanggalMulai: '2026-02-10',
      tanggalJatuhTempo: '2026-03-18',
      totalTerbayar: 1800000, // 18 hari
      sisaTagihan: 1800000,
      hariTerbayar: 18,
      status: 'berjalan',
      keterangan: 'Peningkatan stok daging jelang hari besar',
    },
    {
      id: 'pinj-4',
      noPinjaman: 'PINJ-2026-004',
      nasabahId: 'nas-4',
      pokokPinjaman: 1000000,
      persenBunga: 20,
      nominalBunga: 200000,
      totalPinjaman: 1200000,
      tenorHari: 40,
      angsuranPerHari: 30000,
      tanggalMulai: '2026-02-25',
      tanggalJatuhTempo: '2026-04-06',
      totalTerbayar: 150000, // 5 hari
      sisaTagihan: 1050000,
      hariTerbayar: 5,
      status: 'berjalan',
      keterangan: 'Stok voucher data & kartu perdana',
    },
    {
      id: 'pinj-5',
      noPinjaman: 'PINJ-2026-005',
      nasabahId: 'nas-5',
      pokokPinjaman: 500000,
      persenBunga: 20,
      nominalBunga: 100000,
      totalPinjaman: 600000,
      tenorHari: 25,
      angsuranPerHari: 24000,
      tanggalMulai: '2026-02-28',
      tanggalJatuhTempo: '2026-03-25',
      totalTerbayar: 72000, // 3 hari
      sisaTagihan: 528000,
      hariTerbayar: 3,
      status: 'berjalan',
      keterangan: 'Belanja bahan baku dapur kantin',
    },
  ];

  // Contoh riwayat kutipan harian
  const kutipanList: KutipanHarian[] = [
    {
      id: 'kut-1',
      pinjamanId: 'pinj-1',
      nasabahId: 'nas-1',
      tanggal: today,
      status: 'lunas',
      nominalWajib: 80000,
      nominalBayar: 80000,
      waktuInput: '08:30',
      catatanPetugas: 'Diterima tunai di kios',
    },
    {
      id: 'kut-2',
      pinjamanId: 'pinj-2',
      nasabahId: 'nas-2',
      tanggal: today,
      status: 'tidak_bayar',
      nominalWajib: 40000,
      nominalBayar: 0,
      alasanTidakBayar: 'Belum Ada Uang / Minta Tunda Besok',
      catatanPetugas: 'Pasar sepi pagi ini, janji dobel besok pagi.',
      waktuInput: '09:15',
    },
  ];

  // Contoh buku kas
  const transaksiKasList: TransaksiKas[] = [
    {
      id: 'kas-init',
      tanggal: '2026-01-01',
      tipe: 'masuk',
      kategori: 'modal_awal',
      nominal: 25000000,
      keterangan: 'Modal Awal Kas Koperasi PASARIBU',
    },
    {
      id: 'kas-out-1',
      tanggal: '2026-02-15',
      tipe: 'keluar',
      kategori: 'pencairan_pinjaman',
      nominal: 2000000,
      keterangan: 'Pencairan Pinjaman Ibu Tiurma Pasaribu (PINJ-2026-001)',
      referensiId: 'pinj-1',
    },
    {
      id: 'kas-out-2',
      tanggal: '2026-02-20',
      tipe: 'keluar',
      kategori: 'pencairan_pinjaman',
      nominal: 1000000,
      keterangan: 'Pencairan Pinjaman Pak Sahat Nababan (PINJ-2026-002)',
      referensiId: 'pinj-2',
    },
    {
      id: 'kas-in-today',
      tanggal: today,
      tipe: 'masuk',
      kategori: 'kutipan_harian',
      nominal: 80000,
      keterangan: 'Kutipan Harian Ibu Tiurma Pasaribu',
      referensiId: 'kut-1',
    },
  ];

  return { nasabahList, pinjamanList, kutipanList, transaksiKasList };
}

// Storage helpers
export function loadKoperasiData() {
  try {
    const rawNasabah = localStorage.getItem(STORAGE_KEYS.NASABAH);
    const rawPinjaman = localStorage.getItem(STORAGE_KEYS.PINJAMAN);
    const rawKutipan = localStorage.getItem(STORAGE_KEYS.KUTIPAN);
    const rawKas = localStorage.getItem(STORAGE_KEYS.KAS);

    if (!rawNasabah || !rawPinjaman) {
      // First time initialization
      const initial = getInitialData();
      saveKoperasiData(initial);
      return initial;
    }

    return {
      nasabahList: JSON.parse(rawNasabah) as Nasabah[],
      pinjamanList: JSON.parse(rawPinjaman) as Pinjaman[],
      kutipanList: rawKutipan ? (JSON.parse(rawKutipan) as KutipanHarian[]) : [],
      transaksiKasList: rawKas ? (JSON.parse(rawKas) as TransaksiKas[]) : [],
    };
  } catch (e) {
    console.error('Error loading koperasi data, resetting to initial', e);
    const initial = getInitialData();
    saveKoperasiData(initial);
    return initial;
  }
}

export function saveKoperasiData(data: {
  nasabahList: Nasabah[];
  pinjamanList: Pinjaman[];
  kutipanList: KutipanHarian[];
  transaksiKasList: TransaksiKas[];
}) {
  try {
    localStorage.setItem(STORAGE_KEYS.NASABAH, JSON.stringify(data.nasabahList));
    localStorage.setItem(STORAGE_KEYS.PINJAMAN, JSON.stringify(data.pinjamanList));
    localStorage.setItem(STORAGE_KEYS.KUTIPAN, JSON.stringify(data.kutipanList));
    localStorage.setItem(STORAGE_KEYS.KAS, JSON.stringify(data.transaksiKasList));
  } catch (e) {
    console.error('Error saving data to localStorage', e);
  }
}
