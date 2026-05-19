import React, { useState, useEffect, useRef } from 'react';

const API = process.env.REACT_APP_API_URL || '';
const PAGE_SIZE = 20;

const INDIA_CITIES = [
  'Noida', 'Gurugram', 'Bangalore', 'Hyderabad', 'Pune', 'Mumbai',
  'Delhi', 'Chennai', 'Kolkata', 'Jaipur', 'Ahmedabad', 'Indore',
  'Chandigarh', 'Lucknow', 'Kochi', 'Bhopal', 'Nagpur', 'Surat',
  'Coimbatore', 'Vadodara', 'Mysore', 'Thiruvananthapuram'
];

function App() {
  const [activeTab, setActiveTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [sources, setSources] = useState([]);
  const [stats, setStats] = useState({ total: 0, remote: 0 });
  const [loading, setLoading] = useState(true);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [showDiscoveryModal, setShowDiscoveryModal] = useState(false);
  const [discoveryForm, setDiscoveryForm] = useState({ location: '', maxCompanies: 30, remoteFirst: true });
  const [discoveryResult, setDiscoveryResult] = useState(null);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ remote: false, skill: '', source: '', hasEmail: false, hasPhone: false });
  const [companyFilter, setCompanyFilter] = useState({ jobsOpeningsOnly: false, hasEmail: false, hasPhone: false, hasCareerPage: false, appliedStatus: 'all', search: '' });
  const [triggerScrape, setTriggerScrape] = useState(false);
  const [triggerCompanies, setTriggerCompanies] = useState(false);
  const [jobsPage, setJobsPage] = useState(1);
  const [companiesPage, setCompaniesPage] = useState(1);

  // Resume & apply state
  const [resume, setResume] = useState(null);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [applyingId, setApplyingId] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [showResumePreview, setShowResumePreview] = useState(false);
  const [applyPreview, setApplyPreview] = useState(null); // { company, subject, body }
  const [jobContacts, setJobContacts] = useState({}); // jobId -> { hr_email, phone }
  const [fetchingJobIds, setFetchingJobIds] = useState(new Set());
  const [fetchingAll, setFetchingAll] = useState(false);
  const [editEmail, setEditEmail] = useState(null); // { jobId, companyName, value, saving }
  const fileInputRef = useRef();

  const buildDefaultSubject = (companyName, jobTitle) =>
    jobTitle
      ? `Application for ${jobTitle} at ${companyName} – Sonam Jaiswal`
      : `Job Application – Sonam Jaiswal | Full Stack Developer`;

  const buildDefaultBody = (companyName, jobTitle) =>
