/**
 * Remote OK job scraper (often has JSON API or static HTML)
 */
const axios = require('axios');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Remote OK';
const BASE_URL = 'https://remoteok.com';

async function scrapeRemoteOk(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  };

  try {
    // Remote OK has a public API that returns JSON
    const { data } = await axios.get(`${BASE_URL}/api`, { headers, timeout: 15000 });
    const list = Array.isArray(data) ? data : (data && data.length ? data : []);
    const keywords = ['react', 'node', 'javascript', 'fullstack', 'developer', 'frontend', 'backend'];
    list.slice(0, 100).forEach(job => {
      const position = (job.position || job.title || '').toString();
      const company = (job.company || job.company_name || '').toString();
      const url = job.url ? (job.url.startsWith('http') ? job.url : BASE_URL + job.url) : `${BASE_URL}/remote-dev-jobs`;
      if (!position) return;
      const hasRelevantSkill = keywords.some(k => position.toLowerCase().includes(k));
      if (hasRelevantSkill) {
        results.push(normalizeJob({
          title: position,
          company: company || 'Company',
          location: (job.location || 'Remote').toString(),
          job_link: url,
          source: SOURCE,
          remote_status: 'remote'
        }));
      }
    });
    await delay(scrapeDelay);
  } catch (err) {
    console.warn('Remote OK scrape error (API may have changed)', err.message);
  }
  return results;
}

module.exports = { scrapeRemoteOk, SOURCE };
