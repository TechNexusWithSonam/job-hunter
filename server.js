require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const jobsRouter = require('./routes/jobs');
const contactsRouter = require('./routes/contacts');
const companiesRouter = require('./routes/companies');
const scrapeRouter = require('./routes/scrape');
const applyRouter = require('./routes/apply');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/jobs', jobsRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/companies', companiesRouter);
app.use('/api/scrape', scrapeRouter);
app.use('/api/apply', applyRouter);

// Serve React build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'frontend', 'build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'build', 'index.html'));
  });
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`AI Job Hunter API running at http://localhost:${PORT}`);
});
