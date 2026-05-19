/**
 * Hirect (startup jobs) scraper via public API
 * https://hirect.in
 */
const axios = require('axios');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Hirect';
const BASE_URL = 'https://hirect.in';
const QUERIES = ['React', 'Node.js', 'Fullstack', 'JavaScript', 'MERN'];

async function scrapeHirect(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const seen = new Set();
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Referer': 'https://hirect.in/',
    'Origin': 'https://hirect.in'
  };

  for (const q of QUERIES) {
    try {
      // Hirect public search API
      const res = await axios.get(
        `${BASE_URL}/api/v2/job/search?keyword=${encodeURIComponent(q)}&page=1&size=20`,
        { headers, timeout: 12000 }
      );
      const jobs = res.data?.data?.jobs || res.data?.jobs || res.data?.data || [];
      for (const j of (Array.isArray(jobs) ? jobs : [])) {
        const id = j.jobId || j.id || j._id;
        const link = id ? `${BASE_URL}/job/${id}` : '';
        const title = j.designation || j.title || j.jobTitle || '';
        const company = j.companyName || j.company || '';
        const location = j.location || j.city || '';
        if (title && link && !seen.has(link)) {
          seen.add(link);
          results.push(normalizeJob({ title, company: company || 'Startup', location, job_link: link, source: SOURCE }));
        }
      }
      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Hirect scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeHirect, SOURCE };
