#!/usr/bin/env node
/**
 * Google Company Discovery - run once per day to discover new companies,
 * scan career pages and HR contacts, and store in DB.
 * Schedule with cron or Task Scheduler:
 *   0 8 * * * cd /path/to/job-hunter && node scripts/companyDiscovery.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { runCompanyDiscovery } = require('../services/companyDiscoveryService');

runCompanyDiscovery({ maxCompanies: 30, maxResultsPerQuery: 8 })
  .then(result => {
    console.log('Company discovery finished:', result);
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
