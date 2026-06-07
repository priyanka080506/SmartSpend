const { query } = require('../config/database');
const { getCacheManager } = require('../cache/CacheManager');
const { logActivity } = require('../utils/activityLogger');

function buildExpenseFilters(userId, filters) {
  const conditions = ['e.user_id = ?'];
  const params = [userId];

  if (filters.startDate) {
    conditions.push('e.expense_date >= ?');
    params.push(filters.startDate);
  }
  if (filters.endDate) {
    conditions.push('e.expense_date <= ?');
    params.push(filters.endDate);
  }
  if (filters.categoryId) {
    conditions.push('e.category_id = ?');
    params.push(filters.categoryId);
  }
  if (filters.minAmount) {
    conditions.push('e.amount >= ?');
    params.push(filters.minAmount);
  }
  if (filters.maxAmount) {
    conditions.push('e.amount <= ?');
    params.push(filters.maxAmount);
  }
  if (filters.keyword) {
    conditions.push('e.description LIKE ?');
    params.push(`%${filters.keyword}%`);
  }

  return { where: conditions.join(' AND '), params };
}

async function createExpense(req, res, next) {
  try {
    const { category_id, amount, description, payment_method, expense_date } = req.body;
    const userId = req.user.id;

    const result = await query(
      `INSERT INTO expenses (user_id, category_id, amount, description, payment_method, expense_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, category_id, amount, description || null, payment_method || 'cash', expense_date]
    );

    getCacheManager().invalidateUser(userId);
    await logActivity(userId, 'EXPENSE_CREATED', 'expense', result.insertId, { amount }, req.ip);

    const expense = await getExpenseById(result.insertId, userId);
    res.status(201).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
}

async function getExpenseById(id, userId) {
  const rows = await query(
    `SELECT e.*, c.name as category_name, c.color as category_color
     FROM expenses e JOIN categories c ON e.category_id = c.id
     WHERE e.id = ? AND e.user_id = ?`,
    [id, userId]
  );
  return rows[0];
}

async function getExpenses(req, res, next) {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const filters = {
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      categoryId: req.query.categoryId,
      minAmount: req.query.minAmount,
      maxAmount: req.query.maxAmount,
      keyword: req.query.keyword,
    };

    const { where, params } = buildExpenseFilters(userId, filters);

    const [expenses, countResult] = await Promise.all([
      query(
        `SELECT e.*, c.name as category_name, c.color as category_color, c.icon as category_icon
         FROM expenses e JOIN categories c ON e.category_id = c.id
         WHERE ${where} ORDER BY e.expense_date DESC, e.id DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      ),
      query(`SELECT COUNT(*) as total FROM expenses e WHERE ${where}`, params),
    ]);

    res.json({
      success: true,
      data: expenses,
      pagination: { page, limit, total: countResult[0].total, totalPages: Math.ceil(countResult[0].total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

async function getExpense(req, res, next) {
  try {
    const expense = await getExpenseById(req.params.id, req.user.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }
    res.json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
}

async function updateExpense(req, res, next) {
  try {
    const { category_id, amount, description, payment_method, expense_date } = req.body;
    const userId = req.user.id;
    const id = req.params.id;

    const existing = await getExpenseById(id, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    await query(
      `UPDATE expenses SET category_id = COALESCE(?, category_id), amount = COALESCE(?, amount),
       description = COALESCE(?, description), payment_method = COALESCE(?, payment_method),
       expense_date = COALESCE(?, expense_date) WHERE id = ? AND user_id = ?`,
      [category_id, amount, description, payment_method, expense_date, id, userId]
    );

    getCacheManager().invalidateUser(userId);
    await logActivity(userId, 'EXPENSE_UPDATED', 'expense', id, null, req.ip);

    const expense = await getExpenseById(id, userId);
    res.json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
}

async function deleteExpense(req, res, next) {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    const result = await query('DELETE FROM expenses WHERE id = ? AND user_id = ?', [id, userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    getCacheManager().invalidateUser(userId);
    await logActivity(userId, 'EXPENSE_DELETED', 'expense', id, null, req.ip);

    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createExpense, getExpenses, getExpense, updateExpense, deleteExpense };
