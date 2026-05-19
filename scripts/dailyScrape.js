#!/usr/bin/env node
/**
 * Daily scheduled scrape script.
 * Run with: node scripts/dailyScrape.js
 * Or schedule with cron (Linux/Mac) or Task Scheduler (Windows):
 * 0 8 * * * cd /path/to/job-hunter && node scripts/dailyScrape.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { runAll } = require('../services/jobAggregator');

runAll()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
