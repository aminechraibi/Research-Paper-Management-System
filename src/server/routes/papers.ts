import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { db, DATA_DIR } from '../db';

const router = Router();

// --- Papers (Main Resource) ---
router.get('/', (req, res) => {
  const { q } = req.query;
  let papers;
  if (q) {
    papers = db.prepare(`
      SELECT * FROM papers 
      WHERE id LIKE ? OR title LIKE ? OR abstract LIKE ? OR keywords LIKE ?
      ORDER BY updatedAt DESC
    `).all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  } else {
    papers = db.prepare('SELECT * FROM papers ORDER BY updatedAt DESC').all();
  }
  res.json(papers);
});

// GET paper with ALL details in one response
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const paper = db.prepare('SELECT * FROM papers WHERE id = ?').get(id) as any;
  if (!paper) {
    return res.status(404).json({ error: 'Paper not found' });
  }

  // Get Associated Authors with detail
  const authors = db.prepare(`
    SELECT a.*, pa.displayOrder 
    FROM authors a
    JOIN paper_authors pa ON a.id = pa.authorId
    WHERE pa.paperId = ?
    ORDER BY pa.displayOrder ASC
  `).all(id);

  // Get Associated References with detail
  const references = db.prepare(`
    SELECT r.* 
    FROM refs r
    JOIN paper_references pr ON r.id = pr.referenceId
    WHERE pr.paperId = ?
    ORDER BY r.citationKey ASC
  `).all(id);

  // Get Revisions
  const revisions = db.prepare('SELECT * FROM revisions WHERE paperId = ? ORDER BY id DESC').all();

  // Get Submissions
  const submissions = db.prepare(`
    SELECT s.*, j.name as journalName 
    FROM submissions s
    LEFT JOIN journals j ON s.journalId = j.id
    WHERE s.paperId = ? 
    ORDER BY s.submissionDate DESC
  `).all();

  // Get Tables
  const tables = db.prepare('SELECT * FROM paper_tables WHERE paperId = ?').all();

  // Get Figures
  const figures = db.prepare('SELECT * FROM paper_figures WHERE paperId = ?').all();

  res.json({
    ...paper,
    authors,
    references,
    revisions,
    submissions,
    tables,
    figures
  });
});

