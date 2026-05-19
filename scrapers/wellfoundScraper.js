/**
 * Wellfound (AngelList Talent) job scraper
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Wellfound';
const BASE_URL = 'https://wellfound.com';

async function scrapeWellfound(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const queries = ['react', 'node', 'fullstack', 'javascript'];
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' };

  for (const q of queries) {
    try {
      const url = `${BASE_URL}/role/s/developer?query=${encodeURIComponent(q)}`;
      const { data } = await axios.get(url, { headers, timeout: 15000 });
      const $ = cheerio.load(data);
      $('a[href*="/jobs/"], a[href*="/role/"], .job_card, [data-test="job-card"]').each((_, el) => {
        const $el = $(el);
        const a = $el.is('a') ? $el : $el.find('a[href*="/jobs/"], a[href*="/role/"]').first();
        const href = a.attr('href') || '';
        const link = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const title = (a.text() || $el.find('h3, .title').text() || '').trim();
        const company = ($el.find('.company, .startup-name').text() || '').trim();
        const location = ($el.find('.location').text() || '').trim();
        if (title && link) {
          results.push(normalizeJob({ title, company, location, job_link: link, source: SOURCE }));
        }
      });
      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Wellfound scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeWellfound, SOURCE };
