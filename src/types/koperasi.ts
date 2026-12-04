/**
 * Types definition for Koperasi PASARIBU
 */

export type StatusPinjaman = 'berjalan' | 'lunas' | 'macet';
export type StatusKutipan = 'lunas' | 'sebagian' | 'tidak_bayar' | 'libur';

export const ALASAN_TIDAK_BAYAR_OPTIONS = [
  'Kios / Toko Tutup',
  'Belum Ada Uang / Minta Tunda Besok',
  'Sedang Keluar Kota / Luar Daerah',
  'Sakit / Mengalami Musibah',
  'Penjualan Sepi / Minta Keringanan',
  'Alasan Lainnya',
] as const;

export type AlasanTidakBayar = (typeof ALASAN_TIDAK_BAYAR_OPTIONS)[number];

export interface Nasabah {
  id: string;
  noAnggota: string;
  nama: string;
  nik: string;
  telepon: string;
  alamat: string;
  usaha: string;
  wilayah: string;
  tanggalGabung: string;
  status: 'aktif' | 'nonaktif';
  catatan?: string;
}

export interface Pinjaman {
  id: string;
  noPinjaman: string;
  nasabahId: string;
  pokokPinjaman: number;
  persenBunga: number; // default: 20%
  nominalBunga: number;
  totalPinjaman: number;
  tenorHari: number; // 30, 36, 40 atau custom
  angsuranPerHari: number;
  tanggalMulai: string;
  tanggalJatuhTempo: string;
  totalTerbayar: number;
  sisaTagihan: number;
  hariTerbayar: number;
  status: StatusPinjaman;
  keterangan?: string;
  lunasMaju?: boolean;
  tanggalLunas?: string;
  potonganLunasMaju?: number;
}

export interface KutipanHarian {
  id: string;
  pinjamanId: string;
  nasabahId: string;
  tanggal: string; // YYYY-MM-DD
  status: StatusKutipan;
  nominalWajib: number;
  nominalBayar: number;
  alasanTidakBayar?: string;
  catatanPetugas?: string;
  waktuInput: string;
}

export interface TransaksiKas {
  id: string;
  tanggal: string;
  tipe: 'masuk' | 'keluar';
  kategori: 'kutipan_harian' | 'pencairan_pinjaman' | 'modal_awal' | 'biaya_operasional' | 'lainnya';
  nominal: number;
  keterangan: string;
  referensiId?: string;
}
