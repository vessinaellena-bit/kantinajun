# 🍱 Sistem Kantin Sekolah (School Canteen POS & Management System)

Aplikasi kasir (POS) dan sistem manajemen operasional kantin sekolah terpadu dengan antarmuka modern, responsif untuk layar HP maupun Komputer/Laptop. Mendukung sistem pemesanan mandiri oleh siswa/pembeli (*Customer Self-Service*), sistem login multi-peran, multi-metode pembayaran (Tunai, QRIS Dinamis, Saldo Siswa E-Kantin), rekapitulasi Excel 4 Sheet (Harian, Bulanan, Siswa Berjejer, Rekonsiliasi Kas), pencatatan stok dan mutasi barang, kelola harga & menu, serta laporan penjualan analitik lengkap.

---

## 📱 Fitur Baru: Akses Mobile (HP) & Portal Pesan Mandiri (Pembeli POV)

1. **Desain Responsif & Mobile-First (Bisa Digunakan di Semua HP)**:
   - Antarmuka ramah sentuhan (*touch-friendly*), kartu menu responsif 2 kolom di HP, navigasi bawah (*bottom navigation bar*), dan laci keranjang melayang (*floating cart & slide-up drawer*).
   - Aksesibel untuk siapa saja melalui browser HP (Chrome, Safari, Edge, Firefox) tanpa perlu instalasi aplikasi tambahan.

2. **Sistem Login Multi-Peran (Multi-Role Authentication)**:
   - 👨‍🎓 **Login Siswa**: Pilih dari daftar siswa terdaftar dengan pencarian instan (NIS/Nama), lengkap dengan avatar, kelas, dan saldo e-kantin aktif.
   - 👤 **Masuk sebagai Tamu / Guest**: Masuk langsung dengan nama dan keterangan (misal: guru, wali murid, atau pengunjung umum) tanpa perlu registrasi.
   - 📝 **Daftar Siswa Baru**: Formulir cepat pendaftaran siswa baru langsung mendapatkan kartu virtual dan saldo simulasi awal.
   - 👩‍🍳 **Masuk Penjual / Admin**: Autentikasi PIN kasir (`1234`) untuk membuka dashboard manajemen operasional kantin secara penuh.

