import pool from '../config/database.js';

export const logAudit = async ({ userId, aksi, bookingId = null, keterangan = null }) => {
  try {
    if (!userId) return;
    await pool.query(
      `INSERT INTO audit_log (user_id, aksi, booking_id, keterangan) VALUES (?, ?, ?, ?)`,
      [userId, aksi, bookingId, keterangan]
    );
  } catch (error) {
    console.error('[AuditLog Error]', error.message);
  }
};
