/**
 * Base scraper utilities: normalize job shape, detect remote, etc.
 */

const REMOTE_KEYWORDS = ['remote', 'work from home', 'wfh', 'distributed', 'anywhere', 'telecommute'];
const HYBRID_KEYWORDS = ['hybrid', 'flexible', 'partially remote'];

function normalizeRemoteStatus(title = '', location = '', description = '') {
  const text = `${title} ${location} ${description}`.toLowerCase();
  if (REMOTE_KEYWORDS.some(k => text.includes(k))) return 'remote';
  if (HYBRID_KEYWORDS.some(k => text.includes(k))) return 'hybrid';
  return 'unknown';
}

function normalizeJob(raw) {
  return {
    title: (raw.title || '').trim().substring(0, 500),
    company: (raw.company || '').trim().substring(0, 255),
    location: (raw.location || '').trim().substring(0, 255),
    job_link: (raw.job_link || raw.link || '').trim().substring(0, 1000),
    remote_status: raw.remote_status || normalizeRemoteStatus(raw.title, raw.location, raw.description),
    source: raw.source || 'unknown',
    date_scraped: raw.date_scraped || new Date().toISOString().split('T')[0]
  };
}

module.exports = { normalizeRemoteStatus, normalizeJob };
