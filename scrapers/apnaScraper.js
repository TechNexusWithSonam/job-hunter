/**
 * Apna job scraper
 * https://apna.co
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Apna';
const BASE_URL = 'https://apna.co';
const QUERIES = ['react-developer', 'web-developer', 'software-developer', 'javascript-developer', 'full-stack-developer'];

async function scrapeApna(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const seen = new Set();
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-IN,en;q=0.9',
    'Referer': 'https://apna.co/'
  };

  for (const q of QUERIES) {
    try {
      const url = `${BASE_URL}/jobs/${q}`;
      const { data } = await axios.get(url, { headers, timeout: 15000 });
      const $ = cheerio.load(data);

      $('[class*="jobCard"], [class*="job-card"], [data-testid*="job"]').each((_, el) => {
        const $el = $(el);
        const titleEl = $el.find('h2, h3, [class*="title"], [class*="designation"]').first();
        const title = titleEl.text().trim();
        let href = $el.find('a').first().attr('href') || '';
        if (!href.startsWith('http')) href = BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const company = $el.find('[class*="company"], [class*="employer"]').first().text().trim();
        const location = $el.find('[class*="location"], [class*="city"]').first().text().trim();
        if (title && href && !seen.has(href)) {
          seen.add(href);
          results.push(normalizeJob({ title, company: company || 'Company', location, job_link: href, source: SOURCE }));
        }
      });

      // Fallback: job links
      $('a[href*="/jobs/"]').each((_, el) => {
        const $a = $(el);
        const href = $a.attr('href') || '';
        const full = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const title = $a.find('h2, h3, [class*="title"]').text().trim() || $a.text().trim();
        if (title && title.length > 3 && title.length < 200 && !seen.has(full) && full !== url) {
          seen.add(full);
          results.push(normalizeJob({ title, company: 'Company', location: '', job_link: full, source: SOURCE }));
        }
      });

      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Apna scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeApna, SOURCE };
