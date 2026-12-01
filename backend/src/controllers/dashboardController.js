import pool from '../config/database.js';
import { successResponse } from '../utils/response.js';

// Helper to build date/event filter conditions
const buildFilterConditions = (query) => {
  const { event_id, period, start_date, end_date } = query;
  const conditions = [];
  const params = [];

  if (event_id && event_id !== 'all') {
    conditions.push('t.event_id = ?');
    params.push(event_id);
  }

  if (start_date && end_date) {
    conditions.push('t.transaction_date BETWEEN ? AND ?');
    params.push(start_date, end_date);
  } else if (period === 'today') {
    conditions.push('t.transaction_date = CURDATE()');
  } else if (period === 'week') {
    conditions.push('YEARWEEK(t.transaction_date, 1) = YEARWEEK(CURDATE(), 1)');
  } else if (period === 'month') {
    conditions.push('MONTH(t.transaction_date) = MONTH(CURDATE()) AND YEAR(t.transaction_date) = YEAR(CURDATE())');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereClause, params };
};

export const getDashboardSummary = async (req, res, next) => {
  try {
    const { whereClause, params } = buildFilterConditions(req.query);

    const query = `
      SELECT 
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pemasukan' THEN t.subtotal ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pengeluaran' THEN t.subtotal ELSE 0 END), 0) as total_expense,
        COUNT(t.id) as total_transactions,
        COUNT(CASE WHEN t.transaction_type = 'pemasukan' THEN 1 END) as income_count,
        COUNT(CASE WHEN t.transaction_type = 'pengeluaran' THEN 1 END) as expense_count
      FROM transactions t
      ${whereClause}
    `;

    const [rows] = await pool.query(query, params);
    const summary = rows[0];

    const totalIncome = parseFloat(summary.total_income || 0);
    const totalExpense = parseFloat(summary.total_expense || 0);
    const remainingBalance = totalIncome - totalExpense;

    let budgetStatus = 'IMPAS';
    if (remainingBalance > 0) budgetStatus = 'SURPLUS';
    else if (remainingBalance < 0) budgetStatus = 'DEFISIT';

    // Target budget from event (if filtered by event, else sum of active events)
    let budgetTarget = 0;
    if (req.query.event_id && req.query.event_id !== 'all') {
      const [ev] = await pool.query('SELECT budget_target FROM events WHERE id = ?', [req.query.event_id]);
      if (ev.length > 0) budgetTarget = parseFloat(ev[0].budget_target || 0);
    } else {
      const [ev] = await pool.query('SELECT SUM(budget_target) as total_target FROM events WHERE status != "draft"');
      budgetTarget = parseFloat(ev[0]?.total_target || 0);
    }

    const budgetUtilization = budgetTarget > 0 ? Math.min(100, (totalExpense / budgetTarget) * 100) : 0;

    return successResponse(res, {
      total_income: totalIncome,
      total_expense: totalExpense,
      remaining_balance: remainingBalance,
      budget_status: budgetStatus,
      total_transactions: summary.total_transactions,
      income_count: summary.income_count,
      expense_count: summary.expense_count,
      budget_target: budgetTarget,
      budget_utilization: parseFloat(budgetUtilization.toFixed(1))
    }, 'Ringkasan dashboard berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getDashboardCharts = async (req, res, next) => {
  try {
    const { whereClause, params } = buildFilterConditions(req.query);

    // 1. Line Chart: Trend by date
    const trendQuery = `
      SELECT 
        DATE_FORMAT(t.transaction_date, '%Y-%m-%d') as date,
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pemasukan' THEN t.subtotal ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN t.transaction_type = 'pengeluaran' THEN t.subtotal ELSE 0 END), 0) as expense
      FROM transactions t
      ${whereClause}
      GROUP BY DATE_FORMAT(t.transaction_date, '%Y-%m-%d')
      ORDER BY date ASC
    `;
    const [trendRows] = await pool.query(trendQuery, params);

    // 2. Pie Chart: Expenses by category
    const categoryWhere = whereClause 
      ? `${whereClause} AND t.transaction_type = 'pengeluaran'`
      : `WHERE t.transaction_type = 'pengeluaran'`;

    const categoryQuery = `
      SELECT 
        c.name,
        c.color,
        COALESCE(SUM(t.subtotal), 0) as value,
        COUNT(t.id) as count
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      ${categoryWhere}
      GROUP BY c.id
      ORDER BY value DESC
    `;
    const [categoryRows] = await pool.query(categoryQuery, params);

    // Calculate percentage for categories
    const totalExpense = categoryRows.reduce((acc, curr) => acc + parseFloat(curr.value || 0), 0);
    const categoryWithPercent = categoryRows.map(cat => ({
      ...cat,
      value: parseFloat(cat.value),
      percentage: totalExpense > 0 ? parseFloat(((cat.value / totalExpense) * 100).toFixed(2)) : 0
    }));

    return successResponse(res, {
      trend_chart: trendRows,
      category_pie: categoryWithPercent,
      total_expense: totalExpense
    }, 'Data grafik dashboard berhasil diambil');
  } catch (error) {
    next(error);
  }
};

export const getRecentTransactions = async (req, res, next) => {
  try {
    const { whereClause, params } = buildFilterConditions(req.query);

    const query = `
      SELECT 
        t.id,
        t.title,
        t.transaction_type,
        t.subtotal,
        t.item_qty,
        t.unit_price,
        t.transaction_date,
        t.receipt_number,
        c.name as category_name,
        c.color as category_color,
        e.name as event_name
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      JOIN events e ON t.event_id = e.id
      ${whereClause}
      ORDER BY t.transaction_date DESC, t.id DESC
      LIMIT 8
    `;

    const [rows] = await pool.query(query, params);

    return successResponse(res, rows, 'Transaksi terkini berhasil diambil');
  } catch (error) {
    next(error);
  }
};
