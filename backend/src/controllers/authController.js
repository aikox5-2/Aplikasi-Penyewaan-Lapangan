import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import pool from '../config/database.js';
import { registerSchema, loginSchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logAudit } from '../utils/auditLogger.js';

export const register = async (req, res, next) => {
  try {
    const validated = registerSchema.parse(req.body);

    // Cek username unik
    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [validated.username]);
    if (existing.length > 0) {
      return errorResponse(res, 'Username sudah digunakan. Silakan gunakan username lain.', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(validated.password, salt);

    // Role registrasi publik dipaksa 'penyewa'
    const [result] = await pool.query(
      'INSERT INTO users (nama, username, password, role, no_hp) VALUES (?, ?, ?, "penyewa", ?)',
      [validated.nama, validated.username, hashedPassword, validated.no_hp]
    );

    const newUserId = result.insertId;

    await logAudit({
      userId: newUserId,
      aksi: 'REGISTRASI_PENYEWA'
    });

    const token = jwt.sign(
      {
        id: newUserId,
        role: 'penyewa'
      },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    const newUser = {
      id: newUserId,
      nama: validated.nama,
      username: validated.username,
      role: 'penyewa',
      no_hp: validated.no_hp,
      email: null,
      alamat: null,
      bio: null,
      foto: null
    };

    return successResponse(res, {
      token,
      user: newUser
    }, 'Registrasi berhasil! Selamat datang.', 201);
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const validated = loginSchema.parse(req.body);

    const [users] = await pool.query(
      'SELECT id, nama, username, password, role, no_hp, email, alamat, bio, foto FROM users WHERE username = ? LIMIT 1',
      [validated.username]
    );

    if (users.length === 0) {
      return errorResponse(res, 'Username atau password salah.', 401);
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(validated.password, user.password);

    if (!isMatch) {
      return errorResponse(res, 'Username atau password salah.', 401);
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role
      },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    await logAudit({
      userId: user.id,
      aksi: 'LOGIN'
    });

    return successResponse(res, {
      token,
      user: {
        id: user.id,
        nama: user.nama,
        username: user.username,
        role: user.role,
        no_hp: user.no_hp,
        email: user.email,
        alamat: user.alamat,
        bio: user.bio,
        foto: user.foto
      }
    }, 'Login berhasil');
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    return successResponse(res, {
      user: req.user
    }, 'Profil pengguna berhasil dimuat');
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { nama, no_hp, email, alamat, bio, remove_foto } = req.body;

    if (!nama || !nama.trim()) {
      return errorResponse(res, 'Nama lengkap wajib diisi.', 400);
    }

    const [existingRows] = await pool.query('SELECT foto FROM users WHERE id = ? LIMIT 1', [userId]);
    const oldFoto = existingRows[0]?.foto || null;
    let newFoto = oldFoto;

    if (req.file) {
      newFoto = `/uploads/profile/${req.file.filename}`;
    } else if (remove_foto === '1') {
      newFoto = null;
    }

    if ((req.file || remove_foto === '1') && oldFoto && oldFoto.startsWith('/uploads/')) {
      const oldPath = path.resolve(process.cwd(), oldFoto.slice(1));
      if (fs.existsSync(oldPath)) {
        try { fs.unlinkSync(oldPath); } catch (e) {}
      }
    }

    await pool.query(
      `UPDATE users SET nama = ?, no_hp = ?, email = ?, alamat = ?, bio = ?, foto = ? WHERE id = ?`,
      [
        nama.trim(),
        no_hp || null,
        email || null,
        alamat || null,
        bio || null,
        newFoto,
        userId
      ]
    );

    const [updatedRows] = await pool.query(
      'SELECT id, nama, username, role, no_hp, email, alamat, bio, foto FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    await logAudit({
      userId,
      aksi: 'UPDATE_PROFIL',
      keterangan: `Memperbarui profil akun "${nama.trim()}"`
    });

    return successResponse(res, { user: updatedRows[0] }, 'Profil berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await logAudit({
        userId: req.user.id,
        aksi: 'LOGOUT'
      });
    }
    return successResponse(res, null, 'Logout berhasil');
  } catch (error) {
    next(error);
  }
};
