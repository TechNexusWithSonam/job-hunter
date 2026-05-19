/**
 * Indeed job scraper (Puppeteer - JS-rendered listings)
 */
const puppeteer = require('puppeteer');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Indeed';
const BASE_URL = 'https://www.indeed.com';
const SEARCH_QUERIES = ['react developer', 'node.js developer', 'fullstack developer', 'javascript developer', 'mern developer'];

async function scrapeIndeed(options = {}) {
  const { headless = true, maxPages = 2, scrapeDelay = 2000 } = options;
  const results = [];

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: headless ? 'new' : false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1280, height: 800 });

    for (const q of SEARCH_QUERIES) {
      const url = `${BASE_URL}/jobs?q=${encodeURIComponent(q)}&l=`;
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await delay(scrapeDelay);

      for (let p = 0; p < maxPages; p++) {
        const jobs = await page.evaluate((src) => {
          const cards = document.querySelectorAll('.job_seen_beacon, [data-jk], .jobsearch-ResultsList > div');
          return Array.from(cards).slice(0, 15).map(card => {
            const linkEl = card.querySelector('a[href*="/rc/clk?"], a[href*="/viewjob"], a.jcs-JobTitle');
            const link = linkEl ? (linkEl.href || '').replace(/^https?:\/\/[^/]+/, 'https://www.indeed.com') : '';
            const titleEl = card.querySelector('h2, .jcs-JobTitle, [class*="jobTitle"]');
            const companyEl = card.querySelector('[data-testid="company-name"], .companyName');
            const locEl = card.querySelector('.companyLocation, [class*="location"]');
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

        const nextBtn = await page.$('a[data-testid="pagination-page-next"], a[aria-label="Next Page"]');
        if (!nextBtn) break;
        await nextBtn.click();
        await delay(scrapeDelay);
      }
    }
  } finally {
    if (browser) await browser.close();
  }
  return results;
}

module.exports = { scrapeIndeed, SOURCE };