3. **Tampilan Khusus Pembeli (Customer POV — Pesan Mandiri & History)**:
   - 🍱 **Katalog & Kasir POS Mandiri**:
     - Filter kategori (*Makanan Berat*, *Makanan Ringan*, *Minuman*, *Paket Hemat*) dan subkategori (*Nasi & Lauk*, *Ayam*, *Susu*, *Kopi*, *Gorengan*, dll).
     - Pilihan tipe pesanan: **🍽️ Makan di Sini (Dine-In)** atau **🛍️ Bungkus (Takeaway)**.
     - Tambah catatan khusus pesanan (*misal: es sedikit, jangan pedas, sendok 2*).
     - Pembayaran fleksibel: **Saldo E-Kantin Siswa** (potong otomatis), **QRIS Dinamis** (scan barcode pada layar), atau **Bayar Tunai di Kasir**.
     - Tiket Nomor Antrean Otomatis (**#ANT-01**, **#ANT-02**, dst) yang langsung terbit setelah pesanan dibuat.
   - 📜 **Riwayat Pesanan Saya (Personal Order History)**:
     - Riwayat kronologis transaksi yang dilakukan oleh siswa/tamu terkait.
     - Rincian item yang dibeli, harga satuan, subtotal, total belanja, metode pembayaran, status lunas/menunggu kasir, dan tombol **Lihat / Cetak Struk Digital**.
   - 💳 **Kartu Smart E-Kantin Saya (Digital Student Card)**:
     - Kartu virtual berdesain elegan dengan chip digital, nama siswa, NISN, kelas, sisa saldo aktif, dan QR Code identitas siswa.
     - Ringkasan statistik pengeluaran dan panduan isi ulang (*top-up*) saldo di kasir.
   - ⭐ **Rating & Ulasan**:
     - Pembeli dapat memberikan rating bintang (1-5) dan ulasan rasa makanan untuk membantu evaluasi kantin.

4. **Tampilan Lengkap Penjual (Seller POV — Tetap Lengkap & Andal)**:
   - 🛒 **Kasir (POS Kasir)**: Pemesanan langsung dari meja kasir dengan kalkulator tunai & kembalian.
   - 📗 **Rekap Excel & Closing Shift**:
     - **Sheet 1: Laporan Harian**: Rincian setiap transaksi per hari (Waktu, No Trx, Pembeli, Kelas, Menu, Qty, Total, Metode Bayar, Kasir).
     - **Tutup Kasir Harian (Closing Shift)**: Kalkulator pecahan uang fisik, deteksi selisih **🟢 PAS**, **🟡 LEBIH**, **🔴 KURANG**, dan cetak Berita Acara Tutup Kasir.
     - **Sheet 2: Laporan Bulanan**: Rekapitulasi omset tanggal 1-31 per bulan (Tunai, QRIS, Saldo, Status Closing).
     - **Sheet 3: Rekap Siswa Berjejer & Matrix**: Tabel transaksi berjejer per orang dan pivot matrix 1-31 hari.
     - **Sheet 4: Rekonsiliasi & Audit Kas**: Rekap histori modal awal, fisik aktual, dan nilai selisih kas.
     - 📥 **Ekspor Nyata File Excel (.xlsx)**: Unduh file workbook Excel asli 4 sheet via pustaka SheetJS.
   - 🍲 **Kelola Menu & Harga**: Tambah, ubah harga jual, ubah stok, dan saklar status menu (*Tersedia / Habis*).
   - 📦 **Stok & Mutasi**: Pantau stok menipis dan catat pasokan restock supplier atau barang rusak.
   - 📜 **Riwayat Transaksi**: Riwayat seluruh penjualan toko beserta filter dan invoice rincian.
   - 📊 **Laporan & Analytics**: Grafik omset, Top 5 Menu Terlaris, dan proporsi metode pembayaran.
   - 👨‍🎓 **Data Siswa**: Manajemen kartu e-kantin dan top-up saldo siswa.
   - 🚚 **Data Supplier**: Manajemen pemasok bahan makanan.
   - ⚡ **Supabase Cloud Sync**: Integrasi sinkronisasi database PostgreSQL Cloud secara realtime.

---

## 🚀 Cara Menjalankan Aplikasi

### Opsi 1: Buka Langsung di Browser (HP / Komputer) — Tanpa Install Server
Cukup klik dua kali file:
```
buka-langsung-browser.bat
```
Atau buka file `index.html` langsung di browser favorit Anda.

### Opsi 2: Menggunakan Server Node.js & REST API (Opsional)
1. Buka folder `server/` di terminal.
2. Jalankan perintah:
   ```bash
   npm install
   npm run dev
   ```
3. Buka `http://localhost:5000` di browser.

---

## 📂 Struktur Berkas Utama

```
canteen-app/
├── index.html                  # Frontend Web App Utama (React 18 + Tailwind CSS + SheetJS + Babel)
├── app.js                      # Core React Logic, Multi-Role Login, POS & Buyer View, Excel Engine
├── styles.css                  # Desain CSS Modern, Kartu Virtual Siswa, Animasi & Print Struk
├── buka-langsung-browser.bat   # Skrip Pembuka Otomatis di Browser
├── README.md                   # Dokumentasi Lengkap
├── database/
│   ├── schema.sql              # Skrip DDL PostgreSQL (8 Tabel Relasional)
│   └── seed.sql                # Data Awal / Dummy Seeding
└── server/
    ├── package.json            # Dependensi Express.js & PostgreSQL
    ├── server.js               # Entry point Express API Server
    └── routes/                 # Endpoint REST API (menu, transaksi, stok, siswa, report)
```

---

## 🔐 Akun Default untuk Pengujian

- **Mode Penjual / Kasir / Admin**:
  - Nama: `Ibu Kantin Siti`
  - PIN Default: `1234`
- **Mode Siswa (Contoh)**:
  - Siswa 1: `Ahmad Zaki Pratama` (Kelas X-IPA-1, Saldo: Rp 45.000)
  - Siswa 2: `Siti Nurhaliza` (Kelas XI-IPA-2, Saldo: Rp 60.000)
  - Siswa 3: `Budi Santoso` (Kelas XII-IPS-1, Saldo: Rp 35.000)
  - Atau daftarkan siswa baru langsung dari menu login!
