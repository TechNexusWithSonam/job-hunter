/**
 * Shine.com job scraper (India)
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Shine';
const BASE_URL = 'https://www.shine.com';

async function scrapeShine(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const queries = ['react developer', 'nodejs developer', 'fullstack developer', 'javascript developer'];
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' };

  for (const q of queries) {
    try {
      const url = `${BASE_URL}/job-search/${encodeURIComponent(q.replace(/\s+/g, '-'))}-jobs`;
      const { data } = await axios.get(url, { headers, timeout: 15000 });
      const $ = cheerio.load(data);
      $('a[href*="/job/"], .jobCard, [data-job-id]').each((_, el) => {
        const $el = $(el);
        const a = $el.is('a') ? $el : $el.find('a[href*="/job/"]').first();
        const href = a.attr('href') || '';
        const link = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const title = (a.text() || $el.find('h2, .jobTitle').text() || '').trim();
        const company = ($el.find('.jobCard_company').text() || '').trim();
        const location = ($el.find('.jobCard_location').text() || '').trim();
        if (title && link) {
          results.push(normalizeJob({ title, company, location, job_link: link, source: SOURCE }));
        }
      });
      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Shine scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeShine, SOURCE };
