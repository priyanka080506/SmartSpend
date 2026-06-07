const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');
const { getCacheManager } = require('../cache/CacheManager');
const { logActivity } = require('../utils/activityLogger');

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    );

    const userId = result.insertId;
    const token = jwt.sign(
      { id: userId, email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    await logActivity(userId, 'USER_REGISTERED', 'user', userId, null, req.ip);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: { token, user: { id: userId, name, email, role: 'user' } },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const users = await query(
      'SELECT id, name, email, password_hash, role FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const user = users[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    getCacheManager().set(`user:${user.id}:profile`, {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    await logActivity(user.id, 'USER_LOGIN', 'user', user.id, null, req.ip);

    res.json({
      success: true,
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const cache = getCacheManager();
    const cacheKey = `user:${req.user.id}:profile`;

    const result = await cache.getOrFetch(cacheKey, async () => {
      const rows = await query(
        'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
        [req.user.id]
      );
      return rows[0] || null;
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

module.exports = { register, login, getProfile };
