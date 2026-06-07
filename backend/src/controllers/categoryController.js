const { query } = require('../config/database');

function normalizeName(name) {
  return (name || '').toLowerCase().replace(/\s+/g, '');
}

async function getCategories(req, res, next) {
  try {
    const type = req.query.type;
    const userId = req.user.id;

    let sql = `SELECT * FROM categories WHERE (is_system = TRUE OR user_id = ?)`;
    const params = [userId];

    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }
    sql += ' ORDER BY is_system DESC, name ASC';

    const categories = await query(sql, params);
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, type = 'expense' } = req.body;
    const userId = req.user.id;
    const trimmed = name.trim();

    if (!trimmed) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const all = await query(
      `SELECT * FROM categories WHERE type = ? AND (is_system = TRUE OR user_id = ?)`,
      [type, userId]
    );

    const existing = all.find((c) => normalizeName(c.name) === normalizeName(trimmed));
    if (existing) {
      return res.json({ success: true, data: existing, message: 'Category already exists' });
    }

    const result = await query(
      `INSERT INTO categories (name, type, user_id, is_system) VALUES (?, ?, ?, FALSE)`,
      [trimmed, type, userId]
    );

    const [created] = await query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCategories, createCategory };
