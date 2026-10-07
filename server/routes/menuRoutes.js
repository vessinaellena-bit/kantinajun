const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// 1. GET ALL MENUS (dengan filter pencarian, kategori, subkategori, dan rating rata-rata)
router.get('/', async (req, res) => {
  try {
    const { search, kategori, subkategori, status } = req.query;
    let query = `
      SELECT m.*, s.nama_supplier,
             COALESCE(AVG(f.rating), 0)::NUMERIC(2,1) AS avg_rating,
             COUNT(f.id_feedback) AS total_reviews
      FROM menu m
      LEFT JOIN supplier s ON m.id_supplier = s.id_supplier
      LEFT JOIN feedback f ON m.id_menu = f.id_menu
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (m.nama_menu ILIKE $${params.length} OR m.deskripsi ILIKE $${params.length})`;
    }

    if (kategori && kategori !== 'Semua') {
      params.push(kategori);
      query += ` AND m.kategori = $${params.length}`;
    }

    if (subkategori && subkategori !== 'Semua') {
      params.push(subkategori);
      query += ` AND m.subkategori = $${params.length}`;
    }

    if (status) {
      params.push(status);
      query += ` AND m.status = $${params.length}`;
    }

    query += ` GROUP BY m.id_menu, s.nama_supplier ORDER BY m.nama_menu ASC`;

    const { rows } = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. GET SINGLE MENU
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await db.query('SELECT * FROM menu WHERE id_menu = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. POST CREATE MENU
router.post('/', async (req, res) => {
  try {
    const { nama_menu, kategori, subkategori, harga, stok, status, deskripsi, gambar, id_supplier } = req.body;
    const id_menu = 'MNU-' + Math.floor(1000 + Math.random() * 9000);

    const insertQuery = `
      INSERT INTO menu (id_menu, nama_menu, kategori, subkategori, harga, stok, status, deskripsi, gambar, id_supplier)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    const values = [id_menu, nama_menu, kategori, subkategori || 'Lainnya', harga, stok || 0, status || 'tersedia', deskripsi || '', gambar || '', id_supplier || null];
    const { rows } = await db.query(insertQuery, values);

    // Catat log stok awal jika ada
    if (stok && stok > 0) {
      await db.query(
        `INSERT INTO stok_log (id_stok, id_menu, jenis, jumlah, keterangan, id_supplier) VALUES ($1, $2, 'masuk', $3, 'Stok Awal Menu Baru', $4)`,
        ['STK-' + uuidv4().substring(0, 8), id_menu, stok, id_supplier || null]
      );
    }

    res.status(201).json({ success: true, data: rows[0], message: 'Menu berhasil ditambahkan' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 4. PUT UPDATE MENU
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nama_menu, kategori, subkategori, harga, stok, status, deskripsi, gambar, id_supplier } = req.body;

    const updateQuery = `
      UPDATE menu 
      SET nama_menu = $1, kategori = $2, subkategori = $3, harga = $4, stok = $5, status = $6, deskripsi = $7, gambar = $8, id_supplier = $9, updated_at = CURRENT_TIMESTAMP
      WHERE id_menu = $10
      RETURNING *
    `;
    const values = [nama_menu, kategori, subkategori || 'Lainnya', harga, stok, status, deskripsi, gambar, id_supplier, id];
    const { rows } = await db.query(updateQuery, values);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan' });
    }

    res.json({ success: true, data: rows[0], message: 'Menu berhasil diperbarui' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 5. PATCH UPDATE HARGA MENU
router.patch('/:id/harga', async (req, res) => {
  try {
    const { id } = req.params;
    const { harga } = req.body;

    const { rows } = await db.query(
      'UPDATE menu SET harga = $1, updated_at = CURRENT_TIMESTAMP WHERE id_menu = $2 RETURNING *',
      [harga, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan' });
    }

    res.json({ success: true, data: rows[0], message: 'Harga menu berhasil diubah' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 6. PATCH UPDATE STATUS KETERSEDIAAN
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'tersedia' | 'tidak'

    const { rows } = await db.query(
      'UPDATE menu SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id_menu = $2 RETURNING *',
      [status, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan' });
    }

    res.json({ success: true, data: rows[0], message: `Status menu diubah menjadi ${status}` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 7. DELETE MENU
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM menu WHERE id_menu = $1', [id]);
    if (rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan' });
    }
    res.json({ success: true, message: 'Menu berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
