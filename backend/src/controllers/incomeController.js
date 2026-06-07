const { query } = require('../config/database');
const { getCacheManager } = require('../cache/CacheManager');
const { logActivity } = require('../utils/activityLogger');

async function getIncomeById(id, userId) {
  const rows = await query(
    `SELECT i.*, c.name as category_name, c.color as category_color
     FROM income i JOIN categories c ON i.category_id = c.id
     WHERE i.id = ? AND i.user_id = ?`,
    [id, userId]
  );
  return rows[0];
}

async function createIncome(req, res, next) {
  try {
    const { category_id, amount, description, income_date } = req.body;
    const userId = req.user.id;

    const result = await query(
      `INSERT INTO income (user_id, category_id, amount, description, income_date)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, category_id, amount, description || null, income_date]
    );

    getCacheManager().invalidateUser(userId);
    await logActivity(userId, 'INCOME_CREATED', 'income', result.insertId, { amount }, req.ip);

    const income = await getIncomeById(result.insertId, userId);
    res.status(201).json({ success: true, data: income });
  } catch (err) {
    next(err);
  }
}

async function getIncomes(req, res, next) {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const conditions = ['i.user_id = ?'];
    const params = [userId];

    if (req.query.startDate) {
      conditions.push('i.income_date >= ?');
      params.push(req.query.startDate);
    }
    if (req.query.endDate) {
      conditions.push('i.income_date <= ?');
      params.push(req.query.endDate);
    }
    if (req.query.categoryId) {
      conditions.push('i.category_id = ?');
      params.push(req.query.categoryId);
    }

    const where = conditions.join(' AND ');

    const [incomes, countResult] = await Promise.all([
      query(
        `SELECT i.*, c.name as category_name, c.color as category_color
         FROM income i JOIN categories c ON i.category_id = c.id
         WHERE ${where} ORDER BY i.income_date DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      ),
      query(`SELECT COUNT(*) as total FROM income i WHERE ${where}`, params),
    ]);

    res.json({
      success: true,
      data: incomes,
      pagination: { page, limit, total: countResult[0].total },
    });
  } catch (err) {
    next(err);
  }
}

async function updateIncome(req, res, next) {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    const existing = await getIncomeById(id, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Income not found' });
    }

    const { category_id, amount, description, income_date } = req.body;
    await query(
      `UPDATE income SET category_id = COALESCE(?, category_id), amount = COALESCE(?, amount),
       description = COALESCE(?, description), income_date = COALESCE(?, income_date)
       WHERE id = ? AND user_id = ?`,
      [category_id, amount, description, income_date, id, userId]
    );

    getCacheManager().invalidateUser(userId);
    const income = await getIncomeById(id, userId);
    res.json({ success: true, data: income });
  } catch (err) {
    next(err);
  }
}

async function deleteIncome(req, res, next) {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    const result = await query('DELETE FROM income WHERE id = ? AND user_id = ?', [id, userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Income not found' });
    }
    getCacheManager().invalidateUser(userId);
    res.json({ success: true, message: 'Income deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createIncome, getIncomes, updateIncome, deleteIncome };
