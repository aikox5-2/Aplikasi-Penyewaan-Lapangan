import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import { userManageSchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';

export const getUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const conditions = [];
    const params = [];

    // Jika Petugas yang memanggil, hanya boleh melihat role penyewa
    if (req.user.role === 'petugas') {
      conditions.push('role = "penyewa"');
    } else if (role) {
      conditions.push('role = ?');
      params.push(role);
    }

    if (search) {
      conditions.push('(nama LIKE ? OR username LIKE ? OR no_hp LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT id, nama, username, role, no_hp, created_at 
       FROM users 
       ${whereClause} 
       ORDER BY role ASC, nama ASC`,
      params
    );

    return successResponse(res, rows, 'Daftar pengguna berhasil dimuat');
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT id, nama, username, role, no_hp, created_at FROM users WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return errorResponse(res, 'Pengguna tidak ditemukan', 404);
    }

    return successResponse(res, rows[0], 'Detail pengguna berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const validated = userManageSchema.parse(req.body);

    if (!validated.password) {
      return errorResponse(res, 'Password wajib diisi untuk pengguna baru', 400);
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [validated.username]);
    if (existing.length > 0) {
      return errorResponse(res, 'Username sudah digunakan', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(validated.password, salt);

    const [result] = await pool.query(
      'INSERT INTO users (nama, username, password, role, no_hp) VALUES (?, ?, ?, ?, ?)',
      [validated.nama, validated.username, hashedPassword, validated.role, validated.no_hp || null]
    );

    await logAudit({
      userId: req.user?.id,
      aksi: 'TAMBAH_USER',
      keterangan: `Menambahkan user "${validated.nama}" (${validated.role})`
    });

    return successResponse(res, {
      id: result.insertId,
      nama: validated.nama,
      username: validated.username,
      role: validated.role,
      no_hp: validated.no_hp
    }, 'Pengguna berhasil dibuat', 201);
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validated = userManageSchema.parse(req.body);

    const [existing] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Pengguna tidak ditemukan', 404);
    }

    // Cek duplikasi username jika username berubah
    if (validated.username !== existing[0].username) {
      const [dup] = await pool.query('SELECT id FROM users WHERE username = ? AND id != ?', [validated.username, id]);
      if (dup.length > 0) {
        return errorResponse(res, 'Username sudah digunakan', 409);
      }
    }

    let passwordHash = existing[0].password;
    if (validated.password && validated.password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(validated.password, salt);
    }

    await pool.query(
      'UPDATE users SET nama = ?, username = ?, password = ?, role = ?, no_hp = ? WHERE id = ?',
      [validated.nama, validated.username, passwordHash, validated.role, validated.no_hp || null, id]
    );

    await logAudit({
      userId: req.user?.id,
      aksi: 'EDIT_USER',
      keterangan: `Memperbarui user "${validated.nama}" (${validated.role})`
    });

    return successResponse(res, {
      id: parseInt(id, 10),
      nama: validated.nama,
      username: validated.username,
      role: validated.role,
      no_hp: validated.no_hp
    }, 'Pengguna berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (parseInt(id, 10) === req.user.id) {
      return errorResponse(res, 'Anda tidak dapat menghapus akun Anda sendiri.', 400);
    }

    const [existing] = await pool.query('SELECT id, nama FROM users WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Pengguna tidak ditemukan', 404);
    }

    await pool.query('DELETE FROM users WHERE id = ?', [id]);

    await logAudit({
      userId: req.user?.id,
      aksi: 'HAPUS_USER',
      keterangan: `Menghapus user "${existing[0].nama}"`
    });

    return successResponse(res, null, 'Pengguna berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
