const express = require('express');
const {
  createExpense,
  getExpenses,
  getExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { expenseRules, expenseUpdateRules, searchRules, idParam } = require('../validators');

const router = express.Router();

router.use(authenticate);
router.get('/', searchRules, validate, getExpenses);
router.get('/:id', idParam, validate, getExpense);
router.post('/', expenseRules, validate, createExpense);
router.put('/:id', [...idParam, ...expenseUpdateRules], validate, updateExpense);
router.delete('/:id', idParam, validate, deleteExpense);

module.exports = router;
