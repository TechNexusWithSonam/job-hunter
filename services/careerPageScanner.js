/**
 * Career Page Scanner - check company websites for job/career paths
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { delay } = require('../utils/delay');

const CAREER_PATHS = ['/careers', '/jobs', '/career', '/join-us', '/work-with-us', '/opportunities', '/openings', '/we-are-hiring', '/hiring'];

/**
 * Check if a URL returns 200 and contains job-related content
 */
async function checkUrl(baseUrl, path) {
  const url = path.startsWith('http') ? path : `${baseUrl.replace(/\/$/, '')}${path}`;
  try {
    const { data, status } = await axios.get(url, {
      timeout: 10000,
      maxRedirects: 3,
      validateStatus: () => true,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }
    });
    if (status !== 200) return null;
    const $ = cheerio.load(data);
    const text = ($('body').text() || '').toLowerCase();
    const hasJobs = /job|career|position|opening|hiring|vacancy|apply|developer|engineer/.test(text);
    return hasJobs ? url : null;
  } catch {
    return null;
  }
}

/**
 * Scan a company base URL for career page
 * @param {string} baseUrl - e.g. https://example.com
 * @param {object} options - { scrapeDelay }
 * @returns {Promise<{ careerPage: string | null, jobsFound: boolean }>}
 */
async function scanCareerPage(baseUrl, options = {}) {
  const { scrapeDelay = 500 } = options;
  if (!baseUrl || !baseUrl.startsWith('http')) return { careerPage: null, jobsFound: false };

  let careerPage = null;
  for (const path of CAREER_PATHS) {
    const found = await checkUrl(baseUrl, path);
    if (found) {
      careerPage = found;
      break;
    }
    await delay(scrapeDelay);
  }
  return { careerPage, jobsFound: !!careerPage };
}

/**
 * Scan multiple company URLs
 * @param {{ url: string, title?: string }[]} companies
 * @returns {Promise<{ url: string, title: string, careerPage: string | null }[]>}
 */
async function scanCompanies(companies, options = {}) {
  const results = [];
  for (const c of companies) {
    const { careerPage } = await scanCareerPage(c.url, options);
    results.push({ url: c.url, title: c.title || c.url, careerPage });
    await delay(options.scrapeDelay || 800);
  }
  return results;
}

module.exports = { scanCareerPage, scanCompanies, CAREER_PATHS };