router.post('/', (req, res) => {
  const { id, title, abstract, keywords, projectFolderPath, markdownText, latexText } = req.body;
  if (!id || !title) {
    return res.status(400).json({ error: 'Paper ID (slug) and Title are required' });
  }

  // Validate ID format (clean URL/slug friendly)
  const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  if (!cleanId) {
    return res.status(400).json({ error: 'Invalid Paper ID format' });
  }

  // Check if exists
  const exists = db.prepare('SELECT id FROM papers WHERE id = ?').get(cleanId);
  if (exists) {
    return res.status(400).json({ error: 'Paper with this ID already exists. Please choose a unique ID.' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO papers (id, title, abstract, keywords, projectFolderPath, markdownText, latexText, createdAt, updatedAt) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    cleanId,
    title,
    abstract || '',
    keywords || '',
    projectFolderPath || '',
    markdownText || '',
    latexText || '',
    now,
    now
  );

  // Create paper storage folder
  const paperStorageDir = path.join(DATA_DIR, cleanId);
  if (!fs.existsSync(paperStorageDir)) {
    fs.mkdirSync(paperStorageDir, { recursive: true });
  }

  res.json({
    id: cleanId,
    title,
    abstract,
    keywords,
    projectFolderPath,
    markdownText,
    latexText,
    createdAt: now,
    updatedAt: now
  });
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { title, abstract, keywords, projectFolderPath, markdownText, latexText } = req.body;
  
  const now = new Date().toISOString();
  const info = db.prepare(`
    UPDATE papers 
    SET title = ?, abstract = ?, keywords = ?, projectFolderPath = ?, markdownText = ?, latexText = ?, updatedAt = ?
    WHERE id = ?
  `).run(
    title,
    abstract || '',
    keywords || '',
    projectFolderPath || '',
    markdownText || '',
    latexText || '',
    now,
    id
  );

  if (info.changes === 0) {
    return res.status(404).json({ error: 'Paper not found' });
  }

  res.json({ success: true, updatedAt: now });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM papers WHERE id = ?').run(id);

  // Delete physical files
  const paperStorageDir = path.join(DATA_DIR, id);
  if (fs.existsSync(paperStorageDir)) {
    fs.rmSync(paperStorageDir, { recursive: true, force: true });
  }

  res.json({ success: true });
});


// --- Paper Authors ---
router.post('/:id/authors', (req, res) => {
  const { id: paperId } = req.params;
  const { authorId, displayOrder } = req.body;

  try {
    db.prepare('INSERT OR REPLACE INTO paper_authors (paperId, authorId, displayOrder) VALUES (?, ?, ?)')
      .run(paperId, Number(authorId), Number(displayOrder || 0));
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id/authors/:authorId', (req, res) => {
  const { id: paperId, authorId } = req.params;
  db.prepare('DELETE FROM paper_authors WHERE paperId = ? AND authorId = ?')
    .run(paperId, Number(authorId));
  res.json({ success: true });
});


// --- Paper References ---
router.post('/:id/references', (req, res) => {
  const { id: paperId } = req.params;
  const { referenceId } = req.body;

  try {
    db.prepare('INSERT OR REPLACE INTO paper_references (paperId, referenceId) VALUES (?, ?)')
      .run(paperId, Number(referenceId));
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id/references/:refId', (req, res) => {
  const { id: paperId, refId } = req.params;
  db.prepare('DELETE FROM paper_references WHERE paperId = ? AND referenceId = ?')
    .run(paperId, Number(refId));
  res.json({ success: true });
});


// --- Paper Revisions ---
router.post('/:id/revisions', (req, res) => {
  const { id: paperId } = req.params;
  const { name, date, markdownText, latexText, folderPath, figures, tables, notes } = req.body;

  const info = db.prepare(`
    INSERT INTO revisions (paperId, name, date, markdownText, latexText, folderPath, figures, tables, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    paperId,
    name || 'New Revision',
    date || new Date().toISOString().split('T')[0],
    markdownText || '',
    latexText || '',
    folderPath || '',
    typeof figures === 'string' ? figures : JSON.stringify(figures || []),
    typeof tables === 'string' ? tables : JSON.stringify(tables || []),
    notes || ''
  );

  res.json({ id: info.lastInsertRowid, success: true });
});

router.delete('/:id/revisions/:revId', (req, res) => {
  const { revId } = req.params;
  db.prepare('DELETE FROM revisions WHERE id = ?').run(revId);
  res.json({ success: true });
});


// --- Paper Submissions ---
router.post('/:id/submissions', (req, res) => {
  const { id: paperId } = req.params;
  const { journalId, submissionDate, status, editorialDecision, decisionDescription, submittedRevisionId, usefulUrls, notes } = req.body;

  const info = db.prepare(`
    INSERT INTO submissions (paperId, journalId, submissionDate, status, editorialDecision, decisionDescription, submittedRevisionId, usefulUrls, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    paperId,
    journalId ? Number(journalId) : null,
    submissionDate || new Date().toISOString().split('T')[0],
    status || 'Draft',
    editorialDecision || '',
    decisionDescription || '',
    submittedRevisionId ? Number(submittedRevisionId) : null,
    typeof usefulUrls === 'string' ? usefulUrls : JSON.stringify(usefulUrls || []),
    notes || ''
  );

  res.json({ id: info.lastInsertRowid, success: true });
});

router.put('/:id/submissions/:subId', (req, res) => {
  const { subId } = req.params;
  const { journalId, submissionDate, status, editorialDecision, decisionDescription, submittedRevisionId, usefulUrls, notes } = req.body;

  db.prepare(`
    UPDATE submissions 
    SET journalId = ?, submissionDate = ?, status = ?, editorialDecision = ?, decisionDescription = ?, submittedRevisionId = ?, usefulUrls = ?, notes = ?
    WHERE id = ?
  `).run(
    journalId ? Number(journalId) : null,
    submissionDate,
    status,
    editorialDecision,
    decisionDescription,
    submittedRevisionId ? Number(submittedRevisionId) : null,
    typeof usefulUrls === 'string' ? usefulUrls : JSON.stringify(usefulUrls || []),
    notes || '',
    subId
  );

  res.json({ success: true });
});

router.delete('/:id/submissions/:subId', (req, res) => {
  const { subId } = req.params;
  db.prepare('DELETE FROM submissions WHERE id = ?').run(subId);
  res.json({ success: true });
});


// --- Paper Tables ---
router.post('/:id/tables', (req, res) => {
  const { id: paperId } = req.params;
  const { id: tableId, name, content, notes } = req.body;

  if (tableId) {
    db.prepare('UPDATE paper_tables SET name = ?, content = ?, notes = ? WHERE id = ? AND paperId = ?')
      .run(name, content || '', notes || '', tableId, paperId);
    res.json({ id: Number(tableId), success: true });
  } else {
    const info = db.prepare('INSERT INTO paper_tables (paperId, name, content, notes) VALUES (?, ?, ?, ?)')
      .run(paperId, name || 'New Table', content || '', notes || '');
    res.json({ id: info.lastInsertRowid, success: true });
  }
});

router.delete('/:id/tables/:tableId', (req, res) => {
  const { tableId } = req.params;
  db.prepare('DELETE FROM paper_tables WHERE id = ?').run(tableId);
  res.json({ success: true });
});


// --- Paper Figures (Physical upload to data/[paper-id]/) ---
router.post('/:id/figures', (req, res) => {
  const { id: paperId } = req.params;
  const { filename, title, caption, base64Data } = req.body;

  if (!filename) return res.status(400).json({ error: 'Filename is required' });

  const cleanFilename = path.basename(filename);
  const paperStorageDir = path.join(DATA_DIR, paperId);
  if (!fs.existsSync(paperStorageDir)) {
    fs.mkdirSync(paperStorageDir, { recursive: true });
  }

  const filePath = path.join(paperStorageDir, cleanFilename);
  const relativePath = `/data/${paperId}/${cleanFilename}`;

  // Save the base64 data to physical file if provided
  if (base64Data) {
    const buffer = Buffer.from(base64Data.split(',')[1] || base64Data, 'base64');
    fs.writeFileSync(filePath, buffer);
  }

  const info = db.prepare('INSERT INTO paper_figures (paperId, filename, title, caption, filePath) VALUES (?, ?, ?, ?, ?)')
    .run(paperId, cleanFilename, title || '', caption || '', relativePath);

  res.json({ id: info.lastInsertRowid, filename: cleanFilename, filePath: relativePath, success: true });
});

router.delete('/:id/figures/:figId', (req, res) => {
  const { figId } = req.params;
  const fig = db.prepare('SELECT * FROM paper_figures WHERE id = ?').get(figId) as any;
  
  if (fig) {
    db.prepare('DELETE FROM paper_figures WHERE id = ?').run(figId);
    
    // Attempt to delete physical file
    const physicalPath = path.join(DATA_DIR, fig.paperId, fig.filename);
    if (fs.existsSync(physicalPath)) {
      try {
        fs.unlinkSync(physicalPath);
      } catch (e) {
        console.error('Failed to delete figure file:', e);
      }
    }
  }

  res.json({ success: true });
});

export default router;
