# AI Job Hunter + HR Contact Finder

Local full-stack software that finds software developer jobs and collects HR/recruiter contact details from company websites. Includes the **Google Company Discovery System** to automatically discover thousands of software companies via Google search and scan their sites for job openings and HR contacts.

## Tech Stack

- **Backend:** Node.js + Express
- **Database:** MySQL
- **Scraping:** Puppeteer, Axios, Cheerio
- **Frontend:** React dashboard

## Prerequisites

- Node.js 18+ 
- MySQL 8.0+ (or MariaDB)
- npm or yarn

## Setup

### 1. Install dependencies

```bash
cd job-hunter
npm install
cd frontend
npm install
cd ..
```

### 2. Configure MySQL

1. Start MySQL (e.g. WAMP/XAMPP or `mysql` service).
2. Create a database user if needed (optional; root with no password works locally).
3. Copy environment file and set your DB credentials:

```bash
copy .env.example .env   # Windows
# or: cp .env.example .env   # Linux/Mac
```

Edit `.env`:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=job_hunter
DB_PORT=3306
PUPPETEER_HEADLESS=true
SCRAPE_DELAY=2000
```

### 3. Create database and tables

Run the schema and init script:

```bash
# Option A: Run schema manually in MySQL
mysql -u root -p < database/schema.sql

# Option B: Use the init script (creates DB + tables)
npm run setup:db
```

### 4. Start the backend server

```bash
npm start
```

API runs at **http://localhost:5000**.

### 5. Run scrapers (collect jobs and contacts)

In a separate terminal (with the server optional for scraping):

```bash
npm run scrape
```

This runs all job platform scrapers and the **Google Company Discovery** pipeline (find companies via Google → dedupe by website → scan career pages → extract HR contacts → save to DB). Results are stored in MySQL.

To run **only** company discovery (no job scrapers):

```bash
node scripts/companyDiscovery.js
```

### 6. Start the React dashboard

```bash
npm run frontend
```

Dashboard runs at **http://localhost:3000** and proxies API requests to the backend (port 5000). Ensure the backend is running when using the dashboard.

## Project structure

```
job-hunter/
├── server.js              # Express app entry
├── package.json
├── .env.example
├── database/
│   ├── schema.sql         # MySQL schema
│   ├── db.js              # DB connection pool
│   └── initDb.js          # Init DB + tables
├── scrapers/              # Per-platform job scrapers
│   ├── baseScraper.js
│   ├── indeedScraper.js
│   ├── naukriScraper.js
│   ├── linkedinScraper.js
│   ├── glassdoorScraper.js
│   ├── monsterScraper.js
│   ├── simplyHiredScraper.js
│   ├── timesJobsScraper.js
│   ├── shineScraper.js
│   ├── freshersworldScraper.js
│   ├── wellfoundScraper.js
│   ├── turingScraper.js
│   ├── remoteOkScraper.js
│   ├── weWorkRemotelyScraper.js
│   ├── flexJobsScraper.js
│   ├── upworkScraper.js
│   ├── fiverrScraper.js
│   ├── hiredScraper.js
│   ├── cutshortScraper.js
│   ├── instahyreScraper.js
│   └── index.js
├── services/
│   ├── jobAggregator.js           # Runs all scrapers, saves to DB
│   ├── companyDiscoveryService.js  # Google discovery + dedupe + career/HR scan
│   ├── googleCompanyFinder.js     # Google search (company URL, name, title)
│   ├── careerPageScanner.js       # /careers, /jobs, /join-us, etc.
│   └── hrContactFinder.js         # HR/careers/jobs/recruitment/talent emails + phones
├── routes/
│   ├── jobs.js
│   ├── contacts.js
│   ├── companies.js
│   └── scrape.js
├── utils/
│   ├── extractors.js    # Email/phone regex
│   ├── skillFilter.js   # React, Node, etc.
│   └── delay.js
├── scripts/
│   ├── dailyScrape.js       # Full daily run (jobs + company discovery)
│   └── companyDiscovery.js  # Company discovery only (for daily scheduler)
└── frontend/            # React dashboard
    ├── public/
    ├── src/
    │   ├── App.js
    │   ├── index.js
    │   └── index.css
    └── package.json
```

## API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/jobs | List jobs (query: remote, skill, source, limit, offset) |
| GET | /api/jobs/sources | List distinct job sources |
| GET | /api/jobs/stats | Total and remote job counts |
| GET | /api/contacts | List contacts (query: company, limit, offset) |
| GET | /api/companies | List companies (query: jobsOpenings=true for has job openings only, limit, offset) |
| POST | /api/scrape/jobs | Trigger job scrapers |
| POST | /api/scrape/companies | Trigger Google Company Discovery (find → dedupe → career scan → HR scan) |

## Automation (daily run)

- **Full run** (jobs + company discovery): `node scripts/dailyScrape.js`
- **Company discovery only** (Google → career/HR scan): `node scripts/companyDiscovery.js`

**Windows Task Scheduler:** Create a daily task that runs e.g.:

```
node "C:\path\to\job-hunter\scripts\companyDiscovery.js"
```

Set "Start in" to your `job-hunter` folder and ensure Node is in PATH.

**Linux/Mac cron (e.g. company discovery at 8:00 AM daily):**

```
0 8 * * * cd /path/to/job-hunter && node scripts/companyDiscovery.js >> /tmp/job-discovery.log 2>&1
```

## Google Company Discovery System

1. **Google Search** – Queries: "software company careers page", "IT company hiring developers", "software companies hiring remote developers", "startup hiring developers", "site:.com careers software developer". Extracts company website URL, company name, and result title. Results per query are limited to reduce blocking.
2. **Deduplication** – Before inserting, the system checks if the company website already exists in the database and skips duplicates.
3. **Career page scanner** – For each new company, checks `/careers`, `/jobs`, `/career`, `/join-us`, `/work-with-us`; if a page exists with job-related content, `jobs_found` is set to true.
4. **HR contact scanner** – Scans `/`, `/contact`, `/about`, `/team`, `/careers` and extracts emails matching `hr@`, `careers@`, `jobs@`, `recruitment@`, `talent@` and phone numbers (regex).
5. **Storage** – Companies table stores: company_name, website, career_page, jobs_found, hr_email, phone. Contacts table stores all extracted emails/phones per company.

**Dashboard:** Use the **Companies** tab to view discovered companies, with filter **Has job openings only**. Run company discovery from the "Run company discovery" button or via `POST /api/scrape/companies`.

## Skill filters

Jobs are tagged and filterable by: React, Node.js, Laravel, Fullstack, MERN, JavaScript. Use the dashboard skill dropdown or `?skill=react` (etc.) on `/api/jobs`.

## Notes

- Job sites may change their HTML; scrapers might need selector updates.
- Some sites (e.g. LinkedIn, Indeed) may rate-limit or block headless browsers; use delays and avoid excessive runs.
- Google search via Puppeteer may show CAPTCHA if run too often; increase `SCRAPE_DELAY` or reduce frequency.
- All data is stored locally in MySQL; no cloud or hosting required.

## License

MIT
