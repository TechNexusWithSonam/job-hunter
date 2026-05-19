const express = require('express');
const router = express.Router();
const { query } = require('../database/db');

router.get('/', async (req, res) => {
  try {
    const { company, limit = 200, offset = 0 } = req.query;
    let sql = 'SELECT id, company_name, email, phone, contact_type, created_at FROM contacts WHERE 1=1';
    const params = [];
    if (company) {
      sql += ' AND company_name LIKE ?';
      params.push(`%${company}%`);
    }
    sql += ' ORDER BY company_name LIMIT ? OFFSET ?';
    params.push(parseInt(limit, 10), parseInt(offset, 10));
    const rows = await query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
