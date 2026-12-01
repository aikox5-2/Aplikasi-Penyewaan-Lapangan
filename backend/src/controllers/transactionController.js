import pool from '../config/database.js';
import { transactionSchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logActivity } from '../utils/logger.js';
import fs from 'fs';
import path from 'path';

export const getTransactions = async (req, res, next) => {
  try {
    const {
      event_id,
      transaction_type,
      category_id,
      start_date,
      end_date,
      search,
      sort = 'date_desc',
      page = 1,
      limit = 10
    } = req.query;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = [];
    const params = [];

    if (event_id) {
      conditions.push('t.event_id = ?');
      params.push(event_id);
    }

    if (transaction_type && ['pemasukan', 'pengeluaran'].includes(transaction_type)) {
      conditions.push('t.transaction_type = ?');
      params.push(transaction_type);
    }

    if (category_id) {
      conditions.push('t.category_id = ?');
      params.push(category_id);
    }

    if (start_date) {
      conditions.push('t.transaction_date >= ?');
      params.push(start_date);
    }

    if (end_date) {
      conditions.push('t.transaction_date <= ?');
      params.push(end_date);
    }

    if (search) {
      conditions.push('(t.title LIKE ? OR t.receipt_number LIKE ? OR t.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 't.transaction_date DESC, t.id DESC';
    if (sort === 'date_asc') orderBy = 't.transaction_date ASC, t.id ASC';
    else if (sort === 'amount_desc') orderBy = 't.subtotal DESC';
    else if (sort === 'amount_asc') orderBy = 't.subtotal ASC';
    else if (sort === 'title_asc') orderBy = 't.title ASC';

    // Count query
    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM transactions t ${whereClause}`,
      params
    );
    const totalRecords = countRows[0].total;

    // Fetch transactions
    const query = `
      SELECT 
        t.*,
        e.name as event_name,
        c.name as category_name,
        c.color as category_color,
        c.type as category_type,
        u.name as user_name,
        (SELECT COUNT(*) FROM transaction_attachments ta WHERE ta.transaction_id = t.id) as attachment_count
      FROM transactions t
      JOIN events e ON t.event_id = e.id
      JOIN categories c ON t.category_id = c.id
      LEFT JOIN users u ON t.user_id = u.id
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(query, [...params, parseInt(limit, 10), parseInt(offset, 10)]);

    return successResponse(res, {
      transactions: rows,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalRecords,
        totalPages: Math.ceil(totalRecords / parseInt(limit, 10))
      }
    }, 'Data transaksi berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT 
        t.*,
        e.name as event_name,
        c.name as category_name,
        c.color as category_color,
        c.type as category_type,
        u.name as user_name
      FROM transactions t
      JOIN events e ON t.event_id = e.id
      JOIN categories c ON t.category_id = c.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE t.id = ?
      LIMIT 1
    `;

    const [rows] = await pool.query(query, [id]);
    if (rows.length === 0) {
      return errorResponse(res, 'Transaksi tidak ditemukan', 404);
    }

    const transaction = rows[0];

    // Fetch attachments
    const [attachments] = await pool.query(
      'SELECT * FROM transaction_attachments WHERE transaction_id = ? ORDER BY id DESC',
      [id]
    );

    transaction.attachments = attachments;

    return successResponse(res, transaction, 'Detail transaksi berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const createTransaction = async (req, res, next) => {
  try {
    const validated = transactionSchema.parse(req.body);

    // Verify event exists
    const [event] = await pool.query('SELECT id, name FROM events WHERE id = ?', [validated.event_id]);
    if (event.length === 0) {
      return errorResponse(res, 'Event tidak valid', 400);
    }

    // Verify category exists and matches transaction_type
    const [cat] = await pool.query('SELECT id, name, type FROM categories WHERE id = ?', [validated.category_id]);
    if (cat.length === 0) {
      return errorResponse(res, 'Kategori tidak valid', 400);
    }

    if (cat[0].type !== validated.transaction_type) {
      return errorResponse(
        res,
        `Kategori '${cat[0].name}' adalah kategori ${cat[0].type}, tidak cocok untuk transaksi berjenis ${validated.transaction_type}`,
        400
      );
    }

    // Calculate subtotal
    const calculatedSubtotal = validated.item_qty * validated.unit_price;

    const [result] = await pool.query(
      `INSERT INTO transactions 
       (event_id, category_id, user_id, title, transaction_type, item_qty, unit_price, subtotal, transaction_date, receipt_number, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        validated.event_id,
        validated.category_id,
        req.user.id,
        validated.title,
        validated.transaction_type,
        validated.item_qty,
        validated.unit_price,
        calculatedSubtotal,
        validated.transaction_date,
        validated.receipt_number || null,
        validated.description || null
      ]
    );

    const transactionId = result.insertId;

    // Handle file upload if present
    let attachment = null;
    if (req.file) {
      const filePath = `/uploads/${req.file.filename}`;
      const [attResult] = await pool.query(
        `INSERT INTO transaction_attachments (transaction_id, file_name, original_name, file_path, file_size, mime_type)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [transactionId, req.file.filename, req.file.originalname, filePath, req.file.size, req.file.mimetype]
      );
      attachment = {
        id: attResult.insertId,
        file_name: req.file.filename,
        original_name: req.file.originalname,
        file_path: filePath
      };
    }

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'TRANSACTION',
      entityId: transactionId,
      description: `Mencatat ${validated.transaction_type}: '${validated.title}' senilai Rp${calculatedSubtotal.toLocaleString('id-ID')}`,
      req
    });

    return successResponse(
      res,
      {
        id: transactionId,
        ...validated,
        subtotal: calculatedSubtotal,
        attachment
      },
      'Transaksi berhasil dicatat',
      201
    );
  } catch (error) {
    next(error);
  }
};

export const updateTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validated = transactionSchema.parse(req.body);

    const [existing] = await pool.query('SELECT * FROM transactions WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Transaksi tidak ditemukan', 404);
    }

    // Verify category matches type
    const [cat] = await pool.query('SELECT id, name, type FROM categories WHERE id = ?', [validated.category_id]);
    if (cat.length === 0) {
      return errorResponse(res, 'Kategori tidak valid', 400);
    }

    if (cat[0].type !== validated.transaction_type) {
      return errorResponse(
        res,
        `Kategori '${cat[0].name}' adalah kategori ${cat[0].type}, tidak cocok untuk transaksi berjenis ${validated.transaction_type}`,
        400
      );
    }

    const calculatedSubtotal = validated.item_qty * validated.unit_price;

    await pool.query(
      `UPDATE transactions 
       SET event_id = ?, category_id = ?, title = ?, transaction_type = ?, item_qty = ?, unit_price = ?,
           subtotal = ?, transaction_date = ?, receipt_number = ?, description = ?
       WHERE id = ?`,
      [
        validated.event_id,
        validated.category_id,
        validated.title,
        validated.transaction_type,
        validated.item_qty,
        validated.unit_price,
        calculatedSubtotal,
        validated.transaction_date,
        validated.receipt_number || null,
        validated.description || null,
        id
      ]
    );

    // If new file attached
    let attachment = null;
    if (req.file) {
      const filePath = `/uploads/${req.file.filename}`;
      const [attResult] = await pool.query(
        `INSERT INTO transaction_attachments (transaction_id, file_name, original_name, file_path, file_size, mime_type)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, req.file.filename, req.file.originalname, filePath, req.file.size, req.file.mimetype]
      );
      attachment = {
        id: attResult.insertId,
        file_name: req.file.filename,
        original_name: req.file.originalname,
        file_path: filePath
      };
    }

    await logActivity({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'TRANSACTION',
      entityId: parseInt(id, 10),
      description: `Memperbarui transaksi '${validated.title}'`,
      req
    });

    return successResponse(
      res,
      {
        id: parseInt(id, 10),
        ...validated,
        subtotal: calculatedSubtotal,
        attachment
      },
      'Transaksi berhasil diperbarui'
    );
  } catch (error) {
    next(error);
  }
};

