-- ==========================================================
-- SISTEM KANTIN SEKOLAH (SCHOOL CANTEEN SYSTEM)
-- SQL Schema & Initial Seed Data untuk Supabase (PostgreSQL Cloud)
-- ==========================================================
-- Cara Penggunaan di Supabase:
-- 1. Buka dashboard Supabase Anda di https://supabase.com/dashboard
-- 2. Pilih Project Anda -> Buka menu "SQL Editor" di bilah kiri
-- 3. Klik "New query", salin dan tempel SELURUH skrip ini, lalu klik "RUN"
-- ==========================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABEL SUPPLIER (Pemasok Bahan & Produk Kantin)
CREATE TABLE IF NOT EXISTS supplier (
    id_supplier VARCHAR(36) PRIMARY KEY,
    nama_supplier VARCHAR(150) NOT NULL,
    kontak VARCHAR(50) NOT NULL,
    alamat TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABEL MENU / PRODUK (Data Makanan, Minuman, Snack)
CREATE TABLE IF NOT EXISTS menu (
    id_menu VARCHAR(36) PRIMARY KEY,
    nama_menu VARCHAR(150) NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    subkategori VARCHAR(50) NOT NULL DEFAULT 'Lainnya',
    harga NUMERIC(12, 2) NOT NULL CHECK (harga >= 0),
    stok INT NOT NULL DEFAULT 0 CHECK (stok >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'tidak')),
    deskripsi TEXT,
    gambar TEXT,
    id_supplier VARCHAR(36) REFERENCES supplier(id_supplier) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migration Helper (Jika tabel menu sudah ada sebelumnya)
ALTER TABLE menu ADD COLUMN IF NOT EXISTS subkategori VARCHAR(50) DEFAULT 'Lainnya';

-- 4. TABEL SISWA / PEMBELI (Data Pelanggan Kantin Sekolah)
CREATE TABLE IF NOT EXISTS siswa (
    id_siswa VARCHAR(36) PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    kelas VARCHAR(50) NOT NULL,
    nomor_induk VARCHAR(30) UNIQUE NOT NULL,
    saldo NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (saldo >= 0),
    pin VARCHAR(10) DEFAULT '123456',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABEL TRANSAKSI (Data Transaksi Utama Kasir)
CREATE TABLE IF NOT EXISTS transaksi (
    id_transaksi VARCHAR(50) PRIMARY KEY,
    tanggal TIMESTAMPTZ DEFAULT NOW(),
    id_siswa VARCHAR(36) REFERENCES siswa(id_siswa) ON DELETE SET NULL,
    total_harga NUMERIC(12, 2) NOT NULL CHECK (total_harga >= 0),
    metode_pembayaran VARCHAR(30) NOT NULL CHECK (metode_pembayaran IN ('Tunai', 'QRIS', 'Saldo Siswa', 'Transfer')),
    status_transaksi VARCHAR(20) NOT NULL DEFAULT 'selesai' CHECK (status_transaksi IN ('selesai', 'dibatalkan', 'pending')),
    kasir_nama VARCHAR(100) DEFAULT 'Kasir Utama',
    catatan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABEL DETAIL TRANSAKSI (Rincian Item yang Dibeli)
CREATE TABLE IF NOT EXISTS detail_transaksi (
    id_detail VARCHAR(36) PRIMARY KEY,
    id_transaksi VARCHAR(50) NOT NULL REFERENCES transaksi(id_transaksi) ON DELETE CASCADE,
    id_menu VARCHAR(36) NOT NULL REFERENCES menu(id_menu) ON DELETE RESTRICT,
    nama_menu VARCHAR(150),
    jumlah INT NOT NULL CHECK (jumlah > 0),
    harga_satuan NUMERIC(12, 2) NOT NULL CHECK (harga_satuan >= 0),
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)
);

-- 7. TABEL PEMBAYARAN (Catatan Detail Pembayaran & Status Finansial)
CREATE TABLE IF NOT EXISTS pembayaran (
    id_pembayaran VARCHAR(50) PRIMARY KEY,
    id_transaksi VARCHAR(50) NOT NULL REFERENCES transaksi(id_transaksi) ON DELETE CASCADE,
    tanggal TIMESTAMPTZ DEFAULT NOW(),
    jumlah_bayar NUMERIC(12, 2) NOT NULL CHECK (jumlah_bayar >= 0),
    kembalian NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (kembalian >= 0),
    metode VARCHAR(30) NOT NULL CHECK (metode IN ('Tunai', 'QRIS', 'Saldo Siswa', 'Transfer')),
    status VARCHAR(20) NOT NULL DEFAULT 'lunas' CHECK (status IN ('lunas', 'pending', 'gagal'))
);

-- 8. TABEL MUTASI STOK (Kartu Stok Masuk & Keluar)
CREATE TABLE IF NOT EXISTS stok_log (
    id_stok VARCHAR(36) PRIMARY KEY,
    id_menu VARCHAR(36) NOT NULL REFERENCES menu(id_menu) ON DELETE CASCADE,
    tanggal TIMESTAMPTZ DEFAULT NOW(),
    jenis VARCHAR(10) NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
    jumlah INT NOT NULL CHECK (jumlah > 0),
    keterangan VARCHAR(255) NOT NULL,
    id_supplier VARCHAR(36) REFERENCES supplier(id_supplier) ON DELETE SET NULL
);

-- 9. TABEL RATING & FEEDBACK (Ulasan & Rating Siswa terhadap Menu)
CREATE TABLE IF NOT EXISTS feedback (
    id_feedback VARCHAR(36) PRIMARY KEY,
    id_menu VARCHAR(36) NOT NULL REFERENCES menu(id_menu) ON DELETE CASCADE,
    id_siswa VARCHAR(36) REFERENCES siswa(id_siswa) ON DELETE SET NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    komentar TEXT,
    tanggal TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================================
-- INDEXES UNTUK PERFORMA QUERY
-- ==========================================================
CREATE INDEX IF NOT EXISTS idx_menu_kategori ON menu(kategori);
CREATE INDEX IF NOT EXISTS idx_transaksi_tanggal ON transaksi(tanggal);
CREATE INDEX IF NOT EXISTS idx_transaksi_siswa ON transaksi(id_siswa);
CREATE INDEX IF NOT EXISTS idx_detail_transaksi ON detail_transaksi(id_transaksi);
CREATE INDEX IF NOT EXISTS idx_stok_menu ON stok_log(id_menu);
CREATE INDEX IF NOT EXISTS idx_feedback_menu ON feedback(id_menu);

-- ==========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Memberikan akses penuh untuk koneksi web (Anon Key)
-- ==========================================================
ALTER TABLE supplier ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE siswa ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE detail_transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE pembayaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE stok_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any to avoid duplication errors
DROP POLICY IF EXISTS "Public Full Access supplier" ON supplier;
DROP POLICY IF EXISTS "Public Full Access menu" ON menu;
DROP POLICY IF EXISTS "Public Full Access siswa" ON siswa;
DROP POLICY IF EXISTS "Public Full Access transaksi" ON transaksi;
DROP POLICY IF EXISTS "Public Full Access detail_transaksi" ON detail_transaksi;
DROP POLICY IF EXISTS "Public Full Access pembayaran" ON pembayaran;
DROP POLICY IF EXISTS "Public Full Access stok_log" ON stok_log;
DROP POLICY IF EXISTS "Public Full Access feedback" ON feedback;

-- Create permissive policies
CREATE POLICY "Public Full Access supplier" ON supplier FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Full Access menu" ON menu FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Full Access siswa" ON siswa FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Full Access transaksi" ON transaksi FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Full Access detail_transaksi" ON detail_transaksi FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Full Access pembayaran" ON pembayaran FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Full Access stok_log" ON stok_log FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Full Access feedback" ON feedback FOR ALL USING (true) WITH CHECK (true);

-- ==========================================================
-- REALTIME REPLICATION (Supabase Realtime Sync)
-- ==========================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'menu'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE menu;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'siswa'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE siswa;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'transaksi'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE transaksi;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'detail_transaksi'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE detail_transaksi;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'stok_log'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE stok_log;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'pembayaran'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE pembayaran;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'supplier'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE supplier;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'feedback'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE feedback;
    END IF;
END $$;

-- ==========================================================
-- SEED DATA AWAL (INITIAL REAL SEEDING)
-- ==========================================================

-- 1. Suppliers
INSERT INTO supplier (id_supplier, nama_supplier, kontak, alamat) VALUES
('SUP-001', 'CV Berkah Pangan Nusantara', '0812-3456-7890', 'Jl. Pendidikan No. 45, Jakarta Selatan'),
('SUP-002', 'Toko Segar Jaya Makmur', '0857-1122-3344', 'Pasar Induk Kramat Jati Blok B No. 12'),
('SUP-003', 'Distributor Minuman Sehat Mandiri', '0878-9988-7766', 'Komp. Ruko Harapan No. 8, Depok')
ON CONFLICT (id_supplier) DO NOTHING;

-- 2. Menus
INSERT INTO menu (id_menu, nama_menu, kategori, subkategori, harga, stok, status, deskripsi, gambar, id_supplier) VALUES
-- Makanan Berat
('MNU-001', 'Nasi Goreng Spesial Kantin', 'Makanan Berat', 'Nasi & Lauk', 15000, 35, 'tersedia', 'Nasi goreng lezat dengan telur mata sapi, suwiran ayam, timun, dan kerupuk gurih.', 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-002', 'Ayam Geprek Sambal Bawang + Nasi', 'Makanan Berat', 'Ayam & Daging', 18000, 28, 'tersedia', 'Ayam krispi renyah digeprek dengan sambal bawang pedas nampol lengkap dengan nasi putih hangat.', 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-003', 'Mie Goreng Telur Sosis', 'Makanan Berat', 'Mie & Olahan', 12000, 20, 'tersedia', 'Mie goreng spesial bertabur potongan sosis, sayuran sawi hijau, dan telur dadar iris.', 'https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-004', 'Soto Ayam Lamongan + Nasi', 'Makanan Berat', 'Soto & Kuah', 16000, 15, 'tersedia', 'Kuah soto kuning segar beraroma rempah khas dengan koya gurih, bihun, dan suwiran ayam.', 'https://images.unsplash.com/photo-1572656631137-7935297eff55?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-005', 'Bakso Sapi Kuah Hangat', 'Makanan Berat', 'Soto & Kuah', 15000, 25, 'tersedia', 'Bakso sapi asli kenyal dengan bihun, tahu bakso, kuah kaldu sapi gurih dan taburan bawang goreng.', 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=600&q=80', 'SUP-001'),

-- Makanan Ringan / Snack
('MNU-006', 'Risol Mayo Keju Lumer (Isi 2)', 'Makanan Ringan', 'Gorengan', 8000, 30, 'tersedia', 'Kulit risol renyah berbalut tepung panir dengan isian smoked beef, telur, dan keju mayonaise lumer.', 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-007', 'Tahu Bakso Goreng Krispi (Isi 3)', 'Makanan Ringan', 'Gorengan', 7000, 22, 'tersedia', 'Tahu goreng isi adonan bakso sapi gurih disajikan dengan cabai rawit hijau segar.', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-008', 'Kentang Goreng French Fries', 'Makanan Ringan', 'Keripik & Gurih', 10000, 25, 'tersedia', 'Kentang goreng renyah bumbu tabur BBQ gurih disajikan dengan saus sambal dan tomat.', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-009', 'Roti Bakar Coklat Keju Lumer', 'Makanan Ringan', 'Roti & Pastry', 10000, 18, 'tersedia', 'Roti bakar empuk dengan olesan mentega harum, meses cokelat belgia dan parutan keju tebal.', 'https://images.unsplash.com/photo-1584776296944-ab6fb57b0bdd?auto=format&fit=crop&w=600&q=80', 'SUP-002'),
('MNU-010', 'Pisang Bakar Coklat Keju', 'Makanan Ringan', 'Camilan Manis', 9000, 14, 'tersedia', 'Pisang kepok manis dibakar harum dengan taburan keju cheddar parut dan susu cokelat.', 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=600&q=80', 'SUP-002'),

-- Minuman (Susu, Kopi, Air Putih, Teh, Jus)
('MNU-011', 'Ultra Milk Cokelat 200ml', 'Minuman', 'Susu', 6000, 40, 'tersedia', 'Susu UHT segar rasa cokelat kaya kalsium dan vitamin untuk energi siswa.', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-012', 'Susu Kental Manis Es Segar', 'Minuman', 'Susu', 5000, 30, 'tersedia', 'Es susu manis segar pelepas dahaga dengan es batu kristal higienis.', 'https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-013', 'Es Kopi Susu Gula Aren', 'Minuman', 'Kopi', 10000, 25, 'tersedia', 'Perpaduan espresso robusta, susu segar, dan sirup gula aren asli yang legit.', 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-014', 'Kopi Hitam Mantap (Hot/Ice)', 'Minuman', 'Kopi', 5000, 30, 'tersedia', 'Kopi hitam aroma wangi khas Nusantara, bisa disajikan panas atau dingin.', 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-015', 'Air Mineral Botol 600ml Dingin', 'Minuman', 'Air Putih', 4000, 80, 'tersedia', 'Air mineral pegunungan alami kemasan botol higienis dan dingin.', 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-016', 'Air Mineral Gelas Sejuk', 'Minuman', 'Air Putih', 1000, 100, 'tersedia', 'Air mineral cup 240ml praktis untuk teman makan hemat.', 'https://images.unsplash.com/photo-1559839914-17aae19cec71?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-017', 'Es Teh Manis Segar', 'Minuman', 'Teh', 4000, 60, 'tersedia', 'Teh melati seduh dingin dengan gula tebu asli dan es batu kristal higienis.', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-018', 'Lemon Tea Dingin Segar', 'Minuman', 'Teh', 7000, 35, 'tersedia', 'Seduhan teh segar dengan perasan lemon asli kaya antioksidan dan kesegaran.', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-019', 'Jus Alpukat Kental Cokelat', 'Minuman', 'Jus & Buah', 10000, 18, 'tersedia', 'Jus buah alpukat mentega pilihan dengan siraman kental manis cokelat legit.', 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=600&q=80', 'SUP-002'),
('MNU-020', 'Es Jeruk Peras Alami', 'Minuman', 'Jus & Buah', 6000, 25, 'tersedia', 'Jeruk peras murni kaya vitamin C dengan sensasi asam manis menyegarkan dahaga.', 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80', 'SUP-002'),

-- Paket Hemat
('MNU-021', 'Paket Hemat 1 (Nasgor + Es Teh)', 'Paket Hemat', 'Paket Hemat Pelajar', 17000, 25, 'tersedia', 'Kombinasi hemat favorit pelajar: 1 Porsi Nasi Goreng Spesial + 1 Gelas Es Teh Manis dingin.', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-022', 'Paket Kenyang Juara (Geprek + Jus)', 'Paket Hemat', 'Paket Kenyang', 25000, 14, 'tersedia', 'Paket komplit bertenaga: 1 Ayam Geprek Sambal Bawang komplit Nasi + 1 Jus Alpukat Kental Cokelat.', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-023', 'Paket Santai (Risol + Es Susu)', 'Paket Hemat', 'Paket Snack & Drink', 12000, 20, 'tersedia', 'Camilan pas istirahat: 1 Porsi Risol Mayo Keju Lumer + 1 Gelas Susu Manis Dingin.', 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80', 'SUP-001')
ON CONFLICT (id_menu) DO NOTHING;

-- 3. Siswa
INSERT INTO siswa (id_siswa, nama, kelas, nomor_induk, saldo) VALUES
('SIS-001', 'Alvaro Lim Helsen', 'XII RPL 1', 'NIS-2024001', 85000),
('SIS-002', 'Nadhira Putri Salsabila', 'XI MIPA 2', 'NIS-2024002', 45000),
('SIS-003', 'Raffi Ahmad Pratama', 'XII IPS 3', 'NIS-2024003', 120000),
('SIS-004', 'Zahra Anindya', 'X TKJ 1', 'NIS-2024004', 32000),
('SIS-005', 'Dimas Arya Kusuma', 'XI IPS 1', 'NIS-2024005', 15000),
('SIS-006', 'Clarissa Aurelia', 'XII MIPA 1', 'NIS-2024006', 95000),
('SIS-007', 'Fajar Sidik Ramadhan', 'X RPL 2', 'NIS-2024007', 50000)
ON CONFLICT (id_siswa) DO NOTHING;

-- 4. Transaksi
INSERT INTO transaksi (id_transaksi, tanggal, id_siswa, total_harga, metode_pembayaran, status_transaksi, kasir_nama, catatan) VALUES
('TRX-20260901-001', '2026-09-01 09:45:00+07', 'SIS-001', 17000, 'Saldo Siswa', 'selesai', 'Ibu Kantin Siti', 'Istirahat pertama'),
('TRX-20260901-002', '2026-09-01 10:15:00+07', 'SIS-002', 24000, 'QRIS', 'selesai', 'Ibu Kantin Siti', 'Makan di tempat'),
('TRX-20260901-003', '2026-09-01 12:30:00+07', 'SIS-003', 33000, 'Tunai', 'selesai', 'Ibu Kantin Siti', 'Uang pas'),
('TRX-20260902-004', '2026-09-02 09:30:00+07', 'SIS-004', 18000, 'Saldo Siswa', 'selesai', 'Ibu Kantin Siti', 'Bungkus'),
('TRX-20260902-005', '2026-09-02 10:05:00+07', 'SIS-006', 25000, 'QRIS', 'selesai', 'Ibu Kantin Siti', 'Paket Kenyang')
ON CONFLICT (id_transaksi) DO NOTHING;

-- 5. Detail Transaksi
INSERT INTO detail_transaksi (id_detail, id_transaksi, id_menu, nama_menu, jumlah, harga_satuan, subtotal) VALUES
('DTL-001', 'TRX-20260901-001', 'MNU-010', 'Paket Hemat 1 (Nasgor + Es Teh)', 1, 17000, 17000),
('DTL-002', 'TRX-20260901-002', 'MNU-002', 'Ayam Geprek Sambal Bawang + Nasi', 1, 18000, 18000),
('DTL-003', 'TRX-20260901-002', 'MNU-007', 'Es Jeruk Peras Alami', 1, 6000, 6000),
('DTL-004', 'TRX-20260901-003', 'MNU-001', 'Nasi Goreng Spesial Kantin', 1, 15000, 15000),
('DTL-005', 'TRX-20260901-003', 'MNU-006', 'Jus Alpukat Kental Cokelat', 1, 10000, 10000),
('DTL-006', 'TRX-20260901-003', 'MNU-008', 'Risol Mayo Keju Lumer (Isi 2)', 1, 8000, 8000),
('DTL-007', 'TRX-20260902-004', 'MNU-002', 'Ayam Geprek Sambal Bawang + Nasi', 1, 18000, 18000),
('DTL-008', 'TRX-20260902-005', 'MNU-011', 'Paket Kenyang Juara (Geprek + Jus)', 1, 25000, 25000)
ON CONFLICT (id_detail) DO NOTHING;

-- 6. Pembayaran
INSERT INTO pembayaran (id_pembayaran, id_transaksi, tanggal, jumlah_bayar, kembalian, metode, status) VALUES
('PAY-001', 'TRX-20260901-001', '2026-09-01 09:45:00+07', 17000, 0, 'Saldo Siswa', 'lunas'),
('PAY-002', 'TRX-20260901-002', '2026-09-01 10:15:00+07', 24000, 0, 'QRIS', 'lunas'),
('PAY-003', 'TRX-20260901-003', '2026-09-01 12:30:00+07', 50000, 17000, 'Tunai', 'lunas'),
('PAY-004', 'TRX-20260902-004', '2026-09-02 09:30:00+07', 18000, 0, 'Saldo Siswa', 'lunas'),
('PAY-005', 'TRX-20260902-005', '2026-09-02 10:05:00+07', 25000, 0, 'QRIS', 'lunas')
ON CONFLICT (id_pembayaran) DO NOTHING;

-- 7. Stok Log
INSERT INTO stok_log (id_stok, id_menu, tanggal, jenis, jumlah, keterangan, id_supplier) VALUES
('STK-001', 'MNU-001', '2026-09-01 06:30:00+07', 'masuk', 40, 'Pasokan harian beras & telur', 'SUP-001'),
('STK-002', 'MNU-002', '2026-09-01 06:30:00+07', 'masuk', 35, 'Pasokan ayam segar pagi', 'SUP-001'),
('STK-003', 'MNU-005', '2026-09-01 06:45:00+07', 'masuk', 70, 'Stok daun teh & gula kristal', 'SUP-003'),
('STK-004', 'MNU-012', '2026-09-01 14:00:00+07', 'keluar', 5, 'Pisang rusak/terlalu matang', 'SUP-002'),
('STK-005', 'MNU-006', '2026-09-02 06:30:00+07', 'masuk', 20, 'Restock alpukat mentega segar', 'SUP-002')
ON CONFLICT (id_stok) DO NOTHING;

-- 8. Feedback
INSERT INTO feedback (id_feedback, id_menu, id_siswa, rating, komentar, tanggal) VALUES
('FDB-001', 'MNU-001', 'SIS-001', 5, 'Nasi gorengnya mantap banget porsinya pas dan telurnya setengah matang!', '2026-09-01 10:00:00+07'),
('FDB-002', 'MNU-002', 'SIS-002', 5, 'Ayam gepreknya krispi, sambalnya bikin melek pas jam pelajaran berikutnya!', '2026-09-01 10:30:00+07'),
('FDB-003', 'MNU-005', 'SIS-003', 4, 'Es tehnya segar dan manisnya pas di tenggorokan saat cuaca terik.', '2026-09-01 13:00:00+07'),
('FDB-004', 'MNU-008', 'SIS-004', 5, 'Risol mayo nya juara lumer banget kejunya, wajib beli tiap hari.', '2026-09-02 09:40:00+07')
ON CONFLICT (id_feedback) DO NOTHING;
