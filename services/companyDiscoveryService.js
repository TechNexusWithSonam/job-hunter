/**
 * Google Company Discovery System
 * Discovers companies via Google, deduplicates by website, runs career + HR scan, stores results.
 */
require('dotenv').config();
const { findCompanyWebsites } = require('./googleCompanyFinder');
const { scanCareerPage } = require('./careerPageScanner');
const { findContacts } = require('./hrContactFinder');
const { query } = require('../database/db');
const { delay } = require('../utils/delay');

const headless = process.env.PUPPETEER_HEADLESS !== 'false';
const scrapeDelay = parseInt(process.env.SCRAPE_DELAY || '2000', 10);

// One-time migration: add city column if missing
(async () => {
  try {
    const cols = await query("SHOW COLUMNS FROM companies LIKE 'city'");
    if (cols.length === 0) {
      await query("ALTER TABLE companies ADD COLUMN city VARCHAR(100) DEFAULT NULL");
      await query("ALTER TABLE companies ADD INDEX idx_city (city)");
    }
  } catch (_) {}
})();

/**
 * Check if company website already exists in DB (deduplication)
 */
async function websiteExists(website) {
  if (!website) return false;
  const rows = await query('SELECT id FROM companies WHERE website = ? LIMIT 1', [website]);
  return rows.length > 0;
}

/**
 * Save or update company with optional hr_email and phone
 */
async function saveCompany(companyName, website, careerPage, jobsFound, hrEmail = null, phone = null, city = null) {
  if (!website) return;
  try {
    await query(
      `INSERT INTO companies (company_name, website, career_page, jobs_found, hr_email, phone, city)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         company_name = VALUES(company_name),
         career_page = COALESCE(VALUES(career_page), career_page),
         jobs_found = GREATEST(COALESCE(jobs_found, 0), COALESCE(VALUES(jobs_found), 0)),
         hr_email = COALESCE(VALUES(hr_email), hr_email),
         phone = COALESCE(VALUES(phone), phone),
         city = COALESCE(VALUES(city), city),
         updated_at = NOW()`,
      [companyName, website, careerPage || null, jobsFound ? 1 : 0, hrEmail, phone, city || null]
    );
  } catch (e) {
    console.warn('Save company error:', e.message);
  }
}

async function saveContact(companyName, email, phone, contactType, sourceUrl) {
  if (!companyName) return;
  try {
    await query(
      `INSERT INTO contacts (company_name, email, phone, contact_type, source_url) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE email = COALESCE(VALUES(email), email), phone = COALESCE(VALUES(phone), phone)`,
      [companyName, email || null, phone || null, contactType || 'general', sourceUrl || null]
    );
  } catch (_) {}
}

/**
 * Run full company discovery: Google -> dedupe -> career scan -> HR scan -> save
 */
async function runCompanyDiscovery(options = {}) {
  const maxCompanies = options.maxCompanies || 50;
  const maxResultsPerQuery = options.maxResultsPerQuery || 8;
  const location = options.location || null;
  const remoteFirst = options.remoteFirst !== false;

  console.log('=== Google Company Discovery System ===');
  console.log(`Searching for IT companies${location ? ` in ${location}` : ' across India'}${remoteFirst ? ' (remote-first)' : ''}...`);
  const rawCompanies = await findCompanyWebsites({
    headless,
    maxResultsPerQuery,
    scrapeDelay,
    location,
    remoteFirst
  });

  const toProcess = [];
  for (const c of rawCompanies) {
    const exists = await websiteExists(c.url);
    if (!exists) toProcess.push(c);
    if (toProcess.length >= maxCompanies) break;
  }
  console.log(`Found ${rawCompanies.length} from Google; ${toProcess.length} new (after dedupe).`);

  let processed = 0;
  let contactsSaved = 0;

  for (const c of toProcess) {
    try {
      const companyName = c.companyName || c.resultTitle || c.url.replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '') || 'Company';

      // 1. Career page scanner
      const { careerPage, jobsFound } = await scanCareerPage(c.url, { scrapeDelay: 500 });
      await delay(400);

      // 2. HR contact scanner
      const contacts = await findContacts(companyName, c.url, careerPage || undefined, { scrapeDelay: 600 });
      const hrEmail = contacts.hrEmails && contacts.hrEmails[0] ? contacts.hrEmails[0] : null;
      const phone = contacts.phones && contacts.phones[0] ? contacts.phones[0] : null;

      // 3. Save company with summary fields
      await saveCompany(companyName, c.url, careerPage || null, jobsFound, hrEmail, phone, c.city || location || null);

      // 4. Save all contacts to contacts table
      for (const e of contacts.hrEmails || []) {
        await saveContact(companyName, e, null, 'hr', contacts.source_urls && contacts.source_urls[0]);
        contactsSaved++;
      }
      for (const e of (contacts.emails || []).filter(x => !(contacts.hrEmails || []).includes(x))) {
        await saveContact(companyName, e, null, 'general', contacts.source_urls && contacts.source_urls[0]);
        contactsSaved++;
      }
      for (const p of contacts.phones || []) {
        await saveContact(companyName, null, p, 'general', contacts.source_urls && contacts.source_urls[0]);
        contactsSaved++;
      }

      processed++;
      if (processed % 5 === 0) console.log(`  Processed ${processed}/${toProcess.length} companies.`);
      await delay(800);
    } catch (err) {
      console.warn('Company pipeline error:', err.message);
    }
  }

  console.log(`=== Discovery complete: ${processed} companies, ${contactsSaved} contact records. ===`);
  return { discovered: rawCompanies.length, processed, contactsSaved };
}

module.exports = {
  runCompanyDiscovery,
  websiteExists,
  saveCompany,
  saveContact
};
