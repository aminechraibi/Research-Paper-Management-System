import { Router } from 'express';
import { db } from '../db';

const router = Router();

router.get('/', (req, res) => {
  const { paperId } = req.query;
  let revisions;
  if (paperId) {
    revisions = db.prepare('SELECT * FROM revisions WHERE paperId = ? ORDER BY id DESC').all(paperId);
  } else {
    revisions = db.prepare('SELECT * FROM revisions ORDER BY id DESC').all();
  }
  res.json(revisions);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const revision = db.prepare('SELECT * FROM revisions WHERE id = ?').get(id);
  if (!revision) return res.status(404).json({ error: 'Revision not found' });
  res.json(revision);
});

router.post('/', (req, res) => {
  const { paperId, name, date, markdownText, latexText, folderPath, figures, tables, notes } = req.body;
  if (!paperId) return res.status(400).json({ error: 'Paper ID is required' });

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

  res.json({ id: info.lastInsertRowid, paperId, name, date, markdownText, latexText, folderPath, figures, tables, notes, success: true });
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { paperId, name, date, markdownText, latexText, folderPath, figures, tables, notes } = req.body;

  const current = db.prepare('SELECT * FROM revisions WHERE id = ?').get(id) as any;
  if (!current) return res.status(404).json({ error: 'Revision not found' });

  db.prepare(`
    UPDATE revisions 
    SET paperId = ?, name = ?, date = ?, markdownText = ?, latexText = ?, folderPath = ?, figures = ?, tables = ?, notes = ?
    WHERE id = ?
  `).run(
    paperId !== undefined ? paperId : current.paperId,
    name !== undefined ? name : current.name,
    date !== undefined ? date : current.date,
    markdownText !== undefined ? markdownText : current.markdownText,
    latexText !== undefined ? latexText : current.latexText,
    folderPath !== undefined ? folderPath : current.folderPath,
    figures !== undefined ? (typeof figures === 'string' ? figures : JSON.stringify(figures)) : current.figures,
    tables !== undefined ? (typeof tables === 'string' ? tables : JSON.stringify(tables)) : current.tables,
    notes !== undefined ? notes : current.notes,
    id
  );

  res.json({ id: Number(id), success: true });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const info = db.prepare('DELETE FROM revisions WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Revision not found' });
  res.json({ success: true });
});

export default router;
