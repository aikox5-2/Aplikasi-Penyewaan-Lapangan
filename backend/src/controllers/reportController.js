import pool from '../config/database.js';
import { successResponse, errorResponse } from '../utils/response.js';

export const getReportSummary = async (req, res, next) => {
  try {
    const { event_id, start_date, end_date, transaction_type } = req.query;

    const conditions = [];
    const params = [];

    if (event_id && event_id !== 'all') {
      conditions.push('t.event_id = ?');
      params.push(event_id);
    }

    if (transaction_type && ['pemasukan', 'pengeluaran'].includes(transaction_type)) {
      conditions.push('t.transaction_type = ?');
      params.push(transaction_type);
    }

    if (start_date) {
      conditions.push('t.transaction_date >= ?');
      params.push(start_date);
    }

    if (end_date) {
      conditions.push('t.transaction_date <= ?');
      params.push(end_date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Aggregates
    const [summaryRows] = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pemasukan' THEN t.subtotal ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pengeluaran' THEN t.subtotal ELSE 0 END), 0) as total_expense,
        COUNT(t.id) as total_transactions,
        COUNT(CASE WHEN t.transaction_type = 'pemasukan' THEN 1 END) as income_count,
        COUNT(CASE WHEN t.transaction_type = 'pengeluaran' THEN 1 END) as expense_count
       FROM transactions t
       ${whereClause}`,
      params
    );

    const summary = summaryRows[0];
    const totalIncome = parseFloat(summary.total_income || 0);
    const totalExpense = parseFloat(summary.total_expense || 0);
    const remainingBalance = totalIncome - totalExpense;
    const budgetStatus = remainingBalance > 0 ? 'SURPLUS' : remainingBalance === 0 ? 'IMPAS' : 'DEFISIT';

    // Event info
    let eventInfo = null;
    if (event_id && event_id !== 'all') {
      const [events] = await pool.query('SELECT * FROM events WHERE id = ?', [event_id]);
      if (events.length > 0) {
        eventInfo = events[0];
      }
    }

    return successResponse(res, {
      event: eventInfo,
      total_income: totalIncome,
      total_expense: totalExpense,
      remaining_balance: remainingBalance,
      budget_status: budgetStatus,
      total_transactions: summary.total_transactions,
      income_count: summary.income_count,
      expense_count: summary.expense_count,
      generated_at: new Date().toISOString()
    }, 'Ringkasan laporan keuangan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getReportTransactions = async (req, res, next) => {
  try {
    const { event_id, start_date, end_date, transaction_type } = req.query;

    const conditions = [];
    const params = [];

    if (event_id && event_id !== 'all') {
      conditions.push('t.event_id = ?');
      params.push(event_id);
    }

    if (transaction_type && ['pemasukan', 'pengeluaran'].includes(transaction_type)) {
      conditions.push('t.transaction_type = ?');
      params.push(transaction_type);
    }

    if (start_date) {
      conditions.push('t.transaction_date >= ?');
      params.push(start_date);
    }

    if (end_date) {
      conditions.push('t.transaction_date <= ?');
      params.push(end_date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        t.id,
        t.receipt_number,
        t.title,
        t.transaction_type,
        t.item_qty,
        t.unit_price,
        t.subtotal,
        t.transaction_date,
        t.description,
        c.name as category_name,
        e.name as event_name,
        u.name as creator_name
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      JOIN events e ON t.event_id = e.id
      LEFT JOIN users u ON t.user_id = u.id
      ${whereClause}
      ORDER BY t.transaction_date ASC, t.id ASC
    `;

    const [rows] = await pool.query(query, params);

    return successResponse(res, rows, 'Daftar transaksi laporan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getReportExport = async (req, res, next) => {
  try {
    const { event_id, start_date, end_date, format = 'csv' } = req.query;

    const conditions = [];
    const params = [];

    if (event_id && event_id !== 'all') {
      conditions.push('t.event_id = ?');
      params.push(event_id);
    }
    if (start_date) {
      conditions.push('t.transaction_date >= ?');
      params.push(start_date);
    }
    if (end_date) {
      conditions.push('t.transaction_date <= ?');
      params.push(end_date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        t.id,
        t.receipt_number,
        t.transaction_date,
        e.name as event_name,
        t.title,
        c.name as category_name,
        t.transaction_type,
        t.item_qty,
        t.unit_price,
        t.subtotal,
        t.description
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      JOIN events e ON t.event_id = e.id
      ${whereClause}
      ORDER BY t.transaction_date ASC, t.id ASC
    `;

    const [rows] = await pool.query(query, params);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="laporan-keuangan-event.csv"');

      // BOM for Excel utf-8 recognition
      let csvContent = '\uFEFF';
      csvContent += 'No,Nomor Bukti,Tanggal,Event,Pos Anggaran,Kategori,Jenis,Jumlah Satuan,Harga Satuan (Rp),Subtotal (Rp),Keterangan\r\n';

      rows.forEach((row, index) => {
        const line = [
          index + 1,
          `"${(row.receipt_number || '-').replace(/"/g, '""')}"`,
          `"${row.transaction_date}"`,
          `"${(row.event_name || '').replace(/"/g, '""')}"`,
          `"${(row.title || '').replace(/"/g, '""')}"`,
          `"${(row.category_name || '').replace(/"/g, '""')}"`,
          `"${row.transaction_type.toUpperCase()}"`,
          row.item_qty,
          row.unit_price,
          row.subtotal,
          `"${(row.description || '-').replace(/"/g, '""')}"`
        ].join(',');
        csvContent += line + '\r\n';
      });

      return res.send(csvContent);
    }

    return successResponse(res, rows, 'Data export siap');
  } catch (error) {
    next(error);
  }
};
