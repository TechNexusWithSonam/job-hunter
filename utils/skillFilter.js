/**
 * Skill-based job filtering for developer roles
 */

const TARGET_SKILLS = [
  'react developer',
  'react js',
  'reactjs',
  'node.js developer',
  'nodejs developer',
  'laravel developer',
  'fullstack developer',
  'full stack developer',
  'full-stack developer',
  'mern developer',
  'mern stack',
  'javascript developer',
  'js developer',
  'frontend developer',
  'backend developer',
  'software developer',
  'web developer'
];

const SKILL_KEYWORDS = [
  'react',
  'node',
  'node.js',
  'laravel',
  'fullstack',
  'full stack',
  'mern',
  'javascript',
  'vue',
  'angular',
  'typescript',
  'express',
  'mongodb',
  'mysql',
  'php',
  'python',
  'developer',
  'software engineer'
];

/**
 * Check if job title/description matches target skills
 * @param {string} title - Job title
 * @param {string} [description] - Optional job description
 * @returns {boolean}
 */
function matchesTargetSkills(title, description = '') {
  const text = `${(title || '').toLowerCase()} ${(description || '').toLowerCase()}`;
  return TARGET_SKILLS.some(skill => text.includes(skill));
}

/**
 * Get which skill category a job belongs to (for filtering in UI)
 * @param {string} title
 * @param {string} [description]
 * @returns {string[]} e.g. ['react', 'fullstack']
 */
function getSkillTags(title, description = '') {
  const text = `${(title || '').toLowerCase()} ${(description || '').toLowerCase()}`;
  const tags = [];
  if (/\breact\b|reactjs|react\.js/i.test(text)) tags.push('react');
  if (/\bnode\.?js\b|nodejs/i.test(text)) tags.push('node');
  if (/\blaravel\b/i.test(text)) tags.push('laravel');
  if (/fullstack|full-stack|full stack/i.test(text)) tags.push('fullstack');
  if (/\bmern\b/i.test(text)) tags.push('mern');
  if (/javascript|js developer/i.test(text)) tags.push('javascript');
  return tags;
}

/**
 * Filter a list of jobs by skill
 * @param {Array} jobs - Array of job objects with title (and optionally description)
 * @param {string} [skill] - Optional: 'react' | 'node' | 'laravel' | 'fullstack' | 'mern' | 'javascript'
 * @returns {Array}
 */
function filterJobsBySkill(jobs, skill) {
  if (!skill) return jobs.filter(j => matchesTargetSkills(j.title, j.description));
  const s = skill.toLowerCase();
  return jobs.filter(j => {
    const tags = getSkillTags(j.title, j.description);
    return tags.includes(s);
  });
}

module.exports = {
  TARGET_SKILLS,
  SKILL_KEYWORDS,
  matchesTargetSkills,
  getSkillTags,
  filterJobsBySkill
};
