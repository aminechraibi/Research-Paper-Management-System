import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Ensure data directory exists
export const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize SQLite database
const dbPath = path.join(DATA_DIR, 'papers.db');
export const db = new Database(dbPath);

// Enable WAL mode for SQLite
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS papers (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    abstract TEXT,
    keywords TEXT,
    projectFolderPath TEXT,
    markdownText TEXT,
    latexText TEXT,
    createdAt TEXT,
    updatedAt TEXT
  );

  CREATE TABLE IF NOT EXISTS authors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    institution TEXT,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS paper_authors (
    paperId TEXT,
    authorId INTEGER,
    displayOrder INTEGER DEFAULT 0,
    PRIMARY KEY (paperId, authorId),
    FOREIGN KEY(paperId) REFERENCES papers(id) ON DELETE CASCADE,
    FOREIGN KEY(authorId) REFERENCES authors(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS refs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    citationKey TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    authors TEXT,
    journal TEXT,
    year INTEGER,
    doi TEXT,
    url TEXT,
    bibtex TEXT
  );

  CREATE TABLE IF NOT EXISTS paper_references (
    paperId TEXT,
    referenceId INTEGER,
    PRIMARY KEY (paperId, referenceId),
    FOREIGN KEY(paperId) REFERENCES papers(id) ON DELETE CASCADE,
    FOREIGN KEY(referenceId) REFERENCES refs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS journals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    generalInfo TEXT,
    usefulUrls TEXT,
    authorGuidelines TEXT,
    requiredElements TEXT,
    submissionRequirements TEXT,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS revisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paperId TEXT,
    name TEXT NOT NULL,
    date TEXT,
    markdownText TEXT,
    latexText TEXT,
    folderPath TEXT,
    figures TEXT,
    tables TEXT,
    notes TEXT,
    FOREIGN KEY(paperId) REFERENCES papers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paperId TEXT,
    journalId INTEGER,
    submissionDate TEXT,
    status TEXT,
    editorialDecision TEXT,
    decisionDescription TEXT,
    submittedRevisionId INTEGER,
    usefulUrls TEXT,
    notes TEXT,
    FOREIGN KEY(paperId) REFERENCES papers(id) ON DELETE CASCADE,
    FOREIGN KEY(journalId) REFERENCES journals(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS paper_tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paperId TEXT,
    name TEXT NOT NULL,
    content TEXT,
    notes TEXT,
    FOREIGN KEY(paperId) REFERENCES papers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS paper_figures (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paperId TEXT,
    filename TEXT NOT NULL,
    title TEXT,
    caption TEXT,
    filePath TEXT,
    FOREIGN KEY(paperId) REFERENCES papers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS snippets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    content TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Pre-populate settings if empty
const settingsCount = db.prepare('SELECT count(*) as count FROM settings').get() as { count: number };
if (settingsCount.count === 0) {
  const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  insertSetting.run('defaultProjectDir', '~/research/papers');
  insertSetting.run('apiEnabled', 'true');
  insertSetting.run('apiToken', 'paper-agent-secret-7788');
}

// Pre-populate scientific snippets if empty
const snippetsCount = db.prepare('SELECT count(*) as count FROM snippets').get() as { count: number };
if (snippetsCount.count === 0) {
  const insertSnippet = db.prepare('INSERT INTO snippets (title, category, content) VALUES (?, ?, ?)');
  
  insertSnippet.run(
    'Standard Conflict of Interest Statement',
    'Conflict-of-interest',
    'The authors declare that they have no known competing financial interests or personal relationships that could have appeared to influence the work reported in this paper.'
  );
  
  insertSnippet.run(
    'Standard Generative AI Statement',
    'AI-use',
    'During the preparation of this work the author(s) used [NAME TOOL / SERVICE] in order to [REASON]. After using this tool/service, the author(s) reviewed and edited the content as needed and take(s) full responsibility for the content of the publication.'
  );

  insertSnippet.run(
    'Data Availability Statement (Upon Request)',
    'Data-availability',
    'The data that support the findings of this study are available from the corresponding author upon reasonable request.'
  );

  insertSnippet.run(
    'Data Availability Statement (Public Repo)',
    'Data-availability',
    'All raw data and code supporting the findings of this study are openly available on GitHub at [INSERT REPOSITORY URL] and archived on Zenodo under DOI [INSERT DOI].'
  );

  insertSnippet.run(
    'Funding Statement (No Funding)',
    'Funding',
    'This research did not receive any specific grant from funding agencies in the public, commercial, or not-for-profit sectors.'
  );

  insertSnippet.run(
    'Institutional Ethics Committee Approval',
    'Ethics',
    'This study was approved by the Institutional Review Board (IRB) / Ethics Committee of [INSTITUTION NAME] (Approval No. [NUMBER]). All participants provided written informed consent prior to enrollment.'
  );

  insertSnippet.run(
    'Standard Academic Acknowledgement',
    'Other',
    'We would like to thank our colleagues from the Research Lab for their invaluable feedback, support, and technical assistance during the experiments.'
  );
}

// Helper: Get active local API configuration
export function getApiConfig() {
  const defaultDir = db.prepare('SELECT value FROM settings WHERE key = ?').get('defaultProjectDir') as { value: string } | undefined;
  const enabled = db.prepare('SELECT value FROM settings WHERE key = ?').get('apiEnabled') as { value: string } | undefined;
  const token = db.prepare('SELECT value FROM settings WHERE key = ?').get('apiToken') as { value: string } | undefined;
  return {
    defaultProjectDir: defaultDir?.value || '~/research/papers',
    apiEnabled: enabled?.value === 'true',
    apiToken: token?.value || ''
  };
}
