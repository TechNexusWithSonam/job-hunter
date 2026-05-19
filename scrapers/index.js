/**
 * Export all job platform scrapers
 */
const { scrapeIndeed } = require('./indeedScraper');
const { scrapeNaukri } = require('./naukriScraper');
const { scrapeLinkedIn } = require('./linkedinScraper');
const { scrapeGlassdoor } = require('./glassdoorScraper');
const { scrapeMonster } = require('./monsterScraper');
const { scrapeSimplyHired } = require('./simplyHiredScraper');
const { scrapeTimesJobs } = require('./timesJobsScraper');
const { scrapeShine } = require('./shineScraper');
const { scrapeFreshersworld } = require('./freshersworldScraper');
const { scrapeWellfound } = require('./wellfoundScraper');
const { scrapeTuring } = require('./turingScraper');
const { scrapeRemoteOk } = require('./remoteOkScraper');
const { scrapeWeWorkRemotely } = require('./weWorkRemotelyScraper');
const { scrapeFlexJobs } = require('./flexJobsScraper');
const { scrapeUpwork } = require('./upworkScraper');
const { scrapeFiverr } = require('./fiverrScraper');
const { scrapeHired } = require('./hiredScraper');
const { scrapeCutShort } = require('./cutshortScraper');
const { scrapeInstahyre } = require('./instahyreScraper');
const { scrapeFoundit } = require('./founditScraper');
const { scrapeInternshala } = require('./internshalaScraper');
const { scrapeHirect } = require('./hirectScraper');
const { scrapeApna } = require('./apnaScraper');

const SCRAPERS = [
  { name: 'Indeed', fn: scrapeIndeed },
  { name: 'Naukri', fn: scrapeNaukri },
  { name: 'LinkedIn Jobs', fn: scrapeLinkedIn },
  { name: 'Glassdoor', fn: scrapeGlassdoor },
  { name: 'Foundit', fn: scrapeFoundit },
  { name: 'Internshala', fn: scrapeInternshala },
  { name: 'Hirect', fn: scrapeHirect },
  { name: 'Apna', fn: scrapeApna },
  { name: 'CutShort', fn: scrapeCutShort },
  { name: 'Instahyre', fn: scrapeInstahyre },
  { name: 'Shine', fn: scrapeShine },
  { name: 'TimesJobs', fn: scrapeTimesJobs },
  { name: 'Monster', fn: scrapeMonster },
  { name: 'SimplyHired', fn: scrapeSimplyHired },
  { name: 'Freshersworld', fn: scrapeFreshersworld },
  { name: 'Wellfound', fn: scrapeWellfound },
  { name: 'Turing', fn: scrapeTuring },
  { name: 'Remote OK', fn: scrapeRemoteOk },
  { name: 'We Work Remotely', fn: scrapeWeWorkRemotely },
  { name: 'FlexJobs', fn: scrapeFlexJobs },
  { name: 'Upwork', fn: scrapeUpwork },
  { name: 'Fiverr', fn: scrapeFiverr },
  { name: 'Hired', fn: scrapeHired },
];

module.exports = {
  SCRAPERS,
  scrapeIndeed, scrapeNaukri, scrapeLinkedIn, scrapeGlassdoor,
  scrapeMonster, scrapeSimplyHired, scrapeTimesJobs, scrapeShine,
  scrapeFreshersworld, scrapeWellfound, scrapeTuring, scrapeRemoteOk,
  scrapeWeWorkRemotely, scrapeFlexJobs, scrapeUpwork, scrapeFiverr,
  scrapeHired, scrapeCutShort, scrapeInstahyre,
  scrapeFoundit, scrapeInternshala, scrapeHirect, scrapeApna
};
