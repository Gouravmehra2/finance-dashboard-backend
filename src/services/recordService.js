const { db } = require('../db');

function buildFilters(query) {
  const conditions = ['r.deleted_at IS NULL'];
  const params = [];

  if (query.type) { conditions.push('r.type = ?'); params.push(query.type); }
  if (query.category) { conditions.push('r.category = ?'); params.push(query.category); }
  if (query.from) { conditions.push('r.date >= ?'); params.push(query.from); }
  if (query.to) { conditions.push('r.date <= ?'); params.push(query.to); }

  return { where: conditions.join(' AND '), params };
}

function listRecords(query = {}) {
  const { where, params } = buildFilters(query);
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const offset = (page - 1) * limit;

  const rows = db.prepare(`
    SELECT r.*, u.name AS created_by_name
    FROM records r
    JOIN users u ON r.created_by = u.id
    WHERE ${where}
    ORDER BY r.date DESC, r.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM records r WHERE ${where}`).get(...params);
  return { data: rows, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

function getRecordById(id) {
  const record = db.prepare(`
    SELECT r.*, u.name AS created_by_name FROM records r
    JOIN users u ON r.created_by = u.id
    WHERE r.id = ? AND r.deleted_at IS NULL
  `).get(id);
  if (!record) throw { status: 404, message: 'Record not found' };
  return record;
}

function createRecord({ amount, type, category, date, notes }, userId) {
  const result = db.prepare(`
    INSERT INTO records (amount, type, category, date, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(amount, type, category, date, notes || null, userId);
  return getRecordById(result.lastInsertRowid);
}

function updateRecord(id, updates) {
  getRecordById(id); // throws 404 if not found or soft-deleted

  const allowed = ['amount', 'type', 'category', 'date', 'notes'];
  const fields = Object.keys(updates).filter(k => allowed.includes(k));
  if (fields.length === 0) throw { status: 400, message: 'No valid fields to update' };

  const setClause = [...fields.map(f => `${f} = ?`), "updated_at = datetime('now')"].join(', ');
  const values = fields.map(f => updates[f]);
  db.prepare(`UPDATE records SET ${setClause} WHERE id = ?`).run(...values, id);
  return getRecordById(id);
}

function deleteRecord(id) {
  getRecordById(id); // throws 404 if not found or already deleted
  db.prepare("UPDATE records SET deleted_at = datetime('now') WHERE id = ?").run(id);
  return { message: 'Record deleted' };
}

module.exports = { listRecords, getRecordById, createRecord, updateRecord, deleteRecord };
