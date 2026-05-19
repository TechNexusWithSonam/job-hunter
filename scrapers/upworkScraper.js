/**
 * Upwork freelancer jobs (contracts/projects)
 */
const puppeteer = require('puppeteer');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Upwork';
const BASE_URL = 'https://www.upwork.com';

async function scrapeUpwork(options = {}) {
  const { headless = true, scrapeDelay = 3000 } = options;
  const results = [];

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: headless ? 'new' : false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    const url = `${BASE_URL}/nx/find/work/?q=react%20developer`;
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(scrapeDelay);

    const jobs = await page.evaluate((src) => {
      const cards = document.querySelectorAll('[data-test="JobTile"], .job-tile, a[href*="/job/"]');
      return Array.from(cards).slice(0, 15).map(card => {
        const a = card.querySelector('a[href*="/job/"]') || (card.tagName === 'A' ? card : null);
        const link = a ? (a.href || '') : '';
        const titleEl = card.querySelector('h2, [data-test="job-title"], .job-title');
        return {
          title: titleEl ? titleEl.textContent.trim() : (card.textContent || '').trim().substring(0, 200),
          company: 'Upwork Client',
          location: 'Remote',
          job_link: link,
          source: src,
          remote_status: 'remote'
        };
      }).filter(j => j.job_link && j.title);
    }, SOURCE);

    for (const j of jobs) {
      results.push(normalizeJob({ ...j, source: SOURCE }));
    }
  } finally {
    if (browser) await browser.close();
  }
  return results;
}

module.exports = { scrapeUpwork, SOURCE };
