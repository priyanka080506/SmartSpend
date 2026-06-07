const { query } = require('../config/database');
const { getCacheManager } = require('../cache/CacheManager');
const { logActivity } = require('../utils/activityLogger');

async function createBudget(req, res, next) {
  try {
    const { amount, month, year, category_id } = req.body;
    const userId = req.user.id;

    const result = await query(
      `INSERT INTO budgets (user_id, category_id, amount, month, year) VALUES (?, ?, ?, ?, ?)`,
      [userId, category_id || null, amount, month, year]
    );

    getCacheManager().invalidateUser(userId);
    await logActivity(userId, 'BUDGET_CREATED', 'budget', result.insertId, { month, year }, req.ip);

    const budget = await getBudgetById(result.insertId, userId);
    res.status(201).json({ success: true, data: budget });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Budget already exists for this period' });
    }
    next(err);
  }
}

async function getBudgetById(id, userId) {
  const rows = await query(
    `SELECT b.*, c.name as category_name FROM budgets b
     LEFT JOIN categories c ON b.category_id = c.id WHERE b.id = ? AND b.user_id = ?`,
    [id, userId]
  );
  return rows[0];
}

async function getBudgets(req, res, next) {
  try {
    const userId = req.user.id;
    const month = parseInt(req.query.month, 10) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const cache = getCacheManager();
    const cacheKey = `user:${userId}:budgets:${year}:${month}`;

    const result = await cache.getOrFetch(cacheKey, async () => {
      const budgets = await query(
        `SELECT b.*, c.name as category_name, c.color as category_color
         FROM budgets b LEFT JOIN categories c ON b.category_id = c.id
         WHERE b.user_id = ? AND b.month = ? AND b.year = ?`,
        [userId, month, year]
      );

      const utilization = await Promise.all(
        budgets.map(async (budget) => {
          let spent = 0;
          if (budget.category_id) {
            const [row] = await query(
              `SELECT COALESCE(SUM(amount), 0) as spent FROM expenses
               WHERE user_id = ? AND category_id = ? AND MONTH(expense_date) = ? AND YEAR(expense_date) = ?`,
              [userId, budget.category_id, month, year]
            );
            spent = parseFloat(row.spent);
          } else {
            const [row] = await query(
              `SELECT COALESCE(SUM(amount), 0) as spent FROM expenses
               WHERE user_id = ? AND MONTH(expense_date) = ? AND YEAR(expense_date) = ?`,
              [userId, month, year]
            );
            spent = parseFloat(row.spent);
          }
          const utilizationPercent = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
          return {
            ...budget,
            spent,
            remaining: budget.amount - spent,
            utilizationPercent: parseFloat(utilizationPercent.toFixed(2)),
            overBudget: spent > budget.amount,
          };
        })
      );

      return { budgets: utilization, month, year };
    });

    res.json({
      success: true,
      data: result.data,
      meta: { source: result.source, responseTimeMs: result.responseTimeMs },
    });
  } catch (err) {
    next(err);
  }
}

async function updateBudget(req, res, next) {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    const { amount } = req.body;

    const result = await query('UPDATE budgets SET amount = ? WHERE id = ? AND user_id = ?', [
      amount,
      id,
      userId,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }

    getCacheManager().invalidateUser(userId);
    const budget = await getBudgetById(id, userId);
    res.json({ success: true, data: budget });
  } catch (err) {
    next(err);
  }
}

async function deleteBudget(req, res, next) {
  try {
    const result = await query('DELETE FROM budgets WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    getCacheManager().invalidateUser(req.user.id);
    res.json({ success: true, message: 'Budget deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createBudget, getBudgets, updateBudget, deleteBudget };
