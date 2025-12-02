const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'urls.db');

// Ensure database directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize database
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  } else {
    console.log('✅ Connected to SQLite database:', dbPath);
    initializeTables();
  }
});

function initializeTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS urls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      short_code TEXT UNIQUE NOT NULL,
      original_url TEXT NOT NULL,
      password_hash TEXT,
      expires_at INTEGER,
      created_at INTEGER NOT NULL,
      click_count INTEGER DEFAULT 0
    )
  `, (err) => {
    if (err) {
      console.error('❌ Error creating urls table:', err);
    } else {
      console.log('✅ Database table initialized');
    }
  });
}

// Close database on process exit
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});

// Database operations
const dbOperations = {
  createUrl: (shortCode, originalUrl, passwordHash, expiresAt) => {
    return new Promise((resolve, reject) => {
      if (!db) {
        return reject(new Error('Database not initialized'));
      }
      const createdAt = Date.now();
      db.run(
        `INSERT INTO urls (short_code, original_url, password_hash, expires_at, created_at) 
         VALUES (?, ?, ?, ?, ?)`,
        [shortCode, originalUrl, passwordHash, expiresAt, createdAt],
        function(err) {
          if (err) {
            console.error('Database insert error:', err);
            reject(err);
          } else {
            resolve({ id: this.lastID, shortCode, createdAt });
          }
        }
      );
    });
  },

  getUrlByCode: (shortCode) => {
    return new Promise((resolve, reject) => {
      if (!db) {
        return reject(new Error('Database not initialized'));
      }
      db.get(
        `SELECT * FROM urls WHERE short_code = ?`,
        [shortCode],
        (err, row) => {
          if (err) {
            console.error('Database query error:', err);
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  },

  incrementClickCount: (shortCode) => {
    return new Promise((resolve, reject) => {
      db.run(
        `UPDATE urls SET click_count = click_count + 1 WHERE short_code = ?`,
        [shortCode],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  },

  checkCodeExists: (shortCode) => {
    return new Promise((resolve, reject) => {
      if (!db) {
        return reject(new Error('Database not initialized'));
      }
      db.get(
        `SELECT short_code FROM urls WHERE short_code = ?`,
        [shortCode],
        (err, row) => {
          if (err) {
            console.error('Database check error:', err);
            reject(err);
          } else {
            resolve(!!row);
          }
        }
      );
    });
  }
};

module.exports = { db, dbOperations };

