/**
 * Naukri.com job scraper
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Naukri';
const BASE_URL = 'https://www.naukri.com';
const QUERIES = [
  'react-developer-jobs',
  'nodejs-developer-jobs',
  'full-stack-developer-jobs',
  'javascript-developer-jobs',
  'mern-stack-developer-jobs',
];

async function scrapeNaukri(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const seen = new Set();
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-IN,en;q=0.9',
    'Referer': 'https://www.naukri.com/'
  };

  for (const slug of QUERIES) {
    try {
      const url = `${BASE_URL}/${slug}`;
      const { data } = await axios.get(url, { headers, timeout: 15000 });
      const $ = cheerio.load(data);

      $('article.jobTuple, .cust-job-tuple, [class*="jobTuple"]').each((_, el) => {
        const $el = $(el);
        const titleEl = $el.find('a.title, .jobtitle, a[class*="title"]').first();
        const title = (titleEl.text() || titleEl.attr('title') || '').trim();
        let href = titleEl.attr('href') || '';
        if (!href.startsWith('http')) href = BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const company = $el.find('.companyName a, .comp-name').first().text().trim();
        const location = $el.find('.location span, .locWdth').first().text().trim();
        if (title && href && href.includes('naukri.com') && !seen.has(href)) {
          seen.add(href);
          results.push(normalizeJob({ title, company: company || 'Company', location, job_link: href, source: SOURCE }));
        }
      });

      $('a[href*="naukri.com/"][href*="-jd-"]').each((_, el) => {
        const $a = $(el);
        const href = $a.attr('href') || '';
        const title = ($a.attr('title') || $a.text()).trim();
        if (title && href && !seen.has(href)) {
          seen.add(href);
          results.push(normalizeJob({ title, company: 'Company', location: '', job_link: href, source: SOURCE }));
        }
      });

      await delay(scrapeDelay);
    } catch (err) {
      console.warn('Naukri scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeNaukri, SOURCE };