`Dear Hiring Team at ${companyName},

I am Sonam Jaiswal, a passionate Full Stack Developer with 3.5 years of experience in React, Node.js, and modern web technologies. I am writing to apply for the ${jobTitle ? `"${jobTitle}" ` : ''}position at ${companyName} and am excited about the opportunity to contribute to your team.

I bring strong skills in building scalable web applications, RESTful APIs, and delivering clean, maintainable code. I am a quick learner, a collaborative team player, and committed to delivering high-quality solutions that make a real impact.

I would love the opportunity to discuss how my background aligns with your team's needs. Please find my resume attached for your consideration.

Looking forward to hearing from you.

Best regards,
Sonam Jaiswal
📞 8931874656
🔗 https://www.linkedin.com/in/sonam-jaiswal-714668235/`;

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchJobs = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.remote) params.set('remote', 'true');
      if (filters.skill) params.set('skill', filters.skill);
      if (filters.source) params.set('source', filters.source);
      params.set('limit', '10000');
      const res = await fetch(`${API}/api/jobs?${params}`);
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      setJobs(data);
      setJobsPage(1);
    } catch (e) {
      setError(e.message);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    setCompaniesLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', '10000');
      if (companyFilter.jobsOpeningsOnly) params.set('jobsOpenings', 'true');
      const res = await fetch(`${API}/api/companies?${params}`);
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      setCompanies(data);
      setCompaniesPage(1);
    } catch (e) {
      setError(e.message);
      setCompanies([]);
    } finally {
      setCompaniesLoading(false);
    }
  };

  const fetchMeta = async () => {
    try {
      const [sRes, stRes] = await Promise.all([
        fetch(`${API}/api/jobs/sources`),
        fetch(`${API}/api/jobs/stats`)
      ]);
      if (sRes.ok) setSources(await sRes.json());
      if (stRes.ok) setStats(await stRes.json());
    } catch (_) {}
  };

  const fetchResume = async () => {
    try {
      const res = await fetch(`${API}/api/apply/resume`);
      if (res.ok) setResume(await res.json());
    } catch (_) {}
  };

  useEffect(() => { fetchMeta(); fetchResume(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fetchJobs(); setJobsPage(1); }, [filters.remote, filters.skill, filters.source, triggerScrape]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fetchCompanies(); }, [companyFilter.jobsOpeningsOnly, triggerCompanies]); // eslint-disable-line react-hooks/exhaustive-deps

  const runScrape = async () => {
    setScraping(true);
    setError(null);
    try {
      await fetch(`${API}/api/scrape/jobs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      await fetchMeta();
      setTriggerScrape(s => !s);
    } catch (e) {
      setError('Scrape failed: ' + e.message);
    } finally {
      setScraping(false);
    }
  };

  const runCompanyDiscovery = async () => {
    setDiscovering(true);
    setDiscoveryResult(null);
    setError(null);
    try {
      const res = await fetch(`${API}/api/scrape/companies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxCompanies: discoveryForm.maxCompanies,
          location: discoveryForm.location.trim() || null,
          remoteFirst: discoveryForm.remoteFirst
        })
      });
      const data = await res.json();
      setDiscoveryResult(data);
      setCompanyFilter(f => ({
        ...f,
        hasEmail: false,
        hasPhone: false,
        hasCareerPage: false,
        appliedStatus: 'all',
        search: '',
        city: discoveryForm.location.trim() || ''
      }));
      setActiveTab('companies');
      setTriggerCompanies(s => !s);
    } catch (e) {
      setError('Company discovery failed: ' + e.message);
    } finally {
      setDiscovering(false);
    }
  };

  const uploadResume = async (file) => {
    if (!file) return;
    setResumeUploading(true);
    try {
      const form = new FormData();
      form.append('resume', file);
      const res = await fetch(`${API}/api/apply/resume`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResume(data);
      showToast(`Resume uploaded — ${data.candidateName}`);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setResumeUploading(false);
    }
  };

  const saveManualEmail = async () => {
    if (!editEmail || !editEmail.value.trim()) return;
    setEditEmail(e => ({ ...e, saving: true }));
    try {
      const res = await fetch(`${API}/api/jobs/save-contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: editEmail.companyName, email: editEmail.value.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJobContacts(c => ({ ...c, [editEmail.jobId]: { ...c[editEmail.jobId], hr_email: editEmail.value.trim() } }));
      showToast(`Saved: ${editEmail.value.trim()}`);
      setEditEmail(null);
    } catch (e) {
      showToast(e.message, 'error');
      setEditEmail(e => ({ ...e, saving: false }));
    }
  };

  const fetchJobContact = async (job) => {
    setFetchingJobIds(s => new Set([...s, job.id]));
    try {
      const res = await fetch(`${API}/api/jobs/fetch-contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: job.company, jobLink: job.job_link })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJobContacts(c => ({ ...c, [job.id]: { hr_email: data.hr_email || null, phone: data.phone || null } }));
      if (data.hr_email) showToast(`Found: ${data.hr_email}`);
      else showToast(`No contact found for ${job.company}`, 'error');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setFetchingJobIds(s => { const n = new Set(s); n.delete(job.id); return n; });
    }
  };

  const fetchAllVisibleContacts = async () => {
    const targets = pagedJobs.filter(j => !j.hr_email && !jobContacts[j.id]?.hr_email);
    if (targets.length === 0) return showToast('All visible jobs already have contacts');
    setFetchingAll(true);
    let found = 0;
    for (const job of targets) {
      try {
        const res = await fetch(`${API}/api/jobs/fetch-contact`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ companyName: job.company, jobLink: job.job_link })
        });
        const data = await res.json();
        if (res.ok) {
          setJobContacts(c => ({ ...c, [job.id]: { hr_email: data.hr_email || null, phone: data.phone || null } }));
          if (data.hr_email) found++;
        }
      } catch {}
      await new Promise(r => setTimeout(r, 300));
    }
    setFetchingAll(false);
    showToast(`Found contacts for ${found} / ${targets.length} companies`);
  };

  const openApplyPreview = (company) => {
    if (!company.hr_email) return showToast('No HR email for this company', 'error');
    if (!resume) return showToast('Upload your resume first', 'error');
    setApplyPreview({
      company,
      subject: buildDefaultSubject(company.company_name, company.jobTitle),
      body: buildDefaultBody(company.company_name, company.jobTitle)
    });
  };

  const applyToCompany = async () => {
    if (!applyPreview) return;
    const { company, subject, body } = applyPreview;
    setIsSending(true);
    if (company.id) setApplyingId(company.id);
    try {
      const res = await fetch(`${API}/api/apply/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: company.id,
          companyName: company.company_name,
          hrEmail: company.hr_email,
          customSubject: subject,
          customBody: body
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`Email sent to ${company.hr_email}`);
      if (company.id) setCompanies(cs => cs.map(c => c.id === company.id ? { ...c, applied_at: new Date().toISOString() } : c));
      if (company.jobId) setAppliedJobIds(s => new Set(s).add(company.jobId));
      setApplyPreview(null);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setIsSending(false);
      setApplyingId(null);
    }
  };

  // Client-side filtering (hasEmail / hasPhone check both DB and freshly fetched contacts)
  const filteredJobs = jobs.filter(j => {
    const email = jobContacts[j.id]?.hr_email ?? j.hr_email;
    const phone = jobContacts[j.id]?.phone ?? j.phone;
    if (filters.hasEmail && !email) return false;
    if (filters.hasPhone && !phone) return false;
    return true;
  });

  // Pagination
  const jobsTotalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const pagedJobs = filteredJobs.slice((jobsPage - 1) * PAGE_SIZE, jobsPage * PAGE_SIZE);
  const filteredCompanies = companies.filter(c => {
    if (companyFilter.hasEmail && !c.hr_email) return false;
    if (companyFilter.hasPhone && !c.phone) return false;
    if (companyFilter.hasCareerPage && !c.career_page) return false;
    if (companyFilter.appliedStatus === 'applied' && !c.applied_at) return false;
    if (companyFilter.appliedStatus === 'not_applied' && c.applied_at) return false;
    if (companyFilter.search && !c.company_name?.toLowerCase().includes(companyFilter.search.toLowerCase())) return false;
    if (companyFilter.city && c.city?.toLowerCase() !== companyFilter.city.toLowerCase()) return false;
    return true;
  });
  const companiesTotalPages = Math.max(1, Math.ceil(filteredCompanies.length / PAGE_SIZE));
  const pagedCompanies = filteredCompanies.slice((companiesPage - 1) * PAGE_SIZE, companiesPage * PAGE_SIZE);

  return (
    <div className="app">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}

      <header className="header">
        <h1>AI Job Hunter + HR Contact Finder</h1>
        <p className="sub">Local full-stack • Jobs + Google Company Discovery</p>
        <div className="stats">
          <span className="stat">Total jobs: <strong>{stats.total}</strong></span>
          <span className="stat">Remote/Hybrid: <strong>{stats.remote}</strong></span>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={runScrape} disabled={scraping || loading}>
            {scraping ? <><span className="spinner" /> Scraping…</> : 'Run job scrape'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => { setDiscoveryResult(null); setShowDiscoveryModal(true); }} disabled={discovering}>
            {discovering ? <><span className="spinner" /> Discovering…</> : '🏢 Discover Companies'}
          </button>
          <div className="resume-upload">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt"
              style={{ display: 'none' }}
              onChange={e => uploadResume(e.target.files[0])}
            />
            <button
              type="button"
              className={`btn ${resume ? 'btn-resume-ok' : 'btn-secondary'}`}
              onClick={() => fileInputRef.current.click()}
              disabled={resumeUploading}
            >
              {resumeUploading
                ? <><span className="spinner" /> Uploading…</>
                : resume
                  ? `Resume: ${resume.candidateName || resume.filename}`
                  : 'Upload Resume'}
            </button>
            {resume && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowResumePreview(true)}
              >
                Preview
              </button>
            )}
          </div>
        </div>
      </header>

      <nav className="tabs">
        <button type="button" className={activeTab === 'jobs' ? 'tab active' : 'tab'} onClick={() => setActiveTab('jobs')}>Jobs</button>
        <button type="button" className={activeTab === 'companies' ? 'tab active' : 'tab'} onClick={() => setActiveTab('companies')}>Companies</button>
      </nav>

      {activeTab === 'jobs' && (
        <>
          <section className="filters">
            <label className="filter">
              <input type="checkbox" checked={filters.remote} onChange={e => setFilters(f => ({ ...f, remote: e.target.checked }))} />
              Remote only
            </label>
            <label className="filter">
              Skill:
              <select value={filters.skill} onChange={e => setFilters(f => ({ ...f, skill: e.target.value }))}>
                <option value="">All</option>
                <option value="react">React</option>
                <option value="node">Node.js</option>
                <option value="fullstack">Fullstack</option>
                <option value="laravel">Laravel</option>
                <option value="mern">MERN</option>
                <option value="javascript">JavaScript</option>
              </select>
            </label>
            <label className="filter">
              Source:
              <select value={filters.source} onChange={e => setFilters(f => ({ ...f, source: e.target.value }))}>
                <option value="">All</option>
                {sources.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="filter">
              <input type="checkbox" checked={filters.hasEmail} onChange={e => { setFilters(f => ({ ...f, hasEmail: e.target.checked })); setJobsPage(1); }} />
              Has HR Email
            </label>
            <label className="filter">
              <input type="checkbox" checked={filters.hasPhone} onChange={e => { setFilters(f => ({ ...f, hasPhone: e.target.checked })); setJobsPage(1); }} />
              Has Phone
            </label>
            <button
              type="button"
              className="btn btn-fetch"
              onClick={fetchAllVisibleContacts}
              disabled={fetchingAll || loading}
              title="Scrape HR email & phone for all visible jobs missing contact info"
            >
              {fetchingAll ? <><span className="spinner" /> Fetching contacts…</> : '🔍 Fetch Contacts'}
            </button>
          </section>

          {error && <div className="error">{error}</div>}
          {loading && <div className="loading">Loading jobs…</div>}

          <div className="table-wrap">
            <table className="jobs-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Location</th>
                  <th>Source</th>
                  <th>Remote</th>
                  <th>Job Link</th>
                  <th>HR Email</th>
                  <th>Phone</th>
                  <th>Discovered</th>
                  <th>Apply</th>
                </tr>
              </thead>
              <tbody>
                {pagedJobs.map(j => {
                  const fetched = jobContacts[j.id];
                  const effectiveEmail = fetched?.hr_email ?? j.hr_email;
                  const effectivePhone = fetched?.phone ?? j.phone;
                  const isFetching = fetchingJobIds.has(j.id);
                  return (
                    <tr key={j.id || j.job_link}>
                      <td className="title">{j.title}</td>
                      <td>{j.company}</td>
                      <td>{j.location || '—'}</td>
                      <td><span className="source">{j.source}</span></td>
                      <td>{j.remote_status === 'remote' || j.remote_status === 'hybrid' ? '✓' : '—'}</td>
                      <td>
                        {j.job_link ? <a href={j.job_link} target="_blank" rel="noopener noreferrer">Link</a> : '—'}
                      </td>
                      <td className="mono">
                        {editEmail?.jobId === j.id
                          ? <span className="email-edit-wrap">
                              <input
                                className="email-input"
                                type="email"
                                value={editEmail.value}
                                autoFocus
                                placeholder="hr@company.com"
                                onChange={e => setEditEmail(v => ({ ...v, value: e.target.value }))}
                                onKeyDown={e => { if (e.key === 'Enter') saveManualEmail(); if (e.key === 'Escape') setEditEmail(null); }}
                                disabled={editEmail.saving}
                              />
                              <button className="btn-edit-save" onClick={saveManualEmail} disabled={editEmail.saving || !editEmail.value.trim()}>
                                {editEmail.saving ? <span className="spinner spinner-sm" /> : '✓'}
                              </button>
                              <button className="btn-edit-cancel" onClick={() => setEditEmail(null)} disabled={editEmail.saving}>✕</button>
                            </span>
                          : effectiveEmail
                            ? <span className="email-cell">
                                <a href={`mailto:${effectiveEmail}`}>{effectiveEmail}</a>
                                <button className="btn-edit-icon" title="Edit email" onClick={() => setEditEmail({ jobId: j.id, companyName: j.company, value: effectiveEmail, saving: false })}>✎</button>
                              </span>
                            : <span className="email-cell">
                                {fetched
                                  ? <span className="no-contact">Not found</span>
                                  : <button className="btn-fetch-row" onClick={() => fetchJobContact(j)} disabled={isFetching}>
                                      {isFetching ? <span className="spinner spinner-sm" /> : '🔍 Fetch'}
                                    </button>
                                }
                                <button className="btn-edit-icon" title="Add email manually" onClick={() => setEditEmail({ jobId: j.id, companyName: j.company, value: '', saving: false })}>✎ Add</button>
                              </span>
                        }
                      </td>
                      <td className="mono">{effectivePhone || '—'}</td>
                      <td className="date-cell">{j.created_at ? new Date(j.created_at).toLocaleDateString() : '—'}</td>
                      <td>
                        {appliedJobIds.has(j.id)
                          ? <span style={{color:'#16a34a',fontSize:'0.82rem',fontWeight:500}}>✓ Applied</span>
                          : effectiveEmail
                            ? <button
                                className="btn-apply"
                                onClick={() => openApplyPreview({ id: null, jobId: j.id, company_name: j.company, hr_email: effectiveEmail, jobTitle: j.title })}
                              >
                                Apply
                              </button>
                            : '—'
                        }
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!loading && !error && jobs.length === 0 && <p className="empty">No jobs match filters. Run a scrape or adjust filters.</p>}
          </div>

          {!loading && filteredJobs.length > PAGE_SIZE && (
            <div className="pagination">
              <button className="page-btn" onClick={() => setJobsPage(p => Math.max(1, p - 1))} disabled={jobsPage === 1}>‹ Prev</button>
              <span className="page-info">Page {jobsPage} of {jobsTotalPages} <span className="page-count">({filteredJobs.length}{filteredJobs.length !== jobs.length ? ` of ${jobs.length}` : ''} jobs)</span></span>
              <button className="page-btn" onClick={() => setJobsPage(p => Math.min(jobsTotalPages, p + 1))} disabled={jobsPage === jobsTotalPages}>Next ›</button>
            </div>
          )}
        </>
      )}

      {activeTab === 'companies' && (
        <>
          <section className="filters">
            <input
              className="filter-search"
              type="text"
              placeholder="Search company name…"
              value={companyFilter.search}
              onChange={e => { setCompanyFilter(f => ({ ...f, search: e.target.value })); setCompaniesPage(1); }}
            />
            <select
              className="filter-search"
              style={{width: 'auto'}}
              value={companyFilter.city || ''}
              onChange={e => { setCompanyFilter(f => ({ ...f, city: e.target.value })); setCompaniesPage(1); }}
            >
              <option value="">All Cities</option>
              {INDIA_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <label className="filter">
              <input type="checkbox" checked={companyFilter.jobsOpeningsOnly} onChange={e => { setCompanyFilter(f => ({ ...f, jobsOpeningsOnly: e.target.checked })); setCompaniesPage(1); }} />
              Has job openings
            </label>
            <label className="filter">
              <input type="checkbox" checked={companyFilter.hasEmail} onChange={e => { setCompanyFilter(f => ({ ...f, hasEmail: e.target.checked })); setCompaniesPage(1); }} />
              Has HR Email
            </label>
            <label className="filter">
              <input type="checkbox" checked={companyFilter.hasPhone} onChange={e => { setCompanyFilter(f => ({ ...f, hasPhone: e.target.checked })); setCompaniesPage(1); }} />
              Has Phone
            </label>
            <label className="filter">
              <input type="checkbox" checked={companyFilter.hasCareerPage} onChange={e => { setCompanyFilter(f => ({ ...f, hasCareerPage: e.target.checked })); setCompaniesPage(1); }} />
              Has Career Page
            </label>
            <label className="filter">
              Status:
              <select value={companyFilter.appliedStatus} onChange={e => { setCompanyFilter(f => ({ ...f, appliedStatus: e.target.value })); setCompaniesPage(1); }}>
                <option value="all">All</option>
                <option value="not_applied">Not Applied</option>
                <option value="applied">Applied</option>
              </select>
            </label>
          </section>

          {companiesLoading && <div className="loading">Loading companies…</div>}

          <div className="table-wrap">
            <table className="jobs-table companies-table">
              <thead>
                <tr>
                  <th>Company name</th>
                  <th>City</th>
                  <th>Website</th>
                  <th>Career page</th>
                  <th>Jobs found</th>
                  <th>HR Email</th>
                  <th>Phone</th>
                  <th>Discovered</th>
                  <th>Apply</th>
                </tr>
              </thead>
              <tbody>
                {pagedCompanies.map(c => {
                  const applied = !!c.applied_at;
                  const isApplying = applyingId === c.id;
                  return (
                    <tr key={c.id || c.website} className={applied ? 'row-applied' : ''}>
                      <td className="company-name">{c.company_name}</td>
                      <td className="date-cell">{c.city || '—'}</td>
                      <td className="mono">{c.website ? <a href={c.website} target="_blank" rel="noopener noreferrer">{c.website}</a> : '—'}</td>
                      <td className="mono">{c.career_page ? <a href={c.career_page} target="_blank" rel="noopener noreferrer">View</a> : '—'}</td>
                      <td>{c.jobs_found ? '✓' : '—'}</td>
                      <td className="mono">{c.hr_email ? <a href={`mailto:${c.hr_email}`}>{c.hr_email}</a> : '—'}</td>
                      <td className="mono">{c.phone || '—'}</td>
                      <td className="date-cell">{c.created_at ? new Date(c.created_at).toLocaleDateString() : '—'}</td>
                      <td>
                        {applied
                          ? <span className="badge-applied">Applied</span>
                          : <button
                              className="btn-apply"
                              onClick={() => openApplyPreview(c)}
                              disabled={isApplying || !c.hr_email}
                              title={!c.hr_email ? 'No HR email available' : 'Preview & send application email'}
                            >
                              {isApplying ? <><span className="spinner spinner-sm" /> Sending…</> : 'Apply'}
                            </button>
                        }
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!companiesLoading && filteredCompanies.length === 0 && (
              <p className="empty">{companies.length === 0 ? 'No companies yet. Run "Run company discovery" to find companies.' : 'No companies match the current filters.'}</p>
            )}
          </div>

          {!companiesLoading && filteredCompanies.length > PAGE_SIZE && (
            <div className="pagination">
              <button className="page-btn" onClick={() => setCompaniesPage(p => Math.max(1, p - 1))} disabled={companiesPage === 1}>‹ Prev</button>
              <span className="page-info">Page {companiesPage} of {companiesTotalPages} <span className="page-count">({filteredCompanies.length}{filteredCompanies.length !== companies.length ? ` of ${companies.length}` : ''} companies)</span></span>
              <button className="page-btn" onClick={() => setCompaniesPage(p => Math.min(companiesTotalPages, p + 1))} disabled={companiesPage === companiesTotalPages}>Next ›</button>
            </div>
          )}
        </>
      )}

      {showDiscoveryModal && (
        <div className="modal-backdrop" onClick={() => !discovering && setShowDiscoveryModal(false)}>
          <div className="modal modal-discovery" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <strong>🏢 Discover IT Companies in India</strong>
              <button className="modal-close" onClick={() => !discovering && setShowDiscoveryModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <label className="mail-label">Target City (leave blank for all India)</label>
              <div className="discovery-city-wrap">
                <input
                  className="mail-subject"
                  type="text"
                  placeholder="e.g. Noida, Bangalore, Pune…"
                  value={discoveryForm.location}
                  onChange={e => setDiscoveryForm(f => ({ ...f, location: e.target.value }))}
                  disabled={discovering}
                />
                <div className="city-chips">
                  {INDIA_CITIES.map(city => (
                    <button
                      key={city}
                      className={`city-chip${discoveryForm.location === city ? ' city-chip-active' : ''}`}
                      onClick={() => setDiscoveryForm(f => ({ ...f, location: f.location === city ? '' : city }))}
                      disabled={discovering}
                    >{city}</button>
                  ))}
                </div>
              </div>

              <label className="filter" style={{marginTop:'1rem'}}>
                <input
                  type="checkbox"
                  checked={discoveryForm.remoteFirst}
                  onChange={e => setDiscoveryForm(f => ({ ...f, remoteFirst: e.target.checked }))}
                  disabled={discovering}
                />
                <span style={{fontWeight:600, color:'var(--accent)'}}>🏠 Prioritise remote-friendly companies</span>
              </label>

              <label className="mail-label" style={{marginTop:'1rem'}}>Max companies to discover</label>
              <div className="discovery-count-wrap">
                <input
                  type="range" min="10" max="100" step="10"
                  value={discoveryForm.maxCompanies}
                  onChange={e => setDiscoveryForm(f => ({ ...f, maxCompanies: parseInt(e.target.value) }))}
                  disabled={discovering}
                  style={{flex:1}}
                />
                <span className="count-badge">{discoveryForm.maxCompanies}</span>
              </div>

              {discoveryResult && (
                <div className="discovery-result">
                  ✓ Found <strong>{discoveryResult.discovered}</strong> companies &nbsp;|&nbsp;
                  Processed <strong>{discoveryResult.processed}</strong> &nbsp;|&nbsp;
                  Contacts saved <strong>{discoveryResult.contactsSaved}</strong>
                </div>
              )}

              {discovering && (
                <div className="discovery-progress">
                  <span className="spinner" /> Searching and scraping{discoveryForm.location ? ` "${discoveryForm.location}"` : ' India'} for IT companies…
                  <br/><small style={{color:'var(--muted)'}}>This may take a few minutes. Do not close this window.</small>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDiscoveryModal(false)} disabled={discovering}>Close</button>
              <button className="btn btn-primary" onClick={runCompanyDiscovery} disabled={discovering}>
                {discovering ? <><span className="spinner" /> Discovering…</> : '🔍 Start Discovery'}
              </button>
            </div>
          </div>
        </div>
      )}

      {applyPreview && (
        <div className="modal-backdrop" onClick={() => setApplyPreview(null)}>
          <div className="modal modal-mail" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <strong>Preview Email → {applyPreview.company.hr_email}</strong>
              <button className="modal-close" onClick={() => setApplyPreview(null)}>✕</button>
            </div>
            <div className="modal-body">
              <label className="mail-label">Subject</label>
              <input
                className="mail-subject"
                value={applyPreview.subject}
                onChange={e => setApplyPreview(p => ({ ...p, subject: e.target.value }))}
              />
              <label className="mail-label">Body</label>
              <textarea
                className="mail-body"
                value={applyPreview.body}
                rows={16}
                onChange={e => setApplyPreview(p => ({ ...p, body: e.target.value }))}
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setApplyPreview(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={applyToCompany}
                disabled={isSending}
              >
                {isSending
                  ? <><span className="spinner" /> Sending…</>
                  : 'Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showResumePreview && resume && (
        <div className="modal-backdrop" onClick={() => setShowResumePreview(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <strong>{resume.filename || 'Resume Preview'}</strong>
              <button className="modal-close" onClick={() => setShowResumePreview(false)}>✕</button>
            </div>
            <div className="modal-body">
              {resume.candidateName && <p className="preview-name">{resume.candidateName}</p>}
              {resume.textPreview
                ? <pre className="preview-text">{resume.textPreview}{resume.textPreview.length >= 400 ? '\n…' : ''}</pre>
                : <p className="preview-empty">No text preview available.</p>}
              {resume.uploadedAt && (
                <p className="preview-meta">Uploaded: {new Date(resume.uploadedAt).toLocaleString()}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .app { max-width: 1400px; margin: 0 auto; padding: 1.5rem; }
        .header { margin-bottom: 1.5rem; }
        .header h1 { font-size: 1.75rem; margin: 0 0 0.25rem 0; font-weight: 700; }
        .sub { color: var(--muted); margin: 0 0 1rem 0; }
        .stats { display: flex; gap: 1.5rem; margin-bottom: 0.75rem; }
        .stat { color: var(--muted); }
        .stat strong { color: var(--accent); }
        .header-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; margin-bottom: 1rem; }
        .btn { padding: 0.5rem 1rem; border-radius: 6px; font-weight: 500; cursor: pointer; border: none; font-family: inherit; display: inline-flex; align-items: center; gap: 0.4rem; }
        .btn-primary { background: var(--accent); color: var(--bg); }
        .btn-primary:hover:not(:disabled) { background: var(--accent-dim); }
        .btn-secondary { background: var(--surface); color: var(--accent); border: 1px solid var(--border); }
        .btn-secondary:hover:not(:disabled) { background: var(--border); }
        .btn-resume-ok { background: #16a34a; color: #fff; border: none; }
        .btn-resume-ok:hover:not(:disabled) { background: #15803d; }
        .btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .spinner { display: inline-block; width: 12px; height: 12px; border: 2px solid currentColor; border-top-color: transparent; border-radius: 50%; animation: spin 0.7s linear infinite; flex-shrink: 0; }
        .spinner-sm { width: 10px; height: 10px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .tabs { display: flex; gap: 0.25rem; margin-bottom: 1rem; }
        .tab { padding: 0.5rem 1rem; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--muted); cursor: pointer; font-family: inherit; }
        .tab.active { background: var(--accent); color: var(--bg); border-color: var(--accent); }
        .tab:hover:not(.active) { background: var(--border); color: var(--text); }
        .filters { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; margin-bottom: 1rem; padding: 0.75rem; background: var(--surface); border-radius: 8px; border: 1px solid var(--border); }
        .filter { display: flex; align-items: center; gap: 0.5rem; }
        .filter select { background: var(--bg); color: var(--text); border: 1px solid var(--border); padding: 0.35rem 0.5rem; border-radius: 4px; }
        .filter-search { background: var(--bg); color: var(--text); border: 1px solid var(--border); padding: 0.35rem 0.6rem; border-radius: 4px; font-family: inherit; font-size: 0.9rem; width: 180px; }
        .filter-search:focus { outline: none; border-color: var(--accent); }
        .error { color: #f87171; padding: 0.5rem; margin-bottom: 1rem; }
        .loading { color: var(--muted); margin-bottom: 1rem; }
        .table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); }
        .jobs-table, .companies-table { width: 100%; border-collapse: collapse; }
        .jobs-table th, .jobs-table td, .companies-table th, .companies-table td { padding: 0.6rem 0.75rem; text-align: left; border-bottom: 1px solid var(--border); }
        .jobs-table th, .companies-table th { background: var(--bg); font-weight: 600; color: var(--muted); font-size: 0.85rem; }
        .jobs-table td, .companies-table td { font-size: 0.9rem; }
        .jobs-table a, .companies-table a { color: var(--accent); text-decoration: none; }
        .jobs-table a:hover, .companies-table a:hover { text-decoration: underline; }
        .jobs-table .title, .companies-table .company-name { max-width: 280px; }
        .source { font-size: 0.8rem; color: var(--muted); }
        .empty { padding: 2rem; text-align: center; color: var(--muted); }
        .pagination { display: flex; align-items: center; gap: 0.75rem; justify-content: center; margin-top: 1rem; }
        .page-btn { padding: 0.4rem 0.9rem; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-family: inherit; font-size: 0.9rem; }
        .page-btn:hover:not(:disabled) { background: var(--border); }
        .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .page-info { color: var(--muted); font-size: 0.9rem; }
        .page-count { font-size: 0.8rem; }
        .btn-apply { padding: 0.3rem 0.7rem; border-radius: 5px; font-size: 0.82rem; font-weight: 500; cursor: pointer; border: 1px solid var(--accent); background: transparent; color: var(--accent); font-family: inherit; display: inline-flex; align-items: center; gap: 0.3rem; }
        .btn-apply:hover:not(:disabled) { background: var(--accent); color: var(--bg); }
        .btn-apply:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn-fetch { background: #7c3aed22; color: #a78bfa; border: 1px solid #7c3aed55; }
        .btn-fetch:hover:not(:disabled) { background: #7c3aed44; }
        .btn-fetch-row { padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.78rem; cursor: pointer; border: 1px solid #7c3aed55; background: transparent; color: #a78bfa; font-family: inherit; display: inline-flex; align-items: center; gap: 0.25rem; white-space: nowrap; }
        .btn-fetch-row:hover:not(:disabled) { background: #7c3aed22; }
        .btn-fetch-row:disabled { opacity: 0.5; cursor: not-allowed; }
        .no-contact { font-size: 0.78rem; color: var(--muted); font-style: italic; }
        .email-cell { display: inline-flex; align-items: center; gap: 0.35rem; }
        .email-edit-wrap { display: inline-flex; align-items: center; gap: 0.25rem; }
        .email-input { background: var(--bg); color: var(--text); border: 1px solid var(--accent); border-radius: 4px; padding: 0.2rem 0.4rem; font-size: 0.82rem; font-family: inherit; width: 180px; }
        .email-input:focus { outline: none; }
        .btn-edit-save { padding: 0.2rem 0.45rem; border-radius: 4px; border: 1px solid #16a34a; background: transparent; color: #16a34a; cursor: pointer; font-size: 0.85rem; line-height: 1; }
        .btn-edit-save:hover:not(:disabled) { background: #16a34a; color: #fff; }
        .btn-edit-save:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn-edit-cancel { padding: 0.2rem 0.45rem; border-radius: 4px; border: 1px solid var(--border); background: transparent; color: var(--muted); cursor: pointer; font-size: 0.85rem; line-height: 1; }
        .btn-edit-cancel:hover:not(:disabled) { background: var(--border); color: var(--text); }
        .btn-edit-icon { background: none; border: none; color: var(--muted); cursor: pointer; font-size: 0.78rem; padding: 0 0.15rem; opacity: 0.5; white-space: nowrap; }
        .btn-edit-icon:hover { opacity: 1; color: var(--accent); }
        .date-cell { white-space: nowrap; color: var(--muted); font-size: 0.85rem; }
        .badge-applied { display: inline-block; padding: 0.25rem 0.6rem; border-radius: 5px; font-size: 0.8rem; font-weight: 600; background: #16a34a22; color: #16a34a; border: 1px solid #16a34a55; }
        .row-applied td { opacity: 0.7; }
        .toast { position: fixed; bottom: 1.5rem; right: 1.5rem; padding: 0.75rem 1.25rem; border-radius: 8px; font-size: 0.9rem; font-weight: 500; z-index: 9999; animation: fadeIn 0.2s ease; }
        .toast-success { background: #16a34a; color: #fff; }
        .toast-error { background: #dc2626; color: #fff; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.65); display: flex; align-items: center; justify-content: center; z-index: 10000; padding: 1rem; }
        .modal { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; width: 90%; max-width: 600px; max-height: 80vh; display: flex; flex-direction: column; box-shadow: 0 8px 32px rgba(0,0,0,0.4); }
        .modal-header { display: flex; align-items: center; justify-content: space-between; padding: 0.85rem 1.1rem; border-bottom: 1px solid var(--border); font-size: 0.95rem; }
        .modal-close { background: none; border: none; color: var(--muted); cursor: pointer; font-size: 1.1rem; line-height: 1; padding: 0.1rem 0.3rem; border-radius: 4px; }
        .modal-close:hover { color: var(--text); background: var(--border); }
        .modal-body { padding: 1rem 1.1rem; overflow-y: auto; flex: 1; }
        .preview-name { font-size: 1.1rem; font-weight: 600; margin: 0 0 0.75rem 0; color: var(--accent); }
        .preview-text { white-space: pre-wrap; font-size: 0.85rem; line-height: 1.6; color: var(--text); background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 0.75rem; margin: 0 0 0.75rem 0; }
        .preview-empty { color: var(--muted); font-style: italic; }
        .preview-meta { font-size: 0.8rem; color: var(--muted); margin: 0; }
        .modal-mail { max-width: 680px; }
        .modal-discovery { max-width: 620px; }
        .discovery-city-wrap { display: flex; flex-direction: column; gap: 0.6rem; }
        .city-chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
        .city-chip { padding: 0.25rem 0.65rem; border-radius: 20px; border: 1px solid var(--border); background: var(--bg); color: var(--muted); cursor: pointer; font-size: 0.8rem; font-family: inherit; }
        .city-chip:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
        .city-chip-active { background: var(--accent); color: var(--bg) !important; border-color: var(--accent) !important; font-weight: 600; }
        .city-chip:disabled { opacity: 0.4; cursor: not-allowed; }
        .discovery-count-wrap { display: flex; align-items: center; gap: 0.75rem; }
        .count-badge { min-width: 36px; text-align: center; font-weight: 700; font-size: 1rem; color: var(--accent); }
        .discovery-result { margin-top: 1rem; padding: 0.65rem 0.9rem; background: #16a34a22; border: 1px solid #16a34a55; border-radius: 6px; font-size: 0.9rem; color: #4ade80; }
        .discovery-progress { margin-top: 1rem; padding: 0.65rem 0.9rem; background: var(--bg); border: 1px solid var(--border); border-radius: 6px; font-size: 0.88rem; color: var(--muted); display: flex; flex-direction: column; gap: 0.4rem; }
        .modal-footer { display: flex; gap: 0.5rem; justify-content: flex-end; padding: 0.85rem 1.1rem; border-top: 1px solid var(--border); }
        .mail-label { display: block; font-size: 0.8rem; font-weight: 600; color: var(--muted); margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.04em; }
        .mail-subject { width: 100%; box-sizing: border-box; background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 0.5rem 0.75rem; font-size: 0.95rem; font-family: inherit; margin-bottom: 1rem; }
        .mail-subject:focus { outline: none; border-color: var(--accent); }
        .mail-body { width: 100%; box-sizing: border-box; background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 0.65rem 0.75rem; font-size: 0.88rem; font-family: inherit; line-height: 1.65; resize: vertical; }
        .mail-body:focus { outline: none; border-color: var(--accent); }
      `}</style>
    </div>
  );
}

export default App;
