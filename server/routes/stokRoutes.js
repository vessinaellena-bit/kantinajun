const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// 1. GET ALL STOK LOGS / MUTASI
router.get('/', async (req, res) => {
  try {
    const { id_menu, jenis, startDate, endDate } = req.query;
    let query = `
      SELECT sl.*, m.nama_menu, m.kategori, s.nama_supplier
      FROM stok_log sl
      JOIN menu m ON sl.id_menu = m.id_menu
      LEFT JOIN supplier s ON sl.id_supplier = s.id_supplier
      WHERE 1=1
    `;
    const params = [];

    if (id_menu) {
      params.push(id_menu);
      query += ` AND sl.id_menu = $${params.length}`;
    }

    if (jenis) {
      params.push(jenis);
      query += ` AND sl.jenis = $${params.length}`;
    }

    if (startDate) {
      params.push(startDate);
      query += ` AND sl.tanggal >= $${params.length}`;
    }

    if (endDate) {
      params.push(endDate);
      query += ` AND sl.tanggal <= $${params.length}`;
    }

    query += ` ORDER BY sl.tanggal DESC`;

    const { rows } = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. POST MANUAL MUTASI STOK (Stok Masuk / Stok Keluar / Restock)
router.post('/', async (req, res) => {
  try {
    const { id_menu, jenis, jumlah, keterangan, id_supplier } = req.body;

    if (!id_menu || !jenis || !jumlah || !keterangan) {
      return res.status(400).json({ success: false, message: 'Data stok tidak lengkap' });
    }

    if (!['masuk', 'keluar'].includes(jenis)) {
      return res.status(400).json({ success: false, message: 'Jenis stok harus "masuk" atau "keluar"' });
    }

    const id_stok = 'STK-' + uuidv4().substring(0, 8);
    const insertQuery = `
      INSERT INTO stok_log (id_stok, id_menu, jenis, jumlah, keterangan, id_supplier)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const values = [id_stok, id_menu, jenis, parseInt(jumlah, 10), keterangan, id_supplier || null];
    const { rows } = await db.query(insertQuery, values);

    // Ambil info menu terupdate
    const menuRes = await db.query('SELECT * FROM menu WHERE id_menu = $1', [id_menu]);

    res.status(201).json({
      success: true,
      message: `Berhasil mencatat stok ${jenis}`,
      data: rows[0],
      updated_menu: menuRes.rows[0],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. GET LOW STOCK ALERTS (Stok menipis < 5 atau stok = 0)
router.get('/alerts/low-stock', async (req, res) => {
  try {
    const query = `
      SELECT id_menu, nama_menu, kategori, harga, stok, status
      FROM menu
      WHERE stok <= 5 OR status = 'tidak'
      ORDER BY stok ASC
    `;
    const { rows } = await db.query(query);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
