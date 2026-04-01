const { db } = require('../db');

function getSummary() {
  const row = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 0) AS net_balance,
      COUNT(*) AS total_records
    FROM records WHERE deleted_at IS NULL
  `).get();
  return row;
}

function getCategoryTotals() {
  return db.prepare(`
    SELECT category, type,
           ROUND(SUM(amount), 2) AS total,
           COUNT(*) AS count
    FROM records WHERE deleted_at IS NULL
    GROUP BY category, type
    ORDER BY total DESC
  `).all();
}

function getMonthlyTrends() {
  return db.prepare(`
    SELECT strftime('%Y-%m', date) AS month,
           ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 2) AS income,
           ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2) AS expenses,
           ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 2) AS net
    FROM records WHERE deleted_at IS NULL
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12
  `).all();
}

function getWeeklyTrends() {
  return db.prepare(`
    SELECT strftime('%Y-W%W', date) AS week,
           ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 2) AS income,
           ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2) AS expenses
    FROM records WHERE deleted_at IS NULL
    GROUP BY week
    ORDER BY week DESC
    LIMIT 8
  `).all();
}

function getRecentActivity(limit = 10) {
  return db.prepare(`
    SELECT r.id, r.amount, r.type, r.category, r.date, r.notes, u.name AS created_by
    FROM records r
    JOIN users u ON r.created_by = u.id
    WHERE r.deleted_at IS NULL
    ORDER BY r.created_at DESC
    LIMIT ?
  `).all(limit);
}

module.exports = { getSummary, getCategoryTotals, getMonthlyTrends, getWeeklyTrends, getRecentActivity };
