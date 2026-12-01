import pool from '../config/database.js';
import { categorySchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logActivity } from '../utils/logger.js';

export const getCategories = async (req, res, next) => {
  try {
    const { type, search } = req.query;
    const conditions = [];
    const params = [];

    if (type && ['pemasukan', 'pengeluaran'].includes(type)) {
      conditions.push('c.type = ?');
      params.push(type);
    }

    if (search) {
      conditions.push('(c.name LIKE ? OR c.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        c.*,
        COUNT(t.id) as transaction_count,
        COALESCE(SUM(t.subtotal), 0) as total_amount
      FROM categories c
      LEFT JOIN transactions t ON c.id = t.category_id
      ${whereClause}
      GROUP BY c.id
      ORDER BY c.type ASC, c.name ASC
    `;

    const [rows] = await pool.query(query, params);

    return successResponse(res, rows, 'Data kategori berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (rows.length === 0) {
      return errorResponse(res, 'Kategori tidak ditemukan', 404);
    }
    return successResponse(res, rows[0], 'Detail kategori berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const validated = categorySchema.parse(req.body);

    // Check duplicate
    const [existing] = await pool.query(
      'SELECT id FROM categories WHERE name = ? AND type = ?',
      [validated.name, validated.type]
    );

    if (existing.length > 0) {
      return errorResponse(res, `Kategori '${validated.name}' dengan jenis '${validated.type}' sudah ada.`, 409);
    }

    const [result] = await pool.query(
      'INSERT INTO categories (name, type, description, color) VALUES (?, ?, ?, ?)',
      [validated.name, validated.type, validated.description || null, validated.color || '#4F46E5']
    );

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'CATEGORY',
      entityId: result.insertId,
      description: `Membuat kategori '${validated.name}' (${validated.type})`,
      req
    });

    return successResponse(res, { id: result.insertId, ...validated }, 'Kategori berhasil ditambahkan', 201);
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validated = categorySchema.parse(req.body);

    const [check] = await pool.query('SELECT id, name FROM categories WHERE id = ?', [id]);
    if (check.length === 0) {
      return errorResponse(res, 'Kategori tidak ditemukan', 404);
    }

    // Check duplicate name
    const [existing] = await pool.query(
      'SELECT id FROM categories WHERE name = ? AND type = ? AND id != ?',
      [validated.name, validated.type, id]
    );

    if (existing.length > 0) {
      return errorResponse(res, `Kategori '${validated.name}' dengan jenis '${validated.type}' sudah ada.`, 409);
    }

    await pool.query(
      'UPDATE categories SET name = ?, type = ?, description = ?, color = ? WHERE id = ?',
      [validated.name, validated.type, validated.description || null, validated.color || '#4F46E5', id]
    );

    await logActivity({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'CATEGORY',
      entityId: parseInt(id, 10),
      description: `Memperbarui kategori '${validated.name}'`,
      req
    });

    return successResponse(res, { id: parseInt(id, 10), ...validated }, 'Kategori berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [check] = await pool.query('SELECT id, name FROM categories WHERE id = ?', [id]);
    if (check.length === 0) {
      return errorResponse(res, 'Kategori tidak ditemukan', 404);
    }

    // Check if category is used in transactions
    const [txCount] = await pool.query('SELECT COUNT(*) as count FROM transactions WHERE category_id = ?', [id]);
    if (txCount[0].count > 0) {
      return errorResponse(
        res,
        `Kategori '${check[0].name}' tidak dapat dihapus karena masih digunakan oleh ${txCount[0].count} transaksi.`,
        400
      );
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [id]);

    await logActivity({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'CATEGORY',
      entityId: parseInt(id, 10),
      description: `Menghapus kategori '${check[0].name}'`,
      req
    });

    return successResponse(res, null, 'Kategori berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
