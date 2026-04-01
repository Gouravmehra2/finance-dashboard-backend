const bcrypt = require('bcryptjs');
const { db } = require('../db');

const SAFE_FIELDS = 'id, name, email, role, status, created_at';

function listUsers() {
  return db.prepare(`SELECT ${SAFE_FIELDS} FROM users ORDER BY created_at DESC`).all();
}

function getUserById(id) {
  const user = db.prepare(`SELECT ${SAFE_FIELDS} FROM users WHERE id = ?`).get(id);
  if (!user) throw { status: 404, message: 'User not found' };
  return user;
}

function createUser({ name, email, password, role = 'viewer' }) {
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) throw { status: 409, message: 'Email already in use' };

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
  ).run(name, email, hash, role);

  return getUserById(result.lastInsertRowid);
}

function updateUser(id, updates) {
  getUserById(id); // throws 404 if not found

  const allowed = ['name', 'role', 'status'];
  const fields = Object.keys(updates).filter(k => allowed.includes(k));
  if (fields.length === 0) throw { status: 400, message: 'No valid fields to update' };

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => updates[f]);
  db.prepare(`UPDATE users SET ${setClause} WHERE id = ?`).run(...values, id);
  return getUserById(id);
}

function deleteUser(id, requesterId) {
  if (id === requesterId) throw { status: 400, message: 'Cannot delete your own account' };
  const user = getUserById(id); // throws 404 if not found
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return { message: `User '${user.name}' deleted` };
}

module.exports = { listUsers, getUserById, createUser, updateUser, deleteUser };
