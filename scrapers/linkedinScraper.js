/**
 * LinkedIn Jobs scraper (Puppeteer - LinkedIn uses heavy JS and may require login for full data)
 */
const puppeteer = require('puppeteer');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'LinkedIn Jobs';
const BASE_URL = 'https://www.linkedin.com/jobs/search';

async function scrapeLinkedIn(options = {}) {
  const { headless = true, maxPages = 1, scrapeDelay = 3000 } = options;
  const results = [];
  const keywords = ['react developer', 'node.js developer', 'fullstack developer', 'javascript developer'];

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: headless ? 'new' : false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    for (const kw of keywords) {
      const url = `${BASE_URL}/?keywords=${encodeURIComponent(kw)}`;
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await delay(scrapeDelay);

      const jobs = await page.evaluate((src) => {
        const items = document.querySelectorAll('.jobs-search__results-list li, [data-job-id], .job-search-card');
        return Array.from(items).slice(0, 15).map(li => {
          const a = li.querySelector('a[href*="/jobs/view/"], a.base-card__full-link');
          const titleEl = li.querySelector('.base-search-card__title, .job-search-card__title');
          const companyEl = li.querySelector('.base-search-card__subtitle, .job-search-card__subtitle');
          const locEl = li.querySelector('.job-search-card__location, .base-search-card__metadata');
          const link = a ? (a.href || '') : '';
          return {
            title: titleEl ? titleEl.textContent.trim() : '',
            company: companyEl ? companyEl.textContent.trim() : '',
            location: locEl ? locEl.textContent.trim() : '',
            job_link: link,
            source: src
          };
        }).filter(j => j.job_link && j.title);
      }, SOURCE);

      for (const j of jobs) {
        results.push(normalizeJob({ ...j, source: SOURCE }));
      }
    }
  } finally {
    if (browser) await browser.close();
  }
  return results;
}

module.exports = { scrapeLinkedIn, SOURCE };
