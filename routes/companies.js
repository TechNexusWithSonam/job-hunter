const express = require('express');
const router = express.Router();
const { query } = require('../database/db');

router.get('/', async (req, res) => {
  try {
    const { limit = 10000, offset = 0, jobsOpenings = '', city = '' } = req.query;
    let sql = 'SELECT id, company_name, website, career_page, jobs_found, hr_email, phone, city, applied_at, created_at FROM companies WHERE 1=1';
    const params = [];
    if (jobsOpenings === 'true' || jobsOpenings === '1') {
      sql += ' AND jobs_found = 1';
    }
    if (city) {
      sql += ' AND LOWER(city) = LOWER(?)';
      params.push(city);
    }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit, 10), parseInt(offset, 10));
    const rows = await query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
