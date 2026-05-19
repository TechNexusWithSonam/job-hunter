const express = require('express');
const router = express.Router();
const { query } = require('../database/db');
const { findContacts } = require('../services/hrContactFinder');
const { searchDuckDuckGo, extractDomain } = require('../services/googleCompanyFinder');

const JOB_BOARD_DOMAINS = ['indeed.com','linkedin.com','naukri.com','glassdoor.com','monster.com',
  'wellfound.com','simplyhired.com','timesjobs.com','shine.com','freshersworld.com',
  'upwork.com','fiverr.com','remoteok.com','weworkremotely.com','flexjobs.com'];

router.get('/', async (req, res) => {
  try {
    const { remote, skill, source, limit = 10000, offset = 0 } = req.query;
    let sql = `SELECT j.id, j.title, j.company, j.location, j.source, j.job_link, j.remote_status, j.created_at,
                (SELECT c.email FROM contacts c WHERE c.company_name = j.company AND c.contact_type IN ('hr','careers','jobs') LIMIT 1) AS hr_email,
                (SELECT c.phone FROM contacts c WHERE c.company_name = j.company AND c.phone IS NOT NULL LIMIT 1) AS phone
                FROM jobs j WHERE 1=1`;
    const params = [];
    if (remote === 'true' || remote === '1') {
      sql += ' AND j.remote_status IN (\'remote\', \'hybrid\')';
    }
    if (skill) {
      sql += ' AND (j.skills_keywords LIKE ? OR j.title LIKE ?)';
      const term = `%${skill}%`;
      params.push(term, term);
    }
    if (source) {
      sql += ' AND j.source = ?';
      params.push(source);
    }
    sql += ' ORDER BY j.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit, 10), parseInt(offset, 10));
    const rows = await query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sources', async (req, res) => {
  try {
    const rows = await query('SELECT DISTINCT source FROM jobs ORDER BY source');
    res.json(rows.map(r => r.source));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const [total] = await query('SELECT COUNT(*) AS count FROM jobs');
    const [remote] = await query("SELECT COUNT(*) AS count FROM jobs WHERE remote_status IN ('remote','hybrid')");
    res.json({ total: total.count, remote: remote.count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/jobs/fetch-contact
// Tries DB cache → company website from job_link → DuckDuckGo search → scrape
router.post('/fetch-contact', async (req, res) => {
  const { companyName, jobLink } = req.body;
  if (!companyName) return res.status(400).json({ error: 'companyName required' });

  try {
    // 1. Check contacts table cache
    const existing = await query(
      `SELECT email, phone, contact_type FROM contacts
       WHERE LOWER(company_name) = LOWER(?)
       ORDER BY FIELD(contact_type,'hr','careers','jobs','recruitment','general') LIMIT 5`,
      [companyName]
    );
    if (existing.length > 0) {
      const best = existing.find(c => ['hr','careers','jobs','recruitment'].includes(c.contact_type)) || existing[0];
      return res.json({ hr_email: best.email || null, phone: best.phone || null, cached: true });
    }

    // 2. Check companies table
    const comps = await query(
      'SELECT website, hr_email, phone FROM companies WHERE LOWER(company_name) LIKE LOWER(?) LIMIT 1',
      [`%${companyName}%`]
    );
    const comp = comps[0];
    if (comp?.hr_email) {
      return res.json({ hr_email: comp.hr_email, phone: comp.phone || null, cached: true });
    }

    // 3. Derive website from job_link (skip job board domains)
    let websiteUrl = comp?.website || null;
    if (!websiteUrl && jobLink) {
      try {
        const u = new URL(jobLink);
        if (!JOB_BOARD_DOMAINS.some(d => u.hostname.includes(d))) {
          websiteUrl = u.origin;
        }
      } catch {}
    }

    // 4. DuckDuckGo search as last resort
    if (!websiteUrl) {
      const results = await searchDuckDuckGo(`${companyName} company official website`, 3);
      if (results.length > 0) websiteUrl = results[0].url;
    }

    if (!websiteUrl) {
      return res.json({ hr_email: null, phone: null, message: 'Could not determine company website' });
    }

    // 5. Scrape the website for HR contacts
    const result = await findContacts(companyName, websiteUrl, null, { scrapeDelay: 300 });

    const hrEmail = result.hrEmails[0]
      || result.emails.find(e => !e.includes('noreply') && !e.includes('no-reply') && !e.includes('support@') && !e.includes('info@'))
      || result.emails[0]
      || null;
    const phone = result.phones[0] || null;

    // 6. Cache result in contacts table
    if (hrEmail || phone) {
      try {
        await query(
          'INSERT IGNORE INTO contacts (company_name, email, phone, contact_type, source_url) VALUES (?, ?, ?, ?, ?)',
          [companyName, hrEmail || null, phone || null,
           result.hrEmails.length > 0 ? 'hr' : 'general', websiteUrl]
        );
      } catch {}
    }

    res.json({ hr_email: hrEmail, phone, website: websiteUrl, emails: result.emails.slice(0, 5) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/jobs/save-contact  — manually save email (and optional phone) for a company
router.post('/save-contact', async (req, res) => {
  const { companyName, email, phone } = req.body;
  if (!companyName) return res.status(400).json({ error: 'companyName required' });
  if (!email && !phone) return res.status(400).json({ error: 'email or phone required' });

  try {
    // Upsert: insert or update existing record for this company+email
    await query(
      `INSERT INTO contacts (company_name, email, phone, contact_type, source_url)
       VALUES (?, ?, ?, 'hr', 'manual')
       ON DUPLICATE KEY UPDATE phone = COALESCE(VALUES(phone), phone), contact_type = 'hr'`,
      [companyName, email || null, phone || null]
    );
    res.json({ ok: true, email: email || null, phone: phone || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
