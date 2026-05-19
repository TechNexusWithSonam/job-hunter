/**
 * One-time migration: add hr_email and phone columns to companies if missing.
 * Run: node database/migrateCompanies.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'job_hunter'
  });
  try {
    try {
      await conn.query('ALTER TABLE companies ADD COLUMN hr_email VARCHAR(255) DEFAULT NULL');
      console.log('Added hr_email column.');
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
    }
    try {
      await conn.query('ALTER TABLE companies ADD COLUMN phone VARCHAR(50) DEFAULT NULL');
      console.log('Added phone column.');
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
    }
    console.log('Migration complete.');
  } finally {
    await conn.end();
  }
}

migrate().catch(e => {
  console.error(e);
  process.exit(1);
});
