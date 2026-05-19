/**
 * Fiverr is primarily for gigs; we treat "hire developer" style listings as job-like opportunities
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'Fiverr';
const BASE_URL = 'https://www.fiverr.com';

async function scrapeFiverr(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' };

  try {
    const url = `${BASE_URL}/search/gigs?query=react%20developer`;
    const { data } = await axios.get(url, { headers, timeout: 15000 });
    const $ = cheerio.load(data);
    $('a[href*="/gig/"]').each((_, el) => {
      const $a = $(el);
      const href = $a.attr('href') || '';
      const link = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
      const title = ($a.find('h3, .gig-title').text() || $a.text() || '').trim().substring(0, 300);
      if (title && link) {
        results.push(normalizeJob({
          title: title + ' (Gig)',
          company: 'Fiverr',
          location: 'Remote',
          job_link: link,
          source: SOURCE,
          remote_status: 'remote'
        }));
      }
    });
    await delay(scrapeDelay);
  } catch (err) {
    console.warn('Fiverr scrape error', err.message);
  }
  return results;
}

module.exports = { scrapeFiverr, SOURCE };
