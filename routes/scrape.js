const express = require('express');
const router = express.Router();
const { runJobScrapers, runCompanyAndContactsPipeline } = require('../services/jobAggregator');
const { runCompanyDiscovery } = require('../services/companyDiscoveryService');

router.post('/jobs', async (req, res) => {
  try {
    const platforms = req.body.platforms || null;
    const result = await runJobScrapers(platforms);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/companies', async (req, res) => {
  try {
    const max = req.body.maxCompanies || 20;
    const location = req.body.location || null;
    const remoteFirst = req.body.remoteFirst !== false;
    const result = await runCompanyDiscovery({ maxCompanies: max, maxResultsPerQuery: 8, location, remoteFirst });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
