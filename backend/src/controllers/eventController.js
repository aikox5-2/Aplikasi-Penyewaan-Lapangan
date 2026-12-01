import pool from '../config/database.js';
import { eventSchema } from '../validators/schemas.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logActivity } from '../utils/logger.js';

export const getEvents = async (req, res, next) => {
  try {
    const { search, status, sort = 'newest', page = 1, limit = 10 } = req.query;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(e.name LIKE ? OR e.location LIKE ? OR e.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status && ['draft', 'aktif', 'selesai'].includes(status)) {
      conditions.push('e.status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'e.created_at DESC';
    if (sort === 'oldest') orderBy = 'e.created_at ASC';
    else if (sort === 'budget_high') orderBy = 'e.budget_target DESC';
    else if (sort === 'budget_low') orderBy = 'e.budget_target ASC';
    else if (sort === 'name_asc') orderBy = 'e.name ASC';
    else if (sort === 'name_desc') orderBy = 'e.name DESC';

    // Count total
    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM events e ${whereClause}`,
      params
    );
    const totalRecords = countRows[0].total;

    // Fetch items with aggregates
    const query = `
      SELECT 
        e.*,
        u.name as creator_name,
        COALESCE(inc.total_income, 0) as total_income,
        COALESCE(exp.total_expense, 0) as total_expense,
        (COALESCE(inc.total_income, 0) - COALESCE(exp.total_expense, 0)) as remaining_balance,
        COALESCE(tx.tx_count, 0) as transaction_count
      FROM events e
      LEFT JOIN users u ON e.created_by = u.id
      LEFT JOIN (
        SELECT event_id, SUM(subtotal) as total_income
        FROM transactions
        WHERE transaction_type = 'pemasukan'
        GROUP BY event_id
      ) inc ON e.id = inc.event_id
      LEFT JOIN (
        SELECT event_id, SUM(subtotal) as total_expense
        FROM transactions
        WHERE transaction_type = 'pengeluaran'
        GROUP BY event_id
      ) exp ON e.id = exp.event_id
      LEFT JOIN (
        SELECT event_id, COUNT(*) as tx_count
        FROM transactions
        GROUP BY event_id
      ) tx ON e.id = tx.event_id
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(query, [...params, parseInt(limit, 10), parseInt(offset, 10)]);

    return successResponse(res, {
      events: rows,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalRecords,
        totalPages: Math.ceil(totalRecords / parseInt(limit, 10))
      }
    }, 'Data event berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [events] = await pool.query(
      `SELECT 
        e.*,
        u.name as creator_name,
        COALESCE(inc.total_income, 0) as total_income,
        COALESCE(exp.total_expense, 0) as total_expense,
        (COALESCE(inc.total_income, 0) - COALESCE(exp.total_expense, 0)) as remaining_balance,
        COALESCE(tx.tx_count, 0) as transaction_count
      FROM events e
      LEFT JOIN users u ON e.created_by = u.id
      LEFT JOIN (
        SELECT event_id, SUM(subtotal) as total_income
        FROM transactions
        WHERE transaction_type = 'pemasukan'
        GROUP BY event_id
      ) inc ON e.id = inc.event_id
      LEFT JOIN (
        SELECT event_id, SUM(subtotal) as total_expense
        FROM transactions
        WHERE transaction_type = 'pengeluaran'
        GROUP BY event_id
      ) exp ON e.id = exp.event_id
      LEFT JOIN (
        SELECT event_id, COUNT(*) as tx_count
        FROM transactions
        GROUP BY event_id
      ) tx ON e.id = tx.event_id
      WHERE e.id = ?
      LIMIT 1`,
      [id]
    );

    if (events.length === 0) {
      return errorResponse(res, 'Event tidak ditemukan', 404);
    }

    const event = events[0];
    const balance = parseFloat(event.remaining_balance || 0);
    const budgetStatus = balance > 0 ? 'SURPLUS' : balance === 0 ? 'IMPAS' : 'DEFISIT';

    return successResponse(res, {
      ...event,
      budget_status: budgetStatus
    }, 'Detail event berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const validated = eventSchema.parse(req.body);

    const [result] = await pool.query(
      `INSERT INTO events (name, description, location, start_date, end_date, budget_target, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        validated.name,
        validated.description || null,
        validated.location || null,
        validated.start_date,
        validated.end_date,
        validated.budget_target,
        validated.status,
        req.user.id
      ]
    );

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'EVENT',
      entityId: result.insertId,
      description: `Membuat event '${validated.name}'`,
      req
    });

    return successResponse(res, { id: result.insertId, ...validated }, 'Event berhasil ditambahkan', 201);
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validated = eventSchema.parse(req.body);

    const [check] = await pool.query('SELECT id, name FROM events WHERE id = ?', [id]);
    if (check.length === 0) {
      return errorResponse(res, 'Event tidak ditemukan', 404);
    }

    await pool.query(
      `UPDATE events 
       SET name = ?, description = ?, location = ?, start_date = ?, end_date = ?, budget_target = ?, status = ?
       WHERE id = ?`,
      [
        validated.name,
        validated.description || null,
        validated.location || null,
        validated.start_date,
        validated.end_date,
        validated.budget_target,
        validated.status,
        id
      ]
    );

    await logActivity({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'EVENT',
      entityId: parseInt(id, 10),
      description: `Memperbarui event '${validated.name}'`,
      req
    });

    return successResponse(res, { id: parseInt(id, 10), ...validated }, 'Event berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [check] = await pool.query('SELECT id, name FROM events WHERE id = ?', [id]);
    if (check.length === 0) {
      return errorResponse(res, 'Event tidak ditemukan', 404);
    }

    await pool.query('DELETE FROM events WHERE id = ?', [id]);

    await logActivity({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'EVENT',
      entityId: parseInt(id, 10),
      description: `Menghapus event '${check[0].name}' berserta transaksi terkait.`,
      req
    });

    return successResponse(res, null, 'Event berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
