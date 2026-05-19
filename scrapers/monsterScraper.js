/**
 * Monster job scraper (Axios + Cheerio / Puppeteer)
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Monster';
const BASE_URL = 'https://www.monster.com';

async function scrapeMonster(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const queries = ['react-developer', 'node-js-developer', 'fullstack-developer', 'javascript-developer'];
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  };

  for (const q of queries) {
    try {
      const url = `${BASE_URL}/jobs/search/?q=${encodeURIComponent(q.replace(/-/g, ' '))}`;
      const { data } = await axios.get(url, { headers, timeout: 15000 });
      const $ = cheerio.load(data);
      $('[data-job-id], .card-content, .job-tile, a[href*="/job-openings/"]').each((_, el) => {
        const $el = $(el);
        const a = $el.find('a[href*="/job-openings/"], a[href*="/jobs/"]').first();
        const href = a.attr('href') || '';
        const link = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const title = (a.text() || $el.find('h2, .title').text() || '').trim();
        const company = ($el.find('.company, .company-name').text() || '').trim();
        const location = ($el.find('.location').text() || '').trim();
        if (title && link) {
          results.push(normalizeJob({ title, company, location, job_link: link, source: SOURCE }));
        }
      });
      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Monster scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeMonster, SOURCE };
