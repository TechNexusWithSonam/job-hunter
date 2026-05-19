/**
 * Instahyre (India) job scraper
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Instahyre';
const BASE_URL = 'https://www.instahyre.com';

async function scrapeInstahyre(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' };

  try {
    const url = `${BASE_URL}/jobs`;
    const { data } = await axios.get(url, { headers, timeout: 15000 });
    const $ = cheerio.load(data);
    $('a[href*="/job/"], .job-listing, [data-job]').each((_, el) => {
      const $el = $(el);
      const a = $el.is('a') ? $el : $el.find('a[href*="/job/"]').first();
      const href = a.attr('href') || '';
      const link = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
      const title = (a.text() || $el.find('h3, .job-title').text() || '').trim();
      const company = ($el.find('.company-name').text() || '').trim();
      const location = ($el.find('.location').text() || '').trim();
      if (title && link) {
        results.push(normalizeJob({ title, company: company || 'Company', location, job_link: link, source: SOURCE }));
      }
    });
    await delay(scrapeDelay);
  } catch (err) {
    console.warn('Instahyre scrape error', err.message);
  }
  return results;
}

module.exports = { scrapeInstahyre, SOURCE };
