import pool from '../config/database.js';
import { successResponse } from '../utils/response.js';

export const getAuditLogs = async (req, res, next) => {
  try {
    const { aksi, user_id, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = ["a.aksi != 'LOGIN'"];
    const params = [];

    if (aksi) {
      conditions.push('a.aksi LIKE ?');
      params.push(`%${aksi}%`);
    }

    if (user_id) {
      conditions.push('a.user_id = ?');
      params.push(user_id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM audit_log a ${whereClause}`,
      params
    );
    const totalRecords = countRows[0].total;

    const query = `
      SELECT 
        a.*,
        u.nama as user_nama,
        u.username as user_username,
        u.role as user_role,
        b.kode_booking,
        l.nama as nama_lapangan
      FROM audit_log a
      LEFT JOIN users u ON a.user_id = u.id
      LEFT JOIN booking b ON a.booking_id = b.id
      LEFT JOIN lapangan l ON b.lapangan_id = l.id
      ${whereClause}
      ORDER BY a.waktu DESC, a.id DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(query, [...params, parseInt(limit, 10), parseInt(offset, 10)]);

    return successResponse(res, {
      logs: rows,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalRecords,
        totalPages: Math.ceil(totalRecords / parseInt(limit, 10))
      }
    }, 'Audit log berhasil dimuat');
  } catch (error) {
    next(error);
  }
};
