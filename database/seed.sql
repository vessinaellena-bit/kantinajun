-- ==========================================================
-- SISTEM KANTIN SEKOLAH (SCHOOL CANTEEN SYSTEM)
-- PostgreSQL Initial Seeding Data (seed.sql)
-- ==========================================================

-- 1. SEED DATA SUPPLIER
INSERT INTO supplier (id_supplier, nama_supplier, kontak, alamat) VALUES
('SUP-001', 'CV Berkah Pangan Nusantara', '0812-3456-7890', 'Jl. Pendidikan No. 45, Jakarta Selatan'),
('SUP-002', 'Toko Segar Jaya Makmur', '0857-1122-3344', 'Pasar Induk Kramat Jati Blok B No. 12'),
('SUP-003', 'Distributor Minuman Sehat Mandiri', '0878-9988-7766', 'Komp. Ruko Harapan No. 8, Depok')
ON CONFLICT (id_supplier) DO NOTHING;

-- 2. SEED DATA MENU / PRODUK
INSERT INTO menu (id_menu, nama_menu, kategori, harga, stok, status, deskripsi, gambar, id_supplier) VALUES
('MNU-001', 'Nasi Goreng Spesial Kantin', 'Makanan Berat', 15000, 35, 'tersedia', 'Nasi goreng lezat dengan telur mata sapi, suwiran ayam, timun, dan kerupuk gurih.', 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-002', 'Ayam Geprek Sambal Bawang + Nasi', 'Makanan Berat', 18000, 28, 'tersedia', 'Ayam krispi renyah digeprek dengan sambal bawang pedas nampol lengkap dengan nasi putih hangat.', 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-003', 'Mie Goreng Telur Sosis', 'Makanan Berat', 12000, 20, 'tersedia', 'Mie goreng spesial bertabur potongan sosis, sayuran sawi hijau, dan telur dadar iris.', 'https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-004', 'Soto Ayam Lamongan + Nasi', 'Makanan Berat', 16000, 15, 'tersedia', 'Kuah soto kuning segar beraroma rempah khas dengan koya gurih, bihun, dan suwiran ayam.', 'https://images.unsplash.com/photo-1572656631137-7935297eff55?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-005', 'Es Teh Manis Segar', 'Minuman Segar', 4000, 60, 'tersedia', 'Teh melati seduh dingin dengan gula tebu asli dan es batu kristal higienis.', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80', 'SUP-003'),
('MNU-006', 'Jus Alpukat Kental Cokelat', 'Minuman Segar', 10000, 18, 'tersedia', 'Jus buah alpukat segar pilihan dengan siraman kental manis cokelat legit.', 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=600&q=80', 'SUP-002'),
('MNU-007', 'Es Jeruk Peras Alami', 'Minuman Segar', 6000, 25, 'tersedia', 'Jeruk peras murni kaya vitamin C dengan sensasi asam manis menyegarkan dahaga.', 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80', 'SUP-002'),
('MNU-008', 'Risol Mayo Keju Lumer (Isi 2)', 'Camilan/Snack', 8000, 30, 'tersedia', 'Kulit risol renyah berbalut tepung panir dengan isian smoked beef, telur, dan keju mayonaise lumer.', 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-009', 'Tahu Bakso Goreng Krispi (Isi 3)', 'Camilan/Snack', 7000, 22, 'tersedia', 'Tahu goreng isi adonan bakso sapi gurih disajikan dengan cabai rawit hijau segar.', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-010', 'Paket Hemat Pelajar 1 (Nasi Goreng + Es Teh)', 'Paket Hemat', 17000, 25, 'tersedia', 'Kombinasi hemat favorit pelajar: 1 Porsi Nasi Goreng Spesial + 1 Gelas Es Teh Manis dingin.', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-011', 'Paket Kenyang Juara (Ayam Geprek + Jus Alpukat)', 'Paket Hemat', 25000, 14, 'tersedia', 'Paket komplit bertenaga: 1 Ayam Geprek Sambal Bawang komplit Nasi + 1 Jus Alpukat Kental Cokelat.', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80', 'SUP-001'),
('MNU-012', 'Pisang Bakar Coklat Keju', 'Camilan/Snack', 9000, 0, 'tidak', 'Pisang kepok manis dibakar harum dengan taburan keju cheddar parut dan susu cokelat.', 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=600&q=80', 'SUP-002')
ON CONFLICT (id_menu) DO NOTHING;

-- 3. SEED DATA SISWA / PEMBELI
INSERT INTO siswa (id_siswa, nama, kelas, nomor_induk, saldo) VALUES
('SIS-001', 'Alvaro Lim Helsen', 'XII RPL 1', 'NIS-2024001', 85000),
('SIS-002', 'Nadhira Putri Salsabila', 'XI MIPA 2', 'NIS-2024002', 45000),
('SIS-003', 'Raffi Ahmad Pratama', 'XII IPS 3', 'NIS-2024003', 120000),
('SIS-004', 'Zahra Anindya', 'X TKJ 1', 'NIS-2024004', 32000),
('SIS-005', 'Dimas Arya Kusuma', 'XI IPS 1', 'NIS-2024005', 15000),
('SIS-006', 'Clarissa Aurelia', 'XII MIPA 1', 'NIS-2024006', 95000),
('SIS-007', 'Fajar Sidik Ramadhan', 'X RPL 2', 'NIS-2024007', 50000)
ON CONFLICT (id_siswa) DO NOTHING;

-- 4. SEED DATA TRANSAKSI
INSERT INTO transaksi (id_transaksi, tanggal, id_siswa, total_harga, metode_pembayaran, status_transaksi, kasir_nama, catatan) VALUES
('TRX-20260901-001', '2026-09-01 09:45:00', 'SIS-001', 17000, 'Saldo Siswa', 'selesai', 'Ibu Kantin Siti', 'Istirahat pertama'),
('TRX-20260901-002', '2026-09-01 10:15:00', 'SIS-002', 24000, 'QRIS', 'selesai', 'Ibu Kantin Siti', 'Makan di tempat'),
('TRX-20260901-003', '2026-09-01 12:30:00', 'SIS-003', 33000, 'Tunai', 'selesai', 'Ibu Kantin Siti', 'Uang pas'),
('TRX-20260902-004', '2026-09-02 09:30:00', 'SIS-004', 18000, 'Saldo Siswa', 'selesai', 'Ibu Kantin Siti', 'Bungkus'),
('TRX-20260902-005', '2026-09-02 10:05:00', 'SIS-006', 25000, 'QRIS', 'selesai', 'Ibu Kantin Siti', 'Paket Kenyang')
ON CONFLICT (id_transaksi) DO NOTHING;

-- 5. SEED DETAIL TRANSAKSI
INSERT INTO detail_transaksi (id_detail, id_transaksi, id_menu, jumlah, harga_satuan, subtotal) VALUES
('DTL-001', 'TRX-20260901-001', 'MNU-010', 1, 17000, 17000),
('DTL-002', 'TRX-20260901-002', 'MNU-002', 1, 18000, 18000),
('DTL-003', 'TRX-20260901-002', 'MNU-007', 1, 6000, 6000),
('DTL-004', 'TRX-20260901-003', 'MNU-001', 1, 15000, 15000),
('DTL-005', 'TRX-20260901-003', 'MNU-006', 1, 10000, 10000),
('DTL-006', 'TRX-20260901-003', 'MNU-008', 1, 8000, 8000),
('DTL-007', 'TRX-20260902-004', 'MNU-002', 1, 18000, 18000),
('DTL-008', 'TRX-20260902-005', 'MNU-011', 1, 25000, 25000)
ON CONFLICT (id_detail) DO NOTHING;

-- 6. SEED DATA PEMBAYARAN
INSERT INTO pembayaran (id_pembayaran, id_transaksi, tanggal, jumlah_bayar, kembalian, metode, status) VALUES
('PAY-001', 'TRX-20260901-001', '2026-09-01 09:45:00', 17000, 0, 'Saldo Siswa', 'lunas'),
('PAY-002', 'TRX-20260901-002', '2026-09-01 10:15:00', 24000, 0, 'QRIS', 'lunas'),
('PAY-003', 'TRX-20260901-003', '2026-09-01 12:30:00', 50000, 17000, 'Tunai', 'lunas'),
('PAY-004', 'TRX-20260902-004', '2026-09-02 09:30:00', 18000, 0, 'Saldo Siswa', 'lunas'),
('PAY-005', 'TRX-20260902-005', '2026-09-02 10:05:00', 25000, 0, 'QRIS', 'lunas')
ON CONFLICT (id_pembayaran) DO NOTHING;

-- 7. SEED DATA MUTASI STOK
INSERT INTO stok_log (id_stok, id_menu, tanggal, jenis, jumlah, keterangan, id_supplier) VALUES
('STK-001', 'MNU-001', '2026-09-01 06:30:00', 'masuk', 40, 'Pasokan harian beras & telur', 'SUP-001'),
('STK-002', 'MNU-002', '2026-09-01 06:30:00', 'masuk', 35, 'Pasokan ayam segar pagi', 'SUP-001'),
('STK-003', 'MNU-005', '2026-09-01 06:45:00', 'masuk', 70, 'Stok daun teh & gula kristal', 'SUP-003'),
('STK-004', 'MNU-012', '2026-09-01 14:00:00', 'keluar', 5, 'Pisang rusak/terlalu matang', 'SUP-002'),
('STK-005', 'MNU-006', '2026-09-02 06:30:00', 'masuk', 20, 'Restock alpukat mentega segar', 'SUP-002')
ON CONFLICT (id_stok) DO NOTHING;

-- 8. SEED DATA RATING / FEEDBACK
INSERT INTO feedback (id_feedback, id_menu, id_siswa, rating, komentar, tanggal) VALUES
('FDB-001', 'MNU-001', 'SIS-001', 5, 'Nasi gorengnya mantap banget porsinya pas dan telurnya setengah matang!', '2026-09-01 10:00:00'),
('FDB-002', 'MNU-002', 'SIS-002', 5, 'Ayam gepreknya krispi, sambalnya bikin melek pas jam pelajaran berikutnya!', '2026-09-01 10:30:00'),
('FDB-003', 'MNU-005', 'SIS-003', 4, 'Es tehnya segar dan manisnya pas di tenggorokan saat cuaca terik.', '2026-09-01 13:00:00'),
('FDB-004', 'MNU-008', 'SIS-004', 5, 'Risol mayo nya juara lumer banget kejunya, wajib beli tiap hari.', '2026-09-02 09:40:00')
ON CONFLICT (id_feedback) DO NOTHING;
