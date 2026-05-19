/**
 * Email and phone extraction utilities using regex
 */

// HR/career-related email patterns (preferred prefixes)
const HR_EMAIL_PREFIXES = ['hr@', 'careers@', 'jobs@', 'recruitment@', 'recruit@', 'hiring@', 'talent@'];

// General email regex (RFC 5322 simplified)
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// International phone formats: +1, +91, +44, etc. and Indian formats
const PHONE_REGEX = /(?:\+?\d{1,4}[-.\s]?)?(?:\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}(?:[-.\s]?\d{1,4})?/g;

// Indian mobile: 10 digits, optional +91 or 0 prefix
const INDIAN_PHONE_REGEX = /(?:\+91[-.\s]?)?(?:0)?[6-9]\d{9}/g;

/**
 * Extract all emails from text
 * @param {string} text
 * @returns {string[]} unique emails
 */
function extractEmails(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = text.match(EMAIL_REGEX) || [];
  return [...new Set(matches.map(e => e.toLowerCase().trim()))];
}

/**
 * Extract HR/career-related emails (prioritized)
 * @param {string} text
 * @returns {{ hr: string[], other: string[] }}
 */
function extractHREmails(text) {
  const all = extractEmails(text);
  const hr = [];
  const other = [];
  for (const email of all) {
    const prefix = email.split('@')[0].toLowerCase();
    if (HR_EMAIL_PREFIXES.some(p => prefix === p.replace('@', ''))) {
      hr.push(email);
    } else {
      other.push(email);
    }
  }
  return { hr, other };
}

/**
 * Extract phone numbers from text (international + Indian)
 * @param {string} text
 * @returns {string[]} unique normalized numbers
 */
function extractPhones(text) {
  if (!text || typeof text !== 'string') return [];
  const intl = text.match(PHONE_REGEX) || [];
  const indian = text.match(INDIAN_PHONE_REGEX) || [];
  const combined = [...intl, ...indian]
    .map(p => p.replace(/[-.\s]/g, '').trim())
    .filter(p => p.length >= 10 && p.length <= 15);
  return [...new Set(combined)];
}

/**
 * Extract both emails and phones from HTML or text
 * @param {string} content
 * @returns {{ emails: string[], phones: string[], hrEmails: string[] }}
 */
function extractContacts(content) {
  const emails = extractEmails(content);
  const { hr } = extractHREmails(content);
  const phones = extractPhones(content);
  return {
    emails: [...new Set(emails)],
    hrEmails: [...new Set(hr)],
    phones: [...new Set(phones)]
  };
}

module.exports = {
  extractEmails,
  extractHREmails,
  extractPhones,
  extractContacts,
  EMAIL_REGEX,
  PHONE_REGEX,
  HR_EMAIL_PREFIXES
};
