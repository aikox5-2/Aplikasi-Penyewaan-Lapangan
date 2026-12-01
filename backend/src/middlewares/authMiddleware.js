import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import { errorResponse } from '../utils/response.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Akses ditolak. Token otentikasi tidak disediakan.', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');

    const [rows] = await pool.query(
      'SELECT id, nama, username, role, no_hp, email, alamat, bio, foto FROM users WHERE id = ? LIMIT 1',
      [decoded.id]
    );

    if (rows.length === 0) {
      return errorResponse(res, 'Pengguna tidak ditemukan atau sudah dihapus.', 401);
    }

    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 'Sesi telah berakhir. Silakan login kembali.', 401);
    }
    return errorResponse(res, 'Token tidak valid.', 401);
  }
};

export const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      const [rows] = await pool.query(
        'SELECT id, nama, username, role, no_hp, email, alamat, bio, foto FROM users WHERE id = ? LIMIT 1',
        [decoded.id]
      );
      if (rows.length > 0) {
        req.user = rows[0];
      }
    }
  } catch (e) {
    // Ignore invalid/expired token for optional auth
  }
  next();
};

export const authorize = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Tidak terotentikasi.', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(
        res,
        `Akses ditolak. Peran '${req.user.role}' tidak memiliki izin untuk fitur ini.`,
        403
      );
    }

    next();
  };
};
