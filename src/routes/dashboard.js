const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const ctrl = require('../controllers/dashboardController');

const router = Router();
router.use(authenticate, requireRole('analyst'));

router.get('/summary',         ctrl.summary);
router.get('/categories',      ctrl.categoryTotals);
router.get('/trends/monthly',  ctrl.monthlyTrends);
router.get('/trends/weekly',   ctrl.weeklyTrends);
router.get('/recent',          ctrl.recentActivity);

module.exports = router;
