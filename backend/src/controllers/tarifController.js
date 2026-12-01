import pool from '../config/database.js';
import { tarifSchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';

export const getTarif = async (req, res, next) => {
  try {
    const { lapangan_id } = req.query;
    const conditions = [];
    const params = [];

    if (lapangan_id) {
      conditions.push('t.lapangan_id = ?');
      params.push(lapangan_id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT t.*, l.nama as lapangan_nama, j.nama as jenis_nama
      FROM tarif t
      JOIN lapangan l ON t.lapangan_id = l.id
      JOIN jenis_lapangan j ON l.jenis_id = j.id
      ${whereClause}
      ORDER BY l.nama ASC, t.tipe_hari ASC, t.pakai_lampu ASC
    `;

    const [rows] = await pool.query(query, params);
    return successResponse(res, rows, 'Data tarif berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getTarifByLapangan = async (req, res, next) => {
  try {
    const { lapanganId } = req.params;

    const [lapangan] = await pool.query('SELECT id, nama, jam_mulai_lampu FROM lapangan WHERE id = ?', [lapanganId]);
    if (lapangan.length === 0) {
      return errorResponse(res, 'Lapangan tidak ditemukan', 404);
    }

    const [tarifRows] = await pool.query(
      'SELECT * FROM tarif WHERE lapangan_id = ? ORDER BY tipe_hari ASC, pakai_lampu ASC',
      [lapanganId]
    );

    return successResponse(res, {
      lapangan: lapangan[0],
      tarif: tarifRows
    }, 'Tarif lapangan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const saveTarif = async (req, res, next) => {
  try {
    const validated = tarifSchema.parse(req.body);

    // Upsert tarif: jika sudah ada kombinasi (lapangan_id, tipe_hari, pakai_lampu), perbarui harganya
    const [result] = await pool.query(
      `INSERT INTO tarif (lapangan_id, tipe_hari, pakai_lampu, harga_per_jam)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE harga_per_jam = VALUES(harga_per_jam)`,
      [validated.lapangan_id, validated.tipe_hari, validated.pakai_lampu, validated.harga_per_jam]
    );

    await logAudit({
      userId: req.user?.id,
      aksi: 'SIMPAN_TARIF',
      keterangan: `Tarif lapangan #${validated.lapangan_id} (${validated.tipe_hari}, ${validated.pakai_lampu ? 'Malam' : 'Siang'}) = Rp${validated.harga_per_jam}`
    });

    return successResponse(res, {
      id: result.insertId || undefined,
      ...validated
    }, 'Tarif lapangan berhasil disimpan');
  } catch (error) {
    next(error);
  }
};

export const deleteTarif = async (req, res, next) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM tarif WHERE id = ?', [id]);

    await logAudit({
      userId: req.user?.id,
      aksi: 'HAPUS_TARIF',
      keterangan: `Menghapus tarif #${id}`
    });

    return successResponse(res, null, 'Tarif berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
