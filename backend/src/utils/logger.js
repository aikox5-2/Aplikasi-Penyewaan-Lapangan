import pool from '../config/database.js';

export const logActivity = async ({ userId = null, action, entityType, entityId = null, description = '', req = null }) => {
  try {
    let ipAddress = '127.0.0.1';
    if (req) {
      ipAddress = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1';
    }
    
    await pool.query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, description, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, action, entityType, entityId, description, ipAddress]
    );
  } catch (error) {
    console.error('[ActivityLog Error]', error.message);
  }
};
