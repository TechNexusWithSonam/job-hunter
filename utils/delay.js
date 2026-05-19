/**
 * Delay helper for rate limiting scrapers
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms || 1000));
}

module.exports = { delay };
