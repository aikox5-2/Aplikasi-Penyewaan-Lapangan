import pool from '../config/database.js';
import { jenisLapanganSchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';

export const getJenisLapangan = async (req, res, next) => {
  try {
    const { search } = req.query;
    let query = `
      SELECT j.*, COUNT(l.id) as total_lapangan
      FROM jenis_lapangan j
      LEFT JOIN lapangan l ON j.id = l.jenis_id
    `;
    const params = [];

    if (search) {
      query += ` WHERE j.nama LIKE ?`;
      params.push(`%${search}%`);
    }

    query += ` GROUP BY j.id ORDER BY j.nama ASC`;

    const [rows] = await pool.query(query, params);
    return successResponse(res, rows, 'Daftar jenis lapangan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const createJenisLapangan = async (req, res, next) => {
  try {
    const validated = jenisLapanganSchema.parse(req.body);

    const [existing] = await pool.query('SELECT id FROM jenis_lapangan WHERE nama = ?', [validated.nama]);
    if (existing.length > 0) {
      return errorResponse(res, 'Jenis lapangan ini sudah ada.', 409);
    }

    const [result] = await pool.query('INSERT INTO jenis_lapangan (nama) VALUES (?)', [validated.nama]);

    await logAudit({
      userId: req.user?.id,
      aksi: 'TAMBAH_JENIS_LAPANGAN',
      keterangan: `Menambahkan jenis lapangan "${validated.nama}"`
    });

    return successResponse(res, { id: result.insertId, nama: validated.nama }, 'Jenis lapangan berhasil ditambahkan', 201);
  } catch (error) {
    next(error);
  }
};

export const updateJenisLapangan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validated = jenisLapanganSchema.parse(req.body);

    const [existing] = await pool.query('SELECT id FROM jenis_lapangan WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Jenis lapangan tidak ditemukan', 404);
    }

    await pool.query('UPDATE jenis_lapangan SET nama = ? WHERE id = ?', [validated.nama, id]);

    await logAudit({
      userId: req.user?.id,
      aksi: 'EDIT_JENIS_LAPANGAN',
      keterangan: `Memperbarui jenis lapangan menjadi "${validated.nama}"`
    });

    return successResponse(res, { id: parseInt(id, 10), nama: validated.nama }, 'Jenis lapangan berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const deleteJenisLapangan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [existing] = await pool.query('SELECT nama FROM jenis_lapangan WHERE id = ?', [id]);
    const namaJenis = existing[0]?.nama || `#${id}`;

    // Cek apakah jenis lapangan masih digunakan oleh lapangan
    const [lapanganRows] = await pool.query('SELECT COUNT(*) as count FROM lapangan WHERE jenis_id = ?', [id]);
    if (lapanganRows[0].count > 0) {
      return errorResponse(
        res,
        `Jenis lapangan tidak dapat dihapus karena masih digunakan oleh ${lapanganRows[0].count} data lapangan.`,
        400
      );
    }

    await pool.query('DELETE FROM jenis_lapangan WHERE id = ?', [id]);

    await logAudit({
      userId: req.user?.id,
      aksi: 'HAPUS_JENIS_LAPANGAN',
      keterangan: `Menghapus jenis lapangan "${namaJenis}"`
    });

    return successResponse(res, null, 'Jenis lapangan berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
