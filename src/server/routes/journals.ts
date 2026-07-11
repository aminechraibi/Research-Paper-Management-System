import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { db, DATA_DIR } from '../db';

const router = Router();

router.get('/', (req, res) => {
  const journals = db.prepare('SELECT * FROM journals ORDER BY name ASC').all();
  res.json(journals);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const journal = db.prepare('SELECT * FROM journals WHERE id = ?').get(id) as any;
  if (!journal) return res.status(404).json({ error: 'Journal not found' });
  
  try {
    if (journal.usefulUrls && typeof journal.usefulUrls === 'string' && journal.usefulUrls.startsWith('[')) {
      journal.usefulUrls = JSON.parse(journal.usefulUrls);
    }
    if (journal.requiredElements && typeof journal.requiredElements === 'string' && journal.requiredElements.startsWith('[')) {
      journal.requiredElements = JSON.parse(journal.requiredElements);
    }
  } catch (e) {
    // Leave as is
  }
  res.json(journal);
});

router.post('/', (req, res) => {
  const { name, generalInfo, usefulUrls, authorGuidelines, requiredElements, submissionRequirements, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'Journal name is required' });

  const info = db.prepare('INSERT INTO journals (name, generalInfo, usefulUrls, authorGuidelines, requiredElements, submissionRequirements, notes) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      name, 
      generalInfo || '', 
      typeof usefulUrls === 'string' ? usefulUrls : JSON.stringify(usefulUrls || []), 
      authorGuidelines || '', 
      typeof requiredElements === 'string' ? requiredElements : JSON.stringify(requiredElements || []), 
      submissionRequirements || '', 
      notes || ''
    );
  
  res.json({ id: info.lastInsertRowid, name, generalInfo, usefulUrls, authorGuidelines, requiredElements, submissionRequirements, notes });
});

router.put('/:id', (req, res) => {
  const { name, generalInfo, usefulUrls, authorGuidelines, requiredElements, submissionRequirements, notes } = req.body;
  const { id } = req.params;

  db.prepare('UPDATE journals SET name = ?, generalInfo = ?, usefulUrls = ?, authorGuidelines = ?, requiredElements = ?, submissionRequirements = ?, notes = ? WHERE id = ?')
    .run(
      name, 
      generalInfo || '', 
      typeof usefulUrls === 'string' ? usefulUrls : JSON.stringify(usefulUrls || []), 
      authorGuidelines || '', 
      typeof requiredElements === 'string' ? requiredElements : JSON.stringify(requiredElements || []), 
      submissionRequirements || '', 
      notes || '', 
      id
    );

  res.json({ id: Number(id), name, generalInfo, usefulUrls, authorGuidelines, requiredElements, submissionRequirements, notes });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM journals WHERE id = ?').run(id);
  
  // Clean up journal files directory
  const journalDir = path.join(DATA_DIR, 'journals', String(id));
  if (fs.existsSync(journalDir)) {
    fs.rmSync(journalDir, { recursive: true, force: true });
  }
  
  res.json({ success: true });
});

// --- Journal Example Papers ---
router.get('/:id/examples', (req, res) => {
  const { id } = req.params;
  const journalDir = path.join(DATA_DIR, 'journals', String(id));
  if (!fs.existsSync(journalDir)) {
    return res.json([]);
  }
  const files = fs.readdirSync(journalDir).map(file => {
    return {
      filename: file,
      url: `/data/journals/${id}/${file}`,
      size: fs.statSync(path.join(journalDir, file)).size
    };
  });
  res.json(files);
});

router.post('/:id/examples', (req, res) => {
  const { id } = req.params;
  const { filename, base64Data } = req.body;
  if (!filename || !base64Data) {
    return res.status(400).json({ error: 'Filename and base64Data are required' });
  }

  const journalDir = path.join(DATA_DIR, 'journals', String(id));
  if (!fs.existsSync(journalDir)) {
    fs.mkdirSync(journalDir, { recursive: true });
  }

  const cleanFilename = path.basename(filename);
  const filePath = path.join(journalDir, cleanFilename);
  const buffer = Buffer.from(base64Data.split(',')[1] || base64Data, 'base64');
  
  fs.writeFileSync(filePath, buffer);

  res.json({
    filename: cleanFilename,
    url: `/data/journals/${id}/${cleanFilename}`,
    success: true
  });
});

router.delete('/:id/examples/:filename', (req, res) => {
  const { id, filename } = req.params;
  const journalDir = path.join(DATA_DIR, 'journals', String(id));
  const filePath = path.join(journalDir, path.basename(filename));
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  res.json({ success: true });
});

export default router;