export const deleteTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query('SELECT * FROM transactions WHERE id = ?', [id]);
    if (existing.length === 0) {
      return errorResponse(res, 'Transaksi tidak ditemukan', 404);
    }

    // Get attachments to delete files from disk
    const [attachments] = await pool.query('SELECT file_name FROM transaction_attachments WHERE transaction_id = ?', [id]);
    for (const att of attachments) {
      const filePath = path.resolve(process.cwd(), 'uploads', att.file_name);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.error('Failed to unlink file:', e);
        }
      }
    }

    await pool.query('DELETE FROM transactions WHERE id = ?', [id]);

    await logActivity({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'TRANSACTION',
      entityId: parseInt(id, 10),
      description: `Menghapus transaksi '${existing[0].title}' (Rp${parseFloat(existing[0].subtotal).toLocaleString('id-ID')})`,
      req
    });

    return successResponse(res, null, 'Transaksi berhasil dihapus');
  } catch (error) {
    next(error);
  }
};

export const deleteAttachment = async (req, res, next) => {
  try {
    const { attachmentId } = req.params;

    const [att] = await pool.query('SELECT * FROM transaction_attachments WHERE id = ?', [attachmentId]);
    if (att.length === 0) {
      return errorResponse(res, 'Lampiran tidak ditemukan', 404);
    }

    const filePath = path.resolve(process.cwd(), 'uploads', att[0].file_name);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (e) {
        console.error('Failed to unlink file:', e);
      }
    }

    await pool.query('DELETE FROM transaction_attachments WHERE id = ?', [attachmentId]);

    return successResponse(res, null, 'Lampiran berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
