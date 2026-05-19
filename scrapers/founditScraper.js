/**
 * Foundit (formerly Monster India) job scraper
 * https://www.foundit.in
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Foundit';
const BASE_URL = 'https://www.foundit.in';
const QUERIES = ['react-developer', 'nodejs-developer', 'fullstack-developer', 'javascript-developer', 'mern-developer'];

async function scrapeFoundit(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const seen = new Set();
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': 'https://www.foundit.in/'
  };

  for (const q of QUERIES) {
    try {
      const url = `${BASE_URL}/srp/results?query=${encodeURIComponent(q)}&limit=20`;
      const { data } = await axios.get(url, { headers, timeout: 15000 });
      const $ = cheerio.load(data);

      // Card-based selectors
      $('[data-job-id], .jobCard, .card-apply-content, .srpResultCardContainer').each((_, el) => {
        const $el = $(el);
        const titleEl = $el.find('.jobTitle, .title, h3 a, .job-tittle').first();
        const title = titleEl.text().trim() || titleEl.attr('title') || '';
        let href = titleEl.attr('href') || $el.find('a').first().attr('href') || '';
        if (!href.startsWith('http')) href = BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const company = $el.find('.companyName, .company-name, .comp-name').first().text().trim();
        const location = $el.find('.location, .loc').first().text().trim();
        if (title && href && !seen.has(href)) {
          seen.add(href);
          results.push(normalizeJob({ title, company: company || 'Company', location, job_link: href, source: SOURCE }));
        }
      });

      // Fallback: link-based
      $('a[href*="/job/"], a[href*="/srp/"]').each((_, el) => {
        const $a = $(el);
        const href = $a.attr('href') || '';
        const full = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const title = $a.text().trim();
        if (title && full && full.includes('/job/') && !seen.has(full)) {
          seen.add(full);
          results.push(normalizeJob({ title, company: 'Company', location: '', job_link: full, source: SOURCE }));
        }
      });

      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Foundit scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeFoundit, SOURCE };
