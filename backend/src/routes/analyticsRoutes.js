const express = require('express');
const {
  getDashboard,
  getCategoryAnalysis,
  getMonthlyTrends,
  getIncomeVsExpense,
  getTopCategories,
  getSpendingInsights,
} = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/dashboard', getDashboard);
router.get('/categories', getCategoryAnalysis);
router.get('/trends', getMonthlyTrends);
router.get('/income-vs-expense', getIncomeVsExpense);
router.get('/top-categories', getTopCategories);
router.get('/insights', getSpendingInsights);

module.exports = router;
