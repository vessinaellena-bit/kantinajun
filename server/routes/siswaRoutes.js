const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. GET ALL SISWA (dengan pencarian nama / NIS)
router.get('/', async (req, res) => {
  try {
    const { search, kelas } = req.query;
    let query = `
      SELECT s.*, 
             COUNT(t.id_transaksi) AS total_transaksi,
             COALESCE(SUM(t.total_harga), 0) AS total_belanja
      FROM siswa s
      LEFT JOIN transaksi t ON s.id_siswa = t.id_siswa
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (s.nama ILIKE $${params.length} OR s.nomor_induk ILIKE $${params.length})`;
    }

    if (kelas && kelas !== 'Semua') {
      params.push(kelas);
      query += ` AND s.kelas = $${params.length}`;
    }

    query += ` GROUP BY s.id_siswa ORDER BY s.nama ASC`;

    const { rows } = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. POST CREATE SISWA
router.post('/', async (req, res) => {
  try {
    const { nama, kelas, nomor_induk, saldo } = req.body;
    const id_siswa = 'SIS-' + Math.floor(1000 + Math.random() * 9000);

    const { rows } = await db.query(
      `INSERT INTO siswa (id_siswa, nama, kelas, nomor_induk, saldo)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [id_siswa, nama, kelas, nomor_induk, saldo || 0]
    );

    res.status(201).json({ success: true, data: rows[0], message: 'Siswa berhasil didaftarkan' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. POST TOP-UP SALDO SISWA (Cashless E-Canteen Topup)
router.post('/:id/topup', async (req, res) => {
  try {
    const { id } = req.params;
    const { nominal } = req.body;

    if (!nominal || Number(nominal) <= 0) {
      return res.status(400).json({ success: false, message: 'Nominal top-up harus lebih dari 0' });
    }

    const { rows } = await db.query(
      `UPDATE siswa SET saldo = saldo + $1 WHERE id_siswa = $2 RETURNING *`,
      [Number(nominal), id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan' });
    }

    res.json({
      success: true,
      message: `Top-up sebesar Rp ${Number(nominal).toLocaleString('id-ID')} berhasil`,
      data: rows[0],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
