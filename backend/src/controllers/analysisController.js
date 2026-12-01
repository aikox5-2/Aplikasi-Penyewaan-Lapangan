import pool from '../config/database.js';
import { successResponse } from '../utils/response.js';

export const getAnalysisSummary = async (req, res, next) => {
  try {
    const { event_id, start_date, end_date } = req.query;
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

    // Aggregates
    const [aggRows] = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pemasukan' THEN t.subtotal ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pengeluaran' THEN t.subtotal ELSE 0 END), 0) as total_expense,
        COUNT(t.id) as total_transactions,
        COALESCE(AVG(t.subtotal), 0) as avg_transaction_value
      FROM transactions t
      ${whereClause}`,
      params
    );

    const summary = aggRows[0];
    const totalIncome = parseFloat(summary.total_income || 0);
    const totalExpense = parseFloat(summary.total_expense || 0);
    const remainingBalance = totalIncome - totalExpense;
    const budgetStatus = remainingBalance > 0 ? 'SURPLUS' : remainingBalance === 0 ? 'IMPAS' : 'DEFISIT';

    // Largest expense
    const expenseWhere = whereClause 
      ? `${whereClause} AND t.transaction_type = 'pengeluaran'`
      : `WHERE t.transaction_type = 'pengeluaran'`;

    const [largestExpenseRows] = await pool.query(
      `SELECT t.*, c.name as category_name, e.name as event_name
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       JOIN events e ON t.event_id = e.id
       ${expenseWhere}
       ORDER BY t.subtotal DESC
       LIMIT 1`,
      params
    );

    // Smallest expense
    const [smallestExpenseRows] = await pool.query(
      `SELECT t.*, c.name as category_name, e.name as event_name
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       JOIN events e ON t.event_id = e.id
       ${expenseWhere}
       ORDER BY t.subtotal ASC
       LIMIT 1`,
      params
    );

    // Category breakdown
    const [catBreakdown] = await pool.query(
      `SELECT 
        c.id,
        c.name,
        c.color,
        COALESCE(SUM(t.subtotal), 0) as total_amount,
        COUNT(t.id) as count
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       ${expenseWhere}
       GROUP BY c.id
       ORDER BY total_amount DESC`,
      params
    );

    const categoriesWithShare = catBreakdown.map(cat => ({
      ...cat,
      total_amount: parseFloat(cat.total_amount),
      percentage: totalExpense > 0 ? parseFloat(((cat.total_amount / totalExpense) * 100).toFixed(2)) : 0
    }));

    const topCategory = categoriesWithShare[0] || null;
    const bottomCategory = categoriesWithShare.length > 0 ? categoriesWithShare[categoriesWithShare.length - 1] : null;

    // Budget target vs realization
    let budgetTarget = 0;
    if (event_id && event_id !== 'all') {
      const [ev] = await pool.query('SELECT budget_target FROM events WHERE id = ?', [event_id]);
      if (ev.length > 0) budgetTarget = parseFloat(ev[0].budget_target || 0);
    } else {
      const [ev] = await pool.query('SELECT SUM(budget_target) as total_target FROM events WHERE status != "draft"');
      budgetTarget = parseFloat(ev[0]?.total_target || 0);
    }

    return successResponse(res, {
      total_income: totalIncome,
      total_expense: totalExpense,
      remaining_balance: remainingBalance,
      budget_status: budgetStatus,
      total_transactions: summary.total_transactions,
      avg_transaction_value: parseFloat(parseFloat(summary.avg_transaction_value || 0).toFixed(2)),
      budget_target: budgetTarget,
      largest_expense: largestExpenseRows[0] || null,
      smallest_expense: smallestExpenseRows[0] || null,
      top_expense_category: topCategory,
      bottom_expense_category: bottomCategory,
      categories_breakdown: categoriesWithShare
    }, 'Analisis ringkasan berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getAnalysisExpenses = async (req, res, next) => {
  try {
    const { event_id } = req.query;
    const conditions = ["t.transaction_type = 'pengeluaran'"];
    const params = [];

    if (event_id && event_id !== 'all') {
      conditions.push('t.event_id = ?');
      params.push(event_id);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [rows] = await pool.query(
      `SELECT 
        c.name as category,
        c.color,
        COALESCE(SUM(t.subtotal), 0) as amount,
        COUNT(t.id) as count
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       ${whereClause}
       GROUP BY c.id
       ORDER BY amount DESC`,
      params
    );

    return successResponse(res, rows, 'Komposisi pengeluaran berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getAnalysisTrends = async (req, res, next) => {
  try {
    const { event_id } = req.query;
    const conditions = [];
    const params = [];

    if (event_id && event_id !== 'all') {
      conditions.push('t.event_id = ?');
      params.push(event_id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT 
        DATE_FORMAT(t.transaction_date, '%Y-%m-%d') as date,
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pemasukan' THEN t.subtotal ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pengeluaran' THEN t.subtotal ELSE 0 END), 0) as expense,
        (COALESCE(SUM(CASE WHEN t.transaction_type = 'pemasukan' THEN t.subtotal ELSE 0 END), 0) -
         COALESCE(SUM(CASE WHEN t.transaction_type = 'pengeluaran' THEN t.subtotal ELSE 0 END), 0)) as net_cashflow
       FROM transactions t
       ${whereClause}
       GROUP BY DATE_FORMAT(t.transaction_date, '%Y-%m-%d')
       ORDER BY date ASC`,
      params
    );

    return successResponse(res, rows, 'Tren analisis berhasil diambil');
  } catch (error) {
    next(error);
  }
};
