-- ==========================================================
-- SISTEM KANTIN SEKOLAH (SCHOOL CANTEEN SYSTEM)
-- PostgreSQL Database Schema (DDL)
-- ==========================================================

-- Pastikan UUID extension aktif jika diperlukan
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABEL SUPPLIER (Pemasok Bahan & Produk Kantin)
CREATE TABLE IF NOT EXISTS supplier (
    id_supplier VARCHAR(36) PRIMARY KEY,
    nama_supplier VARCHAR(150) NOT NULL,
    kontak VARCHAR(50) NOT NULL,
    alamat TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. TABEL MENU / PRODUK (Data Makanan, Minuman, Snack)
CREATE TABLE IF NOT EXISTS menu (
    id_menu VARCHAR(36) PRIMARY KEY,
    nama_menu VARCHAR(150) NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    subkategori VARCHAR(50) NOT NULL DEFAULT 'Lainnya',
    harga NUMERIC(12, 2) NOT NULL CHECK (harga >= 0),
    stok INT NOT NULL DEFAULT 0 CHECK (stok >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'tidak')),
    deskripsi TEXT,
    gambar VARCHAR(255),
    id_supplier VARCHAR(36) REFERENCES supplier(id_supplier) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABEL SISWA / PEMBELI (Data Pelanggan Kantin Sekolah)
CREATE TABLE IF NOT EXISTS siswa (
    id_siswa VARCHAR(36) PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    kelas VARCHAR(50) NOT NULL,
    nomor_induk VARCHAR(30) UNIQUE NOT NULL, -- NIS atau NISN
    saldo NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (saldo >= 0),
    pin VARCHAR(10) DEFAULT '123456',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABEL TRANSAKSI (Data Transaksi Utama Kasir)
CREATE TABLE IF NOT EXISTS transaksi (
    id_transaksi VARCHAR(50) PRIMARY KEY,
    tanggal TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    id_siswa VARCHAR(36) REFERENCES siswa(id_siswa) ON DELETE SET NULL,
    total_harga NUMERIC(12, 2) NOT NULL CHECK (total_harga >= 0),
    metode_pembayaran VARCHAR(30) NOT NULL CHECK (metode_pembayaran IN ('Tunai', 'QRIS', 'Saldo Siswa', 'Transfer')),
    status_transaksi VARCHAR(20) NOT NULL DEFAULT 'selesai' CHECK (status_transaksi IN ('selesai', 'dibatalkan', 'pending')),
    kasir_nama VARCHAR(100) DEFAULT 'Kasir Utama',
    catatan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. TABEL DETAIL TRANSAKSI (Rincian Item yang Dibeli)
CREATE TABLE IF NOT EXISTS detail_transaksi (
    id_detail VARCHAR(36) PRIMARY KEY,
    id_transaksi VARCHAR(50) NOT NULL REFERENCES transaksi(id_transaksi) ON DELETE CASCADE,
    id_menu VARCHAR(36) NOT NULL REFERENCES menu(id_menu) ON DELETE RESTRICT,
    jumlah INT NOT NULL CHECK (jumlah > 0),
    harga_satuan NUMERIC(12, 2) NOT NULL CHECK (harga_satuan >= 0),
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)
);

-- 6. TABEL PEMBAYARAN (Catatan Detail Pembayaran & Status Finansial)
CREATE TABLE IF NOT EXISTS pembayaran (
    id_pembayaran VARCHAR(50) PRIMARY KEY,
    id_transaksi VARCHAR(50) NOT NULL REFERENCES transaksi(id_transaksi) ON DELETE CASCADE,
    tanggal TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    jumlah_bayar NUMERIC(12, 2) NOT NULL CHECK (jumlah_bayar >= 0),
    kembalian NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (kembalian >= 0),
    metode VARCHAR(30) NOT NULL CHECK (metode IN ('Tunai', 'QRIS', 'Saldo Siswa', 'Transfer')),
    status VARCHAR(20) NOT NULL DEFAULT 'lunas' CHECK (status IN ('lunas', 'pending', 'gagal'))
);

-- 7. TABEL MUTASI STOK / DATA STOK (Kartu Stok Masuk & Keluar)
CREATE TABLE IF NOT EXISTS stok_log (
    id_stok VARCHAR(36) PRIMARY KEY,
    id_menu VARCHAR(36) NOT NULL REFERENCES menu(id_menu) ON DELETE CASCADE,
    tanggal TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    jenis VARCHAR(10) NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
    jumlah INT NOT NULL CHECK (jumlah > 0),
    keterangan VARCHAR(255) NOT NULL,
    id_supplier VARCHAR(36) REFERENCES supplier(id_supplier) ON DELETE SET NULL
);

-- 8. TABEL RATING & FEEDBACK (Ulasan & Rating Siswa terhadap Menu)
CREATE TABLE IF NOT EXISTS feedback (
    id_feedback VARCHAR(36) PRIMARY KEY,
    id_menu VARCHAR(36) NOT NULL REFERENCES menu(id_menu) ON DELETE CASCADE,
    id_siswa VARCHAR(36) REFERENCES siswa(id_siswa) ON DELETE SET NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    komentar TEXT,
    tanggal TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- INDEXES UNTUK PERFORMA QUERY CEPAT
CREATE INDEX IF NOT EXISTS idx_menu_kategori ON menu(kategori);
CREATE INDEX IF NOT EXISTS idx_transaksi_tanggal ON transaksi(tanggal);
CREATE INDEX IF NOT EXISTS idx_transaksi_siswa ON transaksi(id_siswa);
CREATE INDEX IF NOT EXISTS idx_detail_transaksi ON detail_transaksi(id_transaksi);
CREATE INDEX IF NOT EXISTS idx_stok_menu ON stok_log(id_menu);
CREATE INDEX IF NOT EXISTS idx_feedback_menu ON feedback(id_menu);

-- TRIGGER UNTUK UPDATE OTOMATIS STOK KETIKA MUTASI MASUK/KELUAR
CREATE OR REPLACE FUNCTION update_menu_stock()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.jenis = 'masuk' THEN
        UPDATE menu 
        SET stok = stok + NEW.jumlah,
            status = 'tersedia',
            updated_at = CURRENT_TIMESTAMP
        WHERE id_menu = NEW.id_menu;
    ELSIF NEW.jenis = 'keluar' THEN
        UPDATE menu 
        SET stok = GREATEST(0, stok - NEW.jumlah),
            status = CASE WHEN (stok - NEW.jumlah) <= 0 THEN 'tidak' ELSE 'tersedia' END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id_menu = NEW.id_menu;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_mutasi_stok ON stok_log;
CREATE TRIGGER trigger_mutasi_stok
AFTER INSERT ON stok_log
FOR EACH ROW
EXECUTE FUNCTION update_menu_stock();
