const express = require('express');
const { body } = require('express-validator');
const { getCategories, createCategory } = require('../controllers/categoryController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const createRules = [
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Category name is required'),
  body('type').optional().isIn(['expense', 'income']),
];

router.get('/', authenticate, getCategories);
router.post('/', authenticate, createRules, validate, createCategory);

module.exports = router;
