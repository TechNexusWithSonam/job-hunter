/**
 * HR Contact Finder - scan company pages for HR/recruiter emails and phones
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { extractContacts } = require('../utils/extractors');
const { delay } = require('../utils/delay');

// Scan: homepage, contact, about, team, careers (per spec)
const CONTACT_PATHS = ['/', '/contact', '/about', '/team', '/careers', '/about-us', '/contact-us'];

/**
 * Fetch page HTML
 */
async function fetchPage(url) {
  try {
    const { data } = await axios.get(url, {
      timeout: 10000,
      maxRedirects: 3,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }
    });
    return typeof data === 'string' ? data : '';
  } catch {
    return '';
  }
}

/**
 * Extract contacts from HTML text
 */
function extractFromHtml(html) {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const { emails, hrEmails, phones } = extractContacts(html + ' ' + text);
  return {
    emails: [...new Set(emails)],
    hrEmails: [...new Set(hrEmails)],
    phones: [...new Set(phones)]
  };
}

/**
 * Find HR/recruitment contacts for a company
 * @param {string} companyName
 * @param {string} baseUrl - company website
 * @param {string} [careerPageUrl] - optional career page URL
 * @param {object} options - { scrapeDelay }
 * @returns {Promise<{ company_name: string, emails: string[], phones: string[], hrEmails: string[], source_urls: string[] }>}
 */
async function findContacts(companyName, baseUrl, careerPageUrl = null, options = {}) {
  const { scrapeDelay = 600 } = options;
  const base = baseUrl.replace(/\/$/, '');
  const urlsToScan = [baseUrl];
  if (careerPageUrl && careerPageUrl !== baseUrl) urlsToScan.push(careerPageUrl);
  for (const path of CONTACT_PATHS) {
    const u = path === '/' ? base : `${base}${path}`;
    if (!urlsToScan.includes(u)) urlsToScan.push(u);
  }

  const allEmails = new Set();
  const allPhones = new Set();
  const hrEmails = new Set();
  const sourceUrls = [];

  for (const url of urlsToScan.slice(0, 10)) {
    const html = await fetchPage(url);
    if (!html) continue;
    sourceUrls.push(url);
    const { emails, hrEmails: hr, phones } = extractFromHtml(html);
    hr.forEach(e => hrEmails.add(e));
    emails.forEach(e => allEmails.add(e));
    phones.forEach(p => allPhones.add(p));
    await delay(scrapeDelay);
  }

  return {
    company_name: companyName,
    emails: [...allEmails],
    hrEmails: [...hrEmails],
    phones: [...allPhones],
    source_urls: sourceUrls
  };
}

module.exports = { findContacts, extractFromHtml, CONTACT_PATHS };
