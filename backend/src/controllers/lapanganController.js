import pool from '../config/database.js';
import { lapanganSchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';
import fs from 'fs';
import path from 'path';

const parseJsonArray = (val, fallback = []) => {
  if (!val) return fallback;
  if (Array.isArray(val)) return val;
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    if (typeof val === 'string') {
      return val.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return fallback;
  }
};

const enrichLapangan = (row) => {
  const gambarList = parseJsonArray(row.gambar_list, []);
  if (gambarList.length === 0 && row.gambar) {
    gambarList.push(row.gambar);
  }
  const fasilitas = parseJsonArray(row.fasilitas, []);
  return {
    ...row,
    nama_jenis: row.jenis_nama || row.nama_jenis || null,
    gambar_list: gambarList,
    fasilitas
  };
};

export const getLapangan = async (req, res, next) => {
  try {
    const { search, jenis_id, status } = req.query;
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('l.nama LIKE ?');
      params.push(`%${search}%`);
    }

    if (jenis_id) {
      conditions.push('l.jenis_id = ?');
      params.push(jenis_id);
    }

    if (status && ['aktif', 'nonaktif'].includes(status)) {
      conditions.push('l.status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        l.*,
        j.nama as jenis_nama,
        MIN(t.harga_per_jam) as harga_mulai_per_jam,
        COUNT(t.id) as total_tarif_terpasang
      FROM lapangan l
      JOIN jenis_lapangan j ON l.jenis_id = j.id
      LEFT JOIN tarif t ON l.id = t.lapangan_id
      ${whereClause}
      GROUP BY l.id
      ORDER BY l.status ASC, l.nama ASC
    `;

    const [rows] = await pool.query(query, params);

    return successResponse(res, rows.map(enrichLapangan), 'Daftar lapangan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getLapanganById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT l.*, j.nama as jenis_nama, MIN(t.harga_per_jam) as harga_mulai_per_jam
       FROM lapangan l
       JOIN jenis_lapangan j ON l.jenis_id = j.id
       LEFT JOIN tarif t ON l.id = t.lapangan_id
       WHERE l.id = ?
       GROUP BY l.id
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return errorResponse(res, 'Lapangan tidak ditemukan', 404);
    }

    const lapangan = enrichLapangan(rows[0]);

    // Ambil daftar tarif yang terpasang
    const [tarifRows] = await pool.query(
      'SELECT * FROM tarif WHERE lapangan_id = ? ORDER BY tipe_hari ASC, pakai_lampu ASC',
      [id]
    );

    lapangan.tarif = tarifRows;

    return successResponse(res, lapangan, 'Detail lapangan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const createLapangan = async (req, res, next) => {
  try {
    const validated = lapanganSchema.parse(req.body);

    const uploadedFiles = Array.isArray(req.files) ? req.files : (req.file ? [req.file] : []);
    const gambarList = uploadedFiles.map((f) => `/uploads/lapangan/${f.filename}`);
    const gambarPath = gambarList[0] || null;
    const fasilitasList = parseJsonArray(req.body.fasilitas, []);

    const [result] = await pool.query(
      `INSERT INTO lapangan (nama, jenis_id, gambar, gambar_list, fasilitas, jam_buka, jam_tutup, jam_mulai_lampu, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        validated.nama,
        validated.jenis_id,
        gambarPath,
        JSON.stringify(gambarList),
        JSON.stringify(fasilitasList),
        validated.jam_buka,
        validated.jam_tutup,
        validated.jam_mulai_lampu,
        validated.status
      ]
    );

    await logAudit({
      userId: req.user?.id,
      aksi: 'TAMBAH_LAPANGAN',
      keterangan: `Menambahkan lapangan "${validated.nama}"`
    });

    return successResponse(res, {
      id: result.insertId,
      ...validated,
      gambar: gambarPath,
      gambar_list: gambarList,
      fasilitas: fasilitasList
    }, 'Lapangan berhasil ditambahkan', 201);
  } catch (error) {
    next(error);
  }
};

export const updateLapangan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validated = lapanganSchema.parse(req.body);

    const [existing] = await pool.query('SELECT * FROM lapangan WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Lapangan tidak ditemukan', 404);
    }

    const oldImages = parseJsonArray(existing[0].gambar_list, existing[0].gambar ? [existing[0].gambar] : []);
    const retainedImages = req.body.existing_gambar !== undefined
      ? parseJsonArray(req.body.existing_gambar, [])
      : oldImages;

    const uploadedFiles = Array.isArray(req.files) ? req.files : (req.file ? [req.file] : []);
    const newImages = uploadedFiles.map((f) => `/uploads/lapangan/${f.filename}`);
    const gambarList =
      req.body.cover_new_first === '1' && newImages.length > 0
        ? [newImages[0], ...retainedImages, ...newImages.slice(1)]
        : [...retainedImages, ...newImages];
    const gambarPath = gambarList[0] || null;

    // Hapus file lama yang tidak lagi dipakai
    for (const oldImg of oldImages) {
      if (!gambarList.includes(oldImg) && oldImg.startsWith('/uploads/')) {
        const oldFile = path.resolve(process.cwd(), oldImg.slice(1));
        if (fs.existsSync(oldFile)) {
          try { fs.unlinkSync(oldFile); } catch (e) {}
        }
      }
    }

    const fasilitasList = req.body.fasilitas !== undefined
      ? parseJsonArray(req.body.fasilitas, [])
      : parseJsonArray(existing[0].fasilitas, []);

    await pool.query(
      `UPDATE lapangan 
       SET nama = ?, jenis_id = ?, gambar = ?, gambar_list = ?, fasilitas = ?, jam_buka = ?, jam_tutup = ?, jam_mulai_lampu = ?, status = ?
       WHERE id = ?`,
      [
        validated.nama,
        validated.jenis_id,
        gambarPath,
        JSON.stringify(gambarList),
        JSON.stringify(fasilitasList),
        validated.jam_buka,
        validated.jam_tutup,
        validated.jam_mulai_lampu,
        validated.status,
        id
      ]
    );

    await logAudit({
      userId: req.user?.id,
      aksi: 'EDIT_LAPANGAN',
      keterangan: `Memperbarui lapangan "${validated.nama}"`
    });

    return successResponse(res, {
      id: parseInt(id, 10),
      ...validated,
      gambar: gambarPath,
      gambar_list: gambarList,
      fasilitas: fasilitasList
    }, 'Data lapangan berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const deleteLapangan = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query('SELECT nama FROM lapangan WHERE id = ?', [id]);
    const namaLapangan = existing[0]?.nama || `#${id}`;

    // Cek apakah ada booking aktif
    const [bookingCount] = await pool.query(
      `SELECT COUNT(*) as count FROM booking WHERE lapangan_id = ? AND status IN ('menunggu_pembayaran', 'dikonfirmasi')`,
      [id]
    );

    if (bookingCount[0].count > 0) {
      return errorResponse(
        res,
        'Lapangan tidak dapat dihapus karena masih memiliki jadwal booking aktif.',
        400
      );
    }

    await pool.query('DELETE FROM lapangan WHERE id = ?', [id]);

    await logAudit({
      userId: req.user?.id,
      aksi: 'HAPUS_LAPANGAN',
      keterangan: `Menghapus lapangan "${namaLapangan}"`
    });

    return successResponse(res, null, 'Lapangan berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
