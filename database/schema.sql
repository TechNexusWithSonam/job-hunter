-- AI Job Hunter Database Schema
-- Run this in MySQL to create the database and tables

CREATE DATABASE IF NOT EXISTS job_hunter CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE job_hunter;

-- Jobs table: stores scraped job listings
CREATE TABLE IF NOT EXISTS jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  company VARCHAR(255) NOT NULL,
  location VARCHAR(255) DEFAULT NULL,
  source VARCHAR(100) NOT NULL,
  job_link VARCHAR(1000) NOT NULL,
  remote_status ENUM('remote', 'hybrid', 'onsite', 'unknown') DEFAULT 'unknown',
  skills_keywords TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_job (job_link(255)),
  INDEX idx_source (source),
  INDEX idx_company (company),
  INDEX idx_remote (remote_status),
  INDEX idx_created (created_at),
  FULLTEXT idx_search (title, company, skills_keywords)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Companies table: stores company info, career page, and HR contact summary
CREATE TABLE IF NOT EXISTS companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(255) NOT NULL,
  website VARCHAR(500) DEFAULT NULL,
  career_page VARCHAR(500) DEFAULT NULL,
  jobs_found INT DEFAULT 0,
  hr_email VARCHAR(255) DEFAULT NULL,
  phone VARCHAR(50) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_website (website(255)),
  INDEX idx_company (company_name),
  INDEX idx_website (website(255)),
  INDEX idx_jobs_found (jobs_found)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contacts table: HR and recruiter contact details
CREATE TABLE IF NOT EXISTS contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) DEFAULT NULL,
  phone VARCHAR(50) DEFAULT NULL,
  contact_type ENUM('hr', 'careers', 'jobs', 'recruitment', 'general') DEFAULT 'general',
  source_url VARCHAR(1000) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_contact (company_name(100), email(100)),
  INDEX idx_company (company_name),
  INDEX idx_email (email),
  INDEX idx_type (contact_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
