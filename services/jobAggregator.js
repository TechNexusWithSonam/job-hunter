/**
 * Job Aggregator - runs all scrapers and stores results in MySQL
 */
require('dotenv').config();
const { SCRAPERS } = require('../scrapers');
const { runCompanyDiscovery } = require('./companyDiscoveryService');
const { query } = require('../database/db');
const { getSkillTags } = require('../utils/skillFilter');
const { delay } = require('../utils/delay');

const headless = process.env.PUPPETEER_HEADLESS !== 'false';
const scrapeDelay = parseInt(process.env.SCRAPE_DELAY || '2000', 10);

async function saveJobs(jobs) {
  if (!jobs.length) return 0;
  let saved = 0;
  for (const j of jobs) {
    try {
      const skillsKeyword = getSkillTags(j.title).join(', ');
      await query(
        `INSERT INTO jobs (title, company, location, source, job_link, remote_status, skills_keywords)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE title = VALUES(title), created_at = IF(created_at IS NULL, NOW(), created_at)`,
        [j.title, j.company, j.location || null, j.source, (j.job_link || '').substring(0, 1000), j.remote_status || 'unknown', skillsKeyword || null]
      );
      saved++;
    } catch (e) {
      // duplicate or constraint; skip
    }
  }
  return saved;
}

// Company/contact saving is handled by companyDiscoveryService when running discovery pipeline

async function runJobScrapers(platforms = null) {
  const toRun = platforms ? SCRAPERS.filter(s => platforms.includes(s.name)) : SCRAPERS;
  let totalJobs = [];
  for (const { name, fn } of toRun) {
    try {
      console.log(`Scraping ${name}...`);
      const jobs = await fn({ headless, scrapeDelay });
      totalJobs = totalJobs.concat(jobs);
      console.log(`  ${name}: ${jobs.length} jobs`);
      await delay(scrapeDelay);
    } catch (err) {
      console.warn(`  ${name} failed:`, err.message);
    }
  }
  const saved = await saveJobs(totalJobs);
  console.log(`Total jobs saved: ${saved}`);
  return { total: totalJobs.length, saved };
}

async function runCompanyAndContactsPipeline(maxCompanies = 20) {
  return runCompanyDiscovery({ maxCompanies, maxResultsPerQuery: 8 });
}

async function runAll() {
  console.log('=== Job Aggregator started ===');
  await runJobScrapers();
  await runCompanyAndContactsPipeline(15);
  console.log('=== Job Aggregator finished ===');
}

if (require.main === module) {
  runAll().catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runAll, runJobScrapers, runCompanyAndContactsPipeline, saveJobs };
