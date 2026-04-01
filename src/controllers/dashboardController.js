const dashboardService = require('../services/dashboardService');

function handle(fn) {
  return (req, res, next) => {
    try { res.json(fn(req)); }
    catch (err) { next(err); }
  };
}

exports.summary        = handle(() => dashboardService.getSummary());
exports.categoryTotals = handle(() => dashboardService.getCategoryTotals());
exports.monthlyTrends  = handle(() => dashboardService.getMonthlyTrends());
exports.weeklyTrends   = handle(() => dashboardService.getWeeklyTrends());
exports.recentActivity = handle(req => dashboardService.getRecentActivity(req.query.limit));
