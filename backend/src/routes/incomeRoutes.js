const express = require('express');
const { createIncome, getIncomes, updateIncome, deleteIncome } = require('../controllers/incomeController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { incomeRules, idParam } = require('../validators');

const router = express.Router();

router.use(authenticate);
router.get('/', getIncomes);
router.post('/', incomeRules, validate, createIncome);
router.put('/:id', idParam, validate, updateIncome);
router.delete('/:id', idParam, validate, deleteIncome);

module.exports = router;
