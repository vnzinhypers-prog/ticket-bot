const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'tickets.db');

let db;

async function initDatabase() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      staff_id TEXT DEFAULT NULL,
      reason TEXT NOT NULL,
      status TEXT DEFAULT 'open',
      created_at TEXT DEFAULT (datetime('now')),
      closed_at TEXT DEFAULT NULL,
      closed_by TEXT DEFAULT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS ticket_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      author_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (ticket_id) REFERENCES tickets(id)
    )
  `);

  saveDatabase();
  return db;
}

function saveDatabase() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function runQuery(sql, params = []) {
  db.run(sql, params);
  saveDatabase();
}

function getOne(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  let result = null;
  if (stmt.step()) {
    result = stmt.getAsObject();
  }
  stmt.free();
  return result;
}

function getAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

const ticketQueries = {
  create(channelId, userId, reason) {
    runQuery(
      'INSERT INTO tickets (channel_id, user_id, reason) VALUES (?, ?, ?)',
      [channelId, userId, reason]
    );
  },

  getByChannel(channelId, status) {
    return getOne(
      'SELECT * FROM tickets WHERE channel_id = ? AND status = ?',
      [channelId, status]
    );
  },

  getOpenByUser(userId, status) {
    return getOne(
      'SELECT COUNT(*) as count FROM tickets WHERE user_id = ? AND status = ?',
      [userId, status]
    );
  },

  close(closedBy, channelId) {
    runQuery(
      "UPDATE tickets SET status = 'closed', closed_at = datetime('now'), closed_by = ? WHERE channel_id = ? AND status = 'open'",
      [closedBy, channelId]
    );
  },

  claim(staffId, channelId) {
    runQuery(
      "UPDATE tickets SET staff_id = ? WHERE channel_id = ? AND status = 'open'",
      [staffId, channelId]
    );
  },

  getStats() {
    return getAll(
      'SELECT status, COUNT(*) as count FROM tickets GROUP BY status'
    );
  },

  getUserTickets(userId) {
    return getAll(
      'SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      [userId]
    );
  },

  saveMessage(ticketId, authorId, content) {
    runQuery(
      'INSERT INTO ticket_messages (ticket_id, author_id, content) VALUES (?, ?, ?)',
      [ticketId, authorId, content]
    );
  },

  getMessages(ticketId) {
    return getAll(
      'SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at ASC',
      [ticketId]
    );
  },
};

module.exports = { initDatabase, ticketQueries, saveDatabase };
