/**
 * Internshala job scraper (jobs + internships)
 * https://internshala.com
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Internshala';
const BASE_URL = 'https://internshala.com';
const PAGES = [
  '/jobs/computer-science-jobs',
  '/jobs/web-development-jobs',
  '/jobs/javascript-jobs',
  '/jobs/react-js-jobs',
  '/jobs/node-js-jobs',
];

async function scrapeInternshala(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const seen = new Set();
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-IN,en;q=0.9',
    'Referer': 'https://internshala.com/'
  };

  for (const path of PAGES) {
    try {
      const { data } = await axios.get(`${BASE_URL}${path}`, { headers, timeout: 15000 });
      const $ = cheerio.load(data);

      $('.individual_internship, .internship_meta, [id^="individual_internship"]').each((_, el) => {
        const $el = $(el);
        const titleEl = $el.find('.job-title, .profile, h3').first();
        const title = titleEl.text().trim();
        let href = $el.find('a.view_detail_button, a[href*="/jobs/detail"], a[href*="/internship/detail"]').attr('href') || '';
        if (!href) href = titleEl.closest('a').attr('href') || $el.find('a').first().attr('href') || '';
        if (!href.startsWith('http')) href = BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const company = $el.find('.company_name, .company-name, h4').first().text().trim();
        const location = $el.find('.location_link, .location').first().text().trim();
        if (title && href && !seen.has(href)) {
          seen.add(href);
          results.push(normalizeJob({ title, company: company || 'Company', location, job_link: href, source: SOURCE }));
        }
      });

      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Internshala scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeInternshala, SOURCE };
