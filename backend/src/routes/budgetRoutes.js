const express = require('express');
const { createBudget, getBudgets, updateBudget, deleteBudget } = require('../controllers/budgetController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { budgetRules, idParam } = require('../validators');

const router = express.Router();

router.use(authenticate);
router.get('/', getBudgets);
router.post('/', budgetRules, validate, createBudget);
router.put('/:id', idParam, validate, updateBudget);
router.delete('/:id', idParam, validate, deleteBudget);

module.exports = router;
