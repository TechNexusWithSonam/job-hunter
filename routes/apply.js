const express = require('express');
const router = express.Router();
const multer = require('multer');
const nodemailer = require('nodemailer');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const path = require('path');
const { query } = require('../database/db');

const RESUME_PATH = path.join(__dirname, '..', 'data', 'resume.json');
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => cb(null, 'resume' + path.extname(file.originalname))
});
const upload = new multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.pdf', '.txt'].includes(ext)) cb(null, true);
    else cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only PDF or TXT files are supported'));
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

// One-time migration: add applied_at column if missing
(async () => {
  try {
    const cols = await query("SHOW COLUMNS FROM companies LIKE 'applied_at'");
    if (cols.length === 0) {
      await query('ALTER TABLE companies ADD COLUMN applied_at DATETIME DEFAULT NULL');
    }
  } catch (_) {}
})();

async function parseResumeText(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return data.text || '';
  }
  return fs.readFileSync(filePath, 'utf8');
}

function extractCandidateName(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  return lines[0] || 'Candidate';
}

// GET /api/apply/resume
router.get('/resume', (req, res) => {
  if (fs.existsSync(RESUME_PATH)) {
    res.json(JSON.parse(fs.readFileSync(RESUME_PATH, 'utf8')));
  } else {
    res.json(null);
  }
});

// POST /api/apply/resume
router.post('/resume', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const text = await parseResumeText(req.file.path);
    const candidateName = extractCandidateName(text);
    const info = {
      filename: req.file.originalname,
      filePath: req.file.path,
      candidateName,
      textPreview: text.substring(0, 400),
      uploadedAt: new Date().toISOString()
    };
    fs.writeFileSync(RESUME_PATH, JSON.stringify(info, null, 2));
    res.json({ ok: true, candidateName, filename: req.file.originalname });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/apply/send
router.post('/send', async (req, res) => {
  const { companyId, companyName, hrEmail, jobTitle, customSubject, customBody } = req.body;
  if (!hrEmail) return res.status(400).json({ error: 'No HR email for this company' });
  if (!fs.existsSync(RESUME_PATH)) return res.status(400).json({ error: 'Upload your resume first' });
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return res.status(400).json({ error: 'SMTP not configured. Add SMTP_USER and SMTP_PASS to .env' });
  }

  const resumeInfo = JSON.parse(fs.readFileSync(RESUME_PATH, 'utf8'));
  const candidateName = resumeInfo.candidateName || 'Sonam Jaiswal';

  const subject = customSubject || (jobTitle
    ? `Application for ${jobTitle} at ${companyName} – Sonam Jaiswal`
    : `Job Application – Sonam Jaiswal | Full Stack Developer`);

  // If custom plain-text body provided, convert newlines to <br>; otherwise use default HTML template
  const html = customBody
    ? `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.7;color:#222;">${
        customBody.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br/>')
      }</div>`
    : `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.7;color:#222;">
    <p>Dear Hiring Team at <strong>${companyName}</strong>,</p>
    <p>I am <strong>Sonam Jaiswal</strong>, a passionate Full Stack Developer with <strong>3.5 years of experience</strong> in React, Node.js, and modern web technologies. I am excited about the opportunity to contribute to <strong>${companyName}</strong>'s team.</p>
    <p>I bring strong skills in building scalable web applications, RESTful APIs, and delivering clean, maintainable code. I am a quick learner, a collaborative team player, and committed to delivering high-quality solutions that make a real impact.</p>
    <p>I would love the opportunity to discuss how my background aligns with your team's needs. Please find my resume attached for your consideration.</p>
    <p>Looking forward to hearing from you.</p>
    <br/>
    <p>Best regards,<br/>
    <strong>Sonam Jaiswal</strong><br/>
    📞 8931874656<br/>
    🔗 <a href="https://www.linkedin.com/in/sonam-jaiswal-714668235/">linkedin.com/in/sonam-jaiswal-714668235</a>
    </p>
  </div>`;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  try {
    await transporter.sendMail({
      from: `"${candidateName}" <${process.env.SMTP_USER}>`,
      to: hrEmail,
      subject,
      html,
      attachments: resumeInfo.filePath && fs.existsSync(resumeInfo.filePath)
        ? [{ filename: resumeInfo.filename, path: resumeInfo.filePath }]
        : []
    });

    if (companyId) {
      await query('UPDATE companies SET applied_at = NOW() WHERE id = ?', [companyId]);
    }

    res.json({ ok: true, message: `Email sent to ${hrEmail}` });
  } catch (err) {
    res.status(500).json({ error: 'Email failed: ' + err.message });
  }
});

module.exports = router;
