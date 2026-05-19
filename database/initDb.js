const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDb() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: parseInt(process.env.DB_PORT || '3306', 10)
  };

  let conn;
  try {
    conn = await mysql.createConnection(config);
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    const statements = schema
      .split(';')
      .map(s => s.replace(/--[^\n]*/g, '').trim())
      .filter(s => s.length > 0);

    for (const stmt of statements) {
      if (stmt.toUpperCase().startsWith('CREATE DATABASE')) {
        await conn.query(stmt);
        console.log('Database created or already exists.');
      } else if (stmt.toUpperCase().startsWith('USE ')) {
        await conn.query(stmt);
      } else if (stmt.toUpperCase().startsWith('CREATE TABLE')) {
        await conn.query(stmt);
        const match = stmt.match(/TABLE\s+(?:IF NOT EXISTS\s+)?`?(\w+)`?/i);
        if (match) console.log('Table created or exists:', match[1]);
      }
    }
    console.log('Database setup complete.');
  } catch (err) {
    console.error('Database setup failed:', err.message);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

initDb();
