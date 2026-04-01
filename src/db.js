const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'finance.db');

let _sqlDb = null;

function saveDb() {
  const data = _sqlDb.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// Minimal synchronous-style API matching the service layer's usage
const db = {
  prepare(sql) {
    return {
      get(...params) {
        const stmt = _sqlDb.prepare(sql);
        stmt.bind(params);
        const row = stmt.step() ? stmt.getAsObject() : undefined;
        stmt.free();
        return row;
      },
      all(...params) {
        const stmt = _sqlDb.prepare(sql);
        stmt.bind(params);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      },
      run(...params) {
        _sqlDb.run(sql, params);
        const result = _sqlDb.exec('SELECT last_insert_rowid() AS id');
        const lastInsertRowid = result.length ? result[0].values[0][0] : null;
        saveDb();
        return { lastInsertRowid };
      },
    };
  },
  exec(sql) {
    _sqlDb.run(sql);
    saveDb();
  },
};

async function initDb() {
  const SQL = await initSqlJs();

  _sqlDb = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();

  _sqlDb.run('PRAGMA foreign_keys = ON');

  _sqlDb.run(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      email      TEXT    NOT NULL UNIQUE,
      password   TEXT    NOT NULL,
      role       TEXT    NOT NULL CHECK(role IN ('admin','analyst','viewer')) DEFAULT 'viewer',
      status     TEXT    NOT NULL CHECK(status IN ('active','inactive')) DEFAULT 'active',
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  _sqlDb.run(`
    CREATE TABLE IF NOT EXISTS records (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      amount      REAL    NOT NULL CHECK(amount > 0),
      type        TEXT    NOT NULL CHECK(type IN ('income','expense')),
      category    TEXT    NOT NULL,
      date        TEXT    NOT NULL,
      notes       TEXT,
      created_by  INTEGER NOT NULL REFERENCES users(id),
      deleted_at  TEXT    DEFAULT NULL,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  saveDb();

  const adminExists = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!adminExists) {
    const hash = bcrypt.hashSync('Admin@123', 10);
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
      'System Admin', 'admin@finance.com', hash, 'admin'
    );
    console.log('Default admin created: admin@finance.com / Admin@123');
  }

  console.log('Database initialized');
}

module.exports = { db, initDb };
