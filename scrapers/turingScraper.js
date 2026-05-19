/**
 * Turing.com remote jobs scraper
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Turing';
const BASE_URL = 'https://www.turing.com';

async function scrapeTuring(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' };

  try {
    const url = `${BASE_URL}/jobs`;
    const { data } = await axios.get(url, { headers, timeout: 15000 });
    const $ = cheerio.load(data);
    $('a[href*="/jobs/"], .job-card, [data-job]').each((_, el) => {
      const $el = $(el);
      const a = $el.is('a') ? $el : $el.find('a[href*="/jobs/"]').first();
      const href = a.attr('href') || '';
      const link = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
      const title = (a.text() || $el.find('h3, .job-title').text() || '').trim();
      const company = ($el.find('.company-name').text() || 'Turing').trim();
      if (title && link) {
        results.push(normalizeJob({
          title,
          company: company || 'Turing',
          location: 'Remote',
          job_link: link,
          source: SOURCE,
          remote_status: 'remote'
        }));
      }
    });
    await delay(scrapeDelay);
  } catch (err) {
    console.warn('Turing scrape error', err.message);
  }
  return results;
}

module.exports = { scrapeTuring, SOURCE };
