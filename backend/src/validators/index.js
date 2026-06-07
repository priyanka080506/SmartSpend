const { body, query, param } = require('express-validator');

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const loginRules = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
];

const expenseRules = [
  body('category_id').isInt({ min: 1 }),
  body('amount').isFloat({ min: 0.01 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('payment_method').optional().isIn(['cash', 'card', 'upi', 'bank_transfer', 'other']),
  body('expense_date').isISO8601().toDate(),
];

const incomeRules = [
  body('category_id').isInt({ min: 1 }),
  body('amount').isFloat({ min: 0.01 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('income_date').isISO8601().toDate(),
];

const budgetRules = [
  body('amount').isFloat({ min: 0.01 }),
  body('month').isInt({ min: 1, max: 12 }),
  body('year').isInt({ min: 2020, max: 2100 }),
  body('category_id').optional({ nullable: true }).isInt({ min: 1 }),
];

const searchRules = [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('categoryId').optional().isInt({ min: 1 }),
  query('minAmount').optional().isFloat({ min: 0 }),
  query('maxAmount').optional().isFloat({ min: 0 }),
  query('keyword').optional().trim().isLength({ max: 100 }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const expenseUpdateRules = [
  body('category_id').optional().isInt({ min: 1 }),
  body('amount').optional().isFloat({ min: 0.01 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('payment_method').optional().isIn(['cash', 'card', 'upi', 'bank_transfer', 'other']),
  body('expense_date').optional().isISO8601().toDate(),
];

const idParam = [param('id').isInt({ min: 1 })];

module.exports = {
  registerRules,
  loginRules,
  expenseRules,
  incomeRules,
  budgetRules,
  searchRules,
  expenseUpdateRules,
  idParam,
};
