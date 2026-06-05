const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '../siteforge.db');
let db;

async function initDbAsync() {
  if (db) return db;
  const SqlJs = await initSqlJs();
  db = fs.existsSync(DB_PATH)
    ? new SqlJs.Database(fs.readFileSync(DB_PATH))
    : new SqlJs.Database();

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS generations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    prompt TEXT NOT NULL,
    style TEXT,
    page_type TEXT,
    html_output TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  save();
  console.log('✅ Database initialized');
  return db;
}

function save() {
  fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
}

function runGetId(sql, params = []) {
  db.run(sql, params);
  const res = db.exec('SELECT last_insert_rowid()');
  const id = res[0]?.values[0]?.[0] ?? null;
  save();
  return { lastInsertRowid: id };
}

function run(sql, params = []) {
  db.run(sql, params);
  save();
}

function get(sql, params = []) {
  const res = db.exec(sql, params);
  if (!res.length || !res[0].values.length) return undefined;
  return Object.fromEntries(res[0].columns.map((c, i) => [c, res[0].values[0][i]]));
}

function all(sql, params = []) {
  const res = db.exec(sql, params);
  if (!res.length) return [];
  return res[0].values.map(row =>
    Object.fromEntries(res[0].columns.map((c, i) => [c, row[i]]))
  );
}

module.exports = { initDbAsync, runGetId, run, get, all };
