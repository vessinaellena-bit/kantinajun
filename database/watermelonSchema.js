/**
 * WatermelonDB Schema & Model Definition
 * Sistem Kantin Sekolah (School Canteen System)
 * 
 * Supports offline-first reactive sync with PostgreSQL / REST API backend
 */

import { appSchema, tableSchema } from '@nozbe/watermelondb';
import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, relation, children } from '@nozbe/watermelondb/decorators';

export const canteenAppSchema = appSchema({
  version: 1,
  tables: [
    // 1. Data Menu / Produk
    tableSchema({
      name: 'menus',
      columns: [
        { name: 'id_menu', type: 'string', isIndexed: true },
        { name: 'nama_menu', type: 'string' },
        { name: 'kategori', type: 'string', isIndexed: true },
        { name: 'harga', type: 'number' },
        { name: 'stok', type: 'number' },
        { name: 'status', type: 'string' }, // 'tersedia' | 'tidak'
        { name: 'deskripsi', type: 'string', isOptional: true },
        { name: 'gambar', type: 'string', isOptional: true },
        { name: 'id_supplier', type: 'string', isOptional: true, isIndexed: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // 2. Data Siswa / Pembeli
    tableSchema({
      name: 'siswas',
      columns: [
        { name: 'id_siswa', type: 'string', isIndexed: true },
        { name: 'nama', type: 'string' },
        { name: 'kelas', type: 'string' },
        { name: 'nomor_induk', type: 'string', isIndexed: true },
        { name: 'saldo', type: 'number' },
        { name: 'created_at', type: 'number' },
      ],
    }),

    // 3. Data Transaksi
    tableSchema({
      name: 'transaksis',
      columns: [
        { name: 'id_transaksi', type: 'string', isIndexed: true },
        { name: 'tanggal', type: 'number', isIndexed: true },
        { name: 'id_siswa', type: 'string', isIndexed: true, isOptional: true },
        { name: 'total_harga', type: 'number' },
        { name: 'metode_pembayaran', type: 'string' },
        { name: 'status_transaksi', type: 'string' },
        { name: 'kasir_nama', type: 'string' },
        { name: 'catatan', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
      ],
    }),

    // 4. Detail Transaksi
    tableSchema({
      name: 'detail_transaksis',
      columns: [
        { name: 'id_detail', type: 'string', isIndexed: true },
        { name: 'id_transaksi', type: 'string', isIndexed: true },
        { name: 'id_menu', type: 'string', isIndexed: true },
        { name: 'jumlah', type: 'number' },
        { name: 'harga_satuan', type: 'number' },
        { name: 'subtotal', type: 'number' },
      ],
    }),

    // 5. Data Stok (Mutasi Stok Log)
    tableSchema({
      name: 'stok_logs',
      columns: [
        { name: 'id_stok', type: 'string', isIndexed: true },
        { name: 'id_menu', type: 'string', isIndexed: true },
        { name: 'tanggal', type: 'number', isIndexed: true },
        { name: 'jenis', type: 'string' }, // 'masuk' | 'keluar'
        { name: 'jumlah', type: 'number' },
        { name: 'keterangan', type: 'string' },
        { name: 'id_supplier', type: 'string', isOptional: true },
      ],
    }),

    // 6. Data Pembayaran
    tableSchema({
      name: 'pembayarans',
      columns: [
        { name: 'id_pembayaran', type: 'string', isIndexed: true },
        { name: 'id_transaksi', type: 'string', isIndexed: true },
        { name: 'tanggal', type: 'number' },
        { name: 'jumlah_bayar', type: 'number' },
        { name: 'kembalian', type: 'number' },
        { name: 'metode', type: 'string' },
        { name: 'status', type: 'string' },
      ],
    }),

    // 7. Data Supplier
    tableSchema({
      name: 'suppliers',
      columns: [
        { name: 'id_supplier', type: 'string', isIndexed: true },
        { name: 'nama_supplier', type: 'string' },
        { name: 'kontak', type: 'string' },
        { name: 'alamat', type: 'string' },
      ],
    }),

    // 8. Rating / Feedback
    tableSchema({
      name: 'feedbacks',
      columns: [
        { name: 'id_feedback', type: 'string', isIndexed: true },
        { name: 'id_menu', type: 'string', isIndexed: true },
        { name: 'id_siswa', type: 'string', isIndexed: true },
        { name: 'rating', type: 'number' },
        { name: 'komentar', type: 'string' },
        { name: 'tanggal', type: 'number' },
      ],
    }),
  ],
});

// Model Classes
export class MenuModel extends Model {
  static table = 'menus';
  static associations = {
    detail_transaksis: { type: 'has_many', foreignKey: 'id_menu' },
    stok_logs: { type: 'has_many', foreignKey: 'id_menu' },
    feedbacks: { type: 'has_many', foreignKey: 'id_menu' },
    suppliers: { type: 'belongs_to', key: 'id_supplier' },
  };

  @field('id_menu') idMenu;
  @field('nama_menu') namaMenu;
  @field('kategori') kategori;
  @field('harga') harga;
  @field('stok') stok;
  @field('status') status;
  @field('deskripsi') deskripsi;
  @field('gambar') gambar;
  @field('id_supplier') idSupplier;
  @date('created_at') createdAt;
  @date('updated_at') updatedAt;
}

export class SiswaModel extends Model {
  static table = 'siswas';
  static associations = {
    transaksis: { type: 'has_many', foreignKey: 'id_siswa' },
    feedbacks: { type: 'has_many', foreignKey: 'id_siswa' },
  };

  @field('id_siswa') idSiswa;
  @field('nama') nama;
  @field('kelas') kelas;
  @field('nomor_induk') nomorInduk;
  @field('saldo') saldo;
}

export class TransaksiModel extends Model {
  static table = 'transaksis';
  static associations = {
    siswas: { type: 'belongs_to', key: 'id_siswa' },
    detail_transaksis: { type: 'has_many', foreignKey: 'id_transaksi' },
    pembayarans: { type: 'has_many', foreignKey: 'id_transaksi' },
  };

  @field('id_transaksi') idTransaksi;
  @date('tanggal') tanggal;
  @field('id_siswa') idSiswa;
  @field('total_harga') totalHarga;
  @field('metode_pembayaran') metodePembayaran;
  @field('status_transaksi') statusTransaksi;
  @field('kasir_nama') kasirNama;
  @field('catatan') catatan;
}

export class DetailTransaksiModel extends Model {
  static table = 'detail_transaksis';
  static associations = {
    transaksis: { type: 'belongs_to', key: 'id_transaksi' },
    menus: { type: 'belongs_to', key: 'id_menu' },
  };

  @field('id_detail') idDetail;
  @field('id_transaksi') idTransaksi;
  @field('id_menu') idMenu;
  @field('jumlah') jumlah;
  @field('harga_satuan') hargaSatuan;
  @field('subtotal') subtotal;
}

export class StokLogModel extends Model {
  static table = 'stok_logs';
  static associations = {
    menus: { type: 'belongs_to', key: 'id_menu' },
    suppliers: { type: 'belongs_to', key: 'id_supplier' },
  };

  @field('id_stok') idStok;
  @field('id_menu') idMenu;
  @date('tanggal') tanggal;
  @field('jenis') jenis;
  @field('jumlah') jumlah;
  @field('keterangan') keterangan;
  @field('id_supplier') idSupplier;
}

export class PembayaranModel extends Model {
  static table = 'pembayarans';
  static associations = {
    transaksis: { type: 'belongs_to', key: 'id_transaksi' },
  };

  @field('id_pembayaran') idPembayaran;
  @field('id_transaksi') idTransaksi;
  @date('tanggal') tanggal;
  @field('jumlah_bayar') jumlahBayar;
  @field('kembalian') kembalian;
  @field('metode') metode;
  @field('status') status;
}

export class SupplierModel extends Model {
  static table = 'suppliers';
  static associations = {
    menus: { type: 'has_many', foreignKey: 'id_supplier' },
    stok_logs: { type: 'has_many', foreignKey: 'id_supplier' },
  };

  @field('id_supplier') idSupplier;
  @field('nama_supplier') namaSupplier;
  @field('kontak') kontak;
  @field('alamat') alamat;
}

export class FeedbackModel extends Model {
  static table = 'feedbacks';
  static associations = {
    menus: { type: 'belongs_to', key: 'id_menu' },
    siswas: { type: 'belongs_to', key: 'id_siswa' },
  };

  @field('id_feedback') idFeedback;
  @field('id_menu') idMenu;
  @field('id_siswa') idSiswa;
  @field('rating') rating;
  @field('komentar') komentar;
  @date('tanggal') tanggal;
}
