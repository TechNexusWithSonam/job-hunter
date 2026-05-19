/**
 * TimesJobs scraper (India)
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeJob } = require('./baseScraper');
const { delay } = require('../utils/delay');

const SOURCE = 'TimesJobs';
const BASE_URL = 'https://www.timesjobs.com';

async function scrapeTimesJobs(options = {}) {
  const { scrapeDelay = 2000 } = options;
  const results = [];
  const queries = ['react developer', 'node js developer', 'fullstack developer', 'javascript developer'];
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' };

  for (const q of queries) {
    try {
      const url = `${BASE_URL}/candidate/job-search.html?searchType=personal&sort=p&txtKeywords=${encodeURIComponent(q)}`;
      const { data } = await axios.get(url, { headers, timeout: 15000 });
      const $ = cheerio.load(data);
      $('.clearfix.job-bx, .joblist, ul.joblist li').each((_, el) => {
        const $el = $(el);
        const a = $el.find('a[href*="job-detail"], a[href*="joblist"]').first();
        const href = a.attr('href') || '';
        const link = href.startsWith('http') ? href : BASE_URL + (href.startsWith('/') ? href : '/' + href);
        const title = (a.text() || $el.find('h2, .job-title').text() || '').trim();
        const company = ($el.find('.joblist-comp-name, .company').text() || '').trim();
        const location = ($el.find('.top-jd-dtl li, .loc').text() || '').trim();
        if (title && link) {
          results.push(normalizeJob({ title, company, location, job_link: link, source: SOURCE }));
        }
      });
      await delay(scrapeDelay);
    } catch (err) {
      console.warn('TimesJobs scrape error', err.message);
    }
  }
  return results;
}

module.exports = { scrapeTimesJobs, SOURCE };
