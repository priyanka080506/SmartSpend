const { query } = require('../config/database');
const { getCacheManager } = require('../cache/CacheManager');

async function getDashboard(req, res, next) {
  try {
    const userId = req.user.id;
    const month = parseInt(req.query.month, 10) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const cache = getCacheManager();
    const cacheKey = `user:${userId}:dashboard:${year}:${month}`;

    const result = await cache.getOrFetch(cacheKey, async () => {
      const [[incomeRow], [expenseRow], recentExpenses, recentIncome, budgetAlerts] =
        await Promise.all([
          query(
            `SELECT COALESCE(SUM(amount), 0) as total FROM income
             WHERE user_id = ? AND MONTH(income_date) = ? AND YEAR(income_date) = ?`,
            [userId, month, year]
          ),
          query(
            `SELECT COALESCE(SUM(amount), 0) as total FROM expenses
             WHERE user_id = ? AND MONTH(expense_date) = ? AND YEAR(expense_date) = ?`,
            [userId, month, year]
          ),
          query(
            `SELECT e.*, c.name as category_name, c.color as category_color, 'expense' as type
             FROM expenses e JOIN categories c ON e.category_id = c.id
             WHERE e.user_id = ? ORDER BY e.created_at DESC LIMIT 5`,
            [userId]
          ),
          query(
            `SELECT i.*, c.name as category_name, c.color as category_color, 'income' as type
             FROM income i JOIN categories c ON i.category_id = c.id
             WHERE i.user_id = ? ORDER BY i.created_at DESC LIMIT 5`,
            [userId]
          ),
          query(
            `SELECT b.*, c.name as category_name FROM budgets b
             LEFT JOIN categories c ON b.category_id = c.id
             WHERE b.user_id = ? AND b.month = ? AND b.year = ?`,
            [userId, month, year]
          ),
        ]);

      const totalIncome = parseFloat(incomeRow.total);
      const totalExpense = parseFloat(expenseRow.total);

      const budgetStatus = await Promise.all(
        budgetAlerts.map(async (b) => {
          const cond = b.category_id
            ? 'user_id = ? AND category_id = ? AND MONTH(expense_date) = ? AND YEAR(expense_date) = ?'
            : 'user_id = ? AND MONTH(expense_date) = ? AND YEAR(expense_date) = ?';
          const params = b.category_id
            ? [userId, b.category_id, month, year]
            : [userId, month, year];
          const [spent] = await query(`SELECT COALESCE(SUM(amount), 0) as spent FROM expenses WHERE ${cond}`, params);
          return {
            ...b,
            spent: parseFloat(spent.spent),
            overBudget: parseFloat(spent.spent) > b.amount,
          };
        })
      );

      const recent = [...recentExpenses, ...recentIncome]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 8);

      return {
        totalIncome,
        totalExpense,
        balance: totalIncome - totalExpense,
        recentTransactions: recent,
        budgetStatus,
        overBudgetAlerts: budgetStatus.filter((b) => b.overBudget),
        period: { month, year },
      };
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

async function getCategoryAnalysis(req, res, next) {
  try {
    const userId = req.user.id;
    const month = parseInt(req.query.month, 10) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const cacheKey = `user:${userId}:analytics:categories:${year}:${month}`;
    const cache = getCacheManager();

    const result = await cache.getOrFetch(cacheKey, async () => {
      const rows = await query(
        `SELECT c.id, c.name, c.color, c.icon, COALESCE(SUM(e.amount), 0) as total, COUNT(e.id) as count
         FROM categories c
         LEFT JOIN expenses e ON c.id = e.category_id AND e.user_id = ?
           AND MONTH(e.expense_date) = ? AND YEAR(e.expense_date) = ?
         WHERE c.type = 'expense' AND (c.is_system = TRUE OR c.user_id = ?)
         GROUP BY c.id, c.name, c.color, c.icon
         HAVING total > 0
         ORDER BY total DESC`,
        [userId, month, year, userId]
      );
      const grandTotal = rows.reduce((s, r) => s + parseFloat(r.total), 0);
      return rows.map((r) => ({
        ...r,
        total: parseFloat(r.total),
        percentage: grandTotal > 0 ? parseFloat(((r.total / grandTotal) * 100).toFixed(2)) : 0,
      }));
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

async function getMonthlyTrends(req, res, next) {
  try {
    const userId = req.user.id;
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const cacheKey = `user:${userId}:analytics:trends:${year}`;
    const cache = getCacheManager();

    const result = await cache.getOrFetch(cacheKey, async () => {
      const [expenses, incomes] = await Promise.all([
        query(
          `SELECT MONTH(expense_date) as month, COALESCE(SUM(amount), 0) as total
           FROM expenses WHERE user_id = ? AND YEAR(expense_date) = ?
           GROUP BY MONTH(expense_date) ORDER BY month`,
          [userId, year]
        ),
        query(
          `SELECT MONTH(income_date) as month, COALESCE(SUM(amount), 0) as total
           FROM income WHERE user_id = ? AND YEAR(income_date) = ?
           GROUP BY MONTH(income_date) ORDER BY month`,
          [userId, year]
        ),
      ]);

      const months = Array.from({ length: 12 }, (_, i) => {
        const m = i + 1;
        const exp = expenses.find((e) => e.month === m);
        const inc = incomes.find((e) => e.month === m);
        return {
          month: m,
          monthName: new Date(year, i).toLocaleString('default', { month: 'short' }),
          expense: exp ? parseFloat(exp.total) : 0,
          income: inc ? parseFloat(inc.total) : 0,
          savings: (inc ? parseFloat(inc.total) : 0) - (exp ? parseFloat(exp.total) : 0),
        };
      });

      return months;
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

async function getIncomeVsExpense(req, res, next) {
  try {
    const userId = req.user.id;
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const [incomeTotal] = await query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM income WHERE user_id = ? AND YEAR(income_date) = ?`,
      [userId, year]
    );
    const [expenseTotal] = await query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ? AND YEAR(expense_date) = ?`,
      [userId, year]
    );

    const income = parseFloat(incomeTotal.total);
    const expense = parseFloat(expenseTotal.total);

    res.json({
      success: true,
      data: {
        income,
        expense,
        netSavings: income - expense,
        savingsRate: income > 0 ? parseFloat((((income - expense) / income) * 100).toFixed(2)) : 0,
        year,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getTopCategories(req, res, next) {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit, 10) || 5;

    const rows = await query(
      `SELECT c.name, c.color, c.icon, COALESCE(SUM(e.amount), 0) as total, COUNT(e.id) as transactions
       FROM expenses e JOIN categories c ON e.category_id = c.id
       WHERE e.user_id = ? GROUP BY c.id, c.name, c.color, c.icon
       ORDER BY total DESC LIMIT ?`,
      [userId, limit]
    );

    res.json({
      success: true,
      data: rows.map((r) => ({ ...r, total: parseFloat(r.total) })),
    });
  } catch (err) {
    next(err);
  }
}

async function getSpendingInsights(req, res, next) {
  try {
    const userId = req.user.id;

    const [avgDaily, highestDay, paymentMethods] = await Promise.all([
      query(
        `SELECT AVG(daily_total) as avg FROM (
           SELECT expense_date, SUM(amount) as daily_total FROM expenses
           WHERE user_id = ? AND expense_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
           GROUP BY expense_date
         ) t`,
        [userId]
      ),
      query(
        `SELECT expense_date, SUM(amount) as total FROM expenses
         WHERE user_id = ? AND expense_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY expense_date ORDER BY total DESC LIMIT 1`,
        [userId]
      ),
      query(
        `SELECT payment_method, COUNT(*) as count, SUM(amount) as total FROM expenses
         WHERE user_id = ? GROUP BY payment_method ORDER BY total DESC`,
        [userId]
      ),
    ]);

    res.json({
      success: true,
      data: {
        avgDailySpending: parseFloat(avgDaily[0]?.avg || 0).toFixed(2),
        highestSpendingDay: highestDay[0] || null,
        paymentMethodBreakdown: paymentMethods.map((p) => ({
          ...p,
          total: parseFloat(p.total),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getCategoryAnalysis,
  getMonthlyTrends,
  getIncomeVsExpense,
  getTopCategories,
  getSpendingInsights,
};
