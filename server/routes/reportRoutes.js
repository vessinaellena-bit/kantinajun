const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. LAPORAN PENJUALAN & PENDAPATAN SUMMARY (Harian, Mingguan, Bulanan, Total)
router.get('/summary', async (req, res) => {
  try {
    const todaySummary = await db.query(`
      SELECT 
        COALESCE(COUNT(id_transaksi), 0) AS total_transaksi_hari_ini,
        COALESCE(SUM(total_harga), 0) AS omset_hari_ini
      FROM transaksi 
      WHERE DATE(tanggal) = CURRENT_DATE AND status_transaksi = 'selesai'
    `);

    const overallSummary = await db.query(`
      SELECT 
        COALESCE(COUNT(id_transaksi), 0) AS total_transaksi,
        COALESCE(SUM(total_harga), 0) AS total_pendapatan,
        COALESCE(AVG(total_harga), 0)::INT AS rata_rata_transaksi
      FROM transaksi 
      WHERE status_transaksi = 'selesai'
    `);

    const paymentBreakdown = await db.query(`
      SELECT 
        metode_pembayaran,
        COUNT(id_transaksi) AS jumlah_transaksi,
        COALESCE(SUM(total_harga), 0) AS total_nominal
      FROM transaksi
      WHERE status_transaksi = 'selesai'
      GROUP BY metode_pembayaran
    `);

    const categoryBreakdown = await db.query(`
      SELECT 
        m.kategori,
        COALESCE(SUM(dt.jumlah), 0) AS total_terjual,
        COALESCE(SUM(dt.subtotal), 0) AS total_pendapatan
      FROM detail_transaksi dt
      JOIN menu m ON dt.id_menu = m.id_menu
      JOIN transaksi t ON dt.id_transaksi = t.id_transaksi
      WHERE t.status_transaksi = 'selesai'
      GROUP BY m.kategori
      ORDER BY total_pendapatan DESC
    `);

    res.json({
      success: true,
      data: {
        hari_ini: todaySummary.rows[0],
        overall: overallSummary.rows[0],
        metode_pembayaran: paymentBreakdown.rows,
        kategori_penjualan: categoryBreakdown.rows,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. LAPORAN MENU TERLARIS (Top 5 & Top 10 Best Sellers)
router.get('/top-selling', async (req, res) => {
  try {
    const limit = req.query.limit || 5;
    const query = `
      SELECT 
        m.id_menu,
        m.nama_menu,
        m.kategori,
        m.harga,
        m.gambar,
        COALESCE(SUM(dt.jumlah), 0) AS total_terjual,
        COALESCE(SUM(dt.subtotal), 0) AS total_omset
      FROM detail_transaksi dt
      JOIN menu m ON dt.id_menu = m.id_menu
      JOIN transaksi t ON dt.id_transaksi = t.id_transaksi
      WHERE t.status_transaksi = 'selesai'
      GROUP BY m.id_menu, m.nama_menu, m.kategori, m.harga, m.gambar
      ORDER BY total_terjual DESC
      LIMIT $1
    `;
    const { rows } = await db.query(query, [limit]);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. LAPORAN TREND HARIAN (7 Hari Terakhir untuk Grafik)
router.get('/daily-trend', async (req, res) => {
  try {
    const query = `
      SELECT 
        TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
        TO_CHAR(tanggal, 'Dy, DD Mon') AS label,
        COUNT(id_transaksi) AS total_transaksi,
        COALESCE(SUM(total_harga), 0) AS total_omset
      FROM transaksi
      WHERE status_transaksi = 'selesai' AND tanggal >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY TO_CHAR(tanggal, 'YYYY-MM-DD'), TO_CHAR(tanggal, 'Dy, DD Mon')
      ORDER BY tanggal ASC
    `;
    const { rows } = await db.query(query);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
