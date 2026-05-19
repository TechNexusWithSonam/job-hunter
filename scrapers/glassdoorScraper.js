/**
 * Glassdoor job scraper (Puppeteer)
 */
const puppeteer = require('puppeteer');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Glassdoor';
const BASE_URL = 'https://www.glassdoor.com/Job';

async function scrapeGlassdoor(options = {}) {
  const { headless = true, maxPages = 1, scrapeDelay = 3000 } = options;
  const results = [];
  const keywords = ['react developer', 'node developer', 'fullstack developer', 'javascript developer'];

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: headless ? 'new' : false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    for (const kw of keywords) {
      const url = `${BASE_URL}/jobs?q=${encodeURIComponent(kw)}`;
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await delay(scrapeDelay);

      const jobs = await page.evaluate((src) => {
        const cards = document.querySelectorAll('[data-test="jobListing"], .JobCard, .react-job-listing');
        return Array.from(cards).slice(0, 15).map(card => {
          const a = card.querySelector('a[href*="/job-listing"], a[data-test="job-link"]');
          const titleEl = card.querySelector('[data-test="job-title"], .JobCard_title');
          const companyEl = card.querySelector('[data-test="employer-name"], .JobCard_employerName');
          const locEl = card.querySelector('[data-test="job-location"], .JobCard_location');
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

module.exports = { scrapeGlassdoor, SOURCE };
