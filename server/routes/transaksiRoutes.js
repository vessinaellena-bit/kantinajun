const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// 1. GET ALL TRANSAKSI (dengan filter tanggal, metode, siswa)
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, metode, search } = req.query;
    let query = `
      SELECT t.*, s.nama AS nama_siswa, s.kelas AS kelas_siswa, s.nomor_induk,
             p.jumlah_bayar, p.kembalian, p.status AS status_pembayaran,
             (SELECT COUNT(*) FROM detail_transaksi dt WHERE dt.id_transaksi = t.id_transaksi) AS total_item
      FROM transaksi t
      LEFT JOIN siswa s ON t.id_siswa = s.id_siswa
      LEFT JOIN pembayaran p ON t.id_transaksi = p.id_transaksi
      WHERE 1=1
    `;
    const params = [];

    if (startDate) {
      params.push(startDate);
      query += ` AND t.tanggal >= $${params.length}`;
    }

    if (endDate) {
      params.push(endDate);
      query += ` AND t.tanggal <= $${params.length}`;
    }

    if (metode && metode !== 'Semua') {
      params.push(metode);
      query += ` AND t.metode_pembayaran = $${params.length}`;
    }

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (t.id_transaksi ILIKE $${params.length} OR s.nama ILIKE $${params.length} OR s.nomor_induk ILIKE $${params.length})`;
    }

    query += ` ORDER BY t.tanggal DESC`;

    const { rows } = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. GET SINGLE TRANSAKSI WITH DETAILS
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const trxQuery = `
      SELECT t.*, s.nama AS nama_siswa, s.kelas AS kelas_siswa, s.nomor_induk,
             p.id_pembayaran, p.jumlah_bayar, p.kembalian, p.status AS status_pembayaran
      FROM transaksi t
      LEFT JOIN siswa s ON t.id_siswa = s.id_siswa
      LEFT JOIN pembayaran p ON t.id_transaksi = p.id_transaksi
      WHERE t.id_transaksi = $1
    `;
    const trxResult = await db.query(trxQuery, [id]);

    if (trxResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan' });
    }

    const detailQuery = `
      SELECT dt.*, m.nama_menu, m.kategori, m.gambar
      FROM detail_transaksi dt
      JOIN menu m ON dt.id_menu = m.id_menu
      WHERE dt.id_transaksi = $1
    `;
    const detailResult = await db.query(detailQuery, [id]);

    res.json({
      success: true,
      data: {
        ...trxResult.rows[0],
        items: detailResult.rows,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. POST CREATE NEW TRANSAKSI (POS Checkout)
router.post('/', async (req, res) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { id_siswa, items, metode_pembayaran, jumlah_bayar, kasir_nama, catatan } = req.body;

    if (!items || items.length === 0) {
      throw new Error('Keranjang belanja kosong');
    }

    // 1. Validasi Stok dan Hitung Total
    let calculatedTotal = 0;
    for (const item of items) {
      const menuCheck = await client.query('SELECT * FROM menu WHERE id_menu = $1 FOR UPDATE', [item.id_menu]);
      if (menuCheck.rows.length === 0) {
        throw new Error(`Menu dengan ID ${item.id_menu} tidak ditemukan`);
      }
      const menuData = menuCheck.rows[0];
      if (menuData.status !== 'tersedia' || menuData.stok < item.jumlah) {
        throw new Error(`Stok menu "${menuData.nama_menu}" tidak mencukupi (sisa: ${menuData.stok})`);
      }
      calculatedTotal += Number(menuData.harga) * Number(item.jumlah);
    }

    // 2. Validasi Pembayaran Saldo Siswa
    if (metode_pembayaran === 'Saldo Siswa') {
      if (!id_siswa) {
        throw new Error('ID Siswa diperlukan untuk pembayaran dengan Saldo');
      }
      const siswaCheck = await client.query('SELECT * FROM siswa WHERE id_siswa = $1 FOR UPDATE', [id_siswa]);
      if (siswaCheck.rows.length === 0) {
        throw new Error('Data Siswa tidak ditemukan');
      }
      const siswaData = siswaCheck.rows[0];
      if (Number(siswaData.saldo) < calculatedTotal) {
        throw new Error(`Saldo siswa tidak mencukupi (Saldo: Rp ${Number(siswaData.saldo).toLocaleString('id-ID')}, Total: Rp ${calculatedTotal.toLocaleString('id-ID')})`);
      }

      // Potong saldo siswa
      await client.query('UPDATE siswa SET saldo = saldo - $1 WHERE id_siswa = $2', [calculatedTotal, id_siswa]);
    }

    // 3. Generate ID Transaksi
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const id_transaksi = `TRX-${dateStr}-${randomSuffix}`;

    // 4. Insert ke Tabel Transaksi
    await client.query(
      `INSERT INTO transaksi (id_transaksi, id_siswa, total_harga, metode_pembayaran, status_transaksi, kasir_nama, catatan)
       VALUES ($1, $2, $3, $4, 'selesai', $5, $6)`,
      [id_transaksi, id_siswa || null, calculatedTotal, metode_pembayaran, kasir_nama || 'Kasir Kantin', catatan || null]
    );

    // 5. Insert Detail Transaksi & Kurangi Stok & Catat Log Stok
    for (const item of items) {
      const menuRes = await client.query('SELECT harga FROM menu WHERE id_menu = $1', [item.id_menu]);
      const hargaSatuan = menuRes.rows[0].harga;
      const subtotal = hargaSatuan * item.jumlah;

      // Detail Transaksi
      await client.query(
        `INSERT INTO detail_transaksi (id_detail, id_transaksi, id_menu, jumlah, harga_satuan, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        ['DTL-' + uuidv4().substring(0, 8), id_transaksi, item.id_menu, item.jumlah, hargaSatuan, subtotal]
      );

      // Log Stok Keluar (Penjualan) -> Trigger otomatis memotong stok
      await client.query(
        `INSERT INTO stok_log (id_stok, id_menu, jenis, jumlah, keterangan)
         VALUES ($1, $2, 'keluar', $3, $4)`,
        ['STK-' + uuidv4().substring(0, 8), item.id_menu, item.jumlah, `Penjualan ${id_transaksi}`]
      );
    }

    // 6. Insert ke Tabel Pembayaran
    const payNominal = Number(jumlah_bayar) || calculatedTotal;
    const kembalian = Math.max(0, payNominal - calculatedTotal);
    const id_pembayaran = `PAY-${dateStr}-${randomSuffix}`;

    await client.query(
      `INSERT INTO pembayaran (id_pembayaran, id_transaksi, jumlah_bayar, kembalian, metode, status)
       VALUES ($1, $2, $3, $4, $5, 'lunas')`,
      [id_pembayaran, id_transaksi, payNominal, kembalian, metode_pembayaran]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Transaksi berhasil diselesaikan',
      data: {
        id_transaksi,
        id_pembayaran,
        total_harga: calculatedTotal,
        jumlah_bayar: payNominal,
        kembalian,
        metode_pembayaran,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(400).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
});

module.exports = router;
