import { Router } from 'express';
import { db } from '../db';

const router = Router();

router.get('/', (req, res) => {
  const refs = db.prepare('SELECT * FROM refs ORDER BY citationKey ASC').all();
  res.json(refs);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const ref = db.prepare('SELECT * FROM refs WHERE id = ?').get(id);
  if (!ref) return res.status(404).json({ error: 'Reference not found' });
  res.json(ref);
});

router.post('/', (req, res) => {
  const { citationKey, title, authors, journal, year, doi, url, bibtex } = req.body;
  if (!citationKey || !title) return res.status(400).json({ error: 'Citation key and Title are required' });

  try {
    const info = db.prepare('INSERT INTO refs (citationKey, title, authors, journal, year, doi, url, bibtex) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(citationKey, title, authors || '', journal || '', year ? Number(year) : null, doi || '', url || '', bibtex || '');
    
    res.json({ id: info.lastInsertRowid, citationKey, title, authors, journal, year, doi, url, bibtex });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to create reference' });
  }
});

router.put('/:id', (req, res) => {
  const { citationKey, title, authors, journal, year, doi, url, bibtex } = req.body;
  const { id } = req.params;

  try {
    db.prepare('UPDATE refs SET citationKey = ?, title = ?, authors = ?, journal = ?, year = ?, doi = ?, url = ?, bibtex = ? WHERE id = ?')
      .run(citationKey, title, authors || '', journal || '', year ? Number(year) : null, doi || '', url || '', bibtex || '', id);
    
    res.json({ id: Number(id), citationKey, title, authors, journal, year, doi, url, bibtex });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to update reference' });
  }
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM refs WHERE id = ?').run(id);
  res.json({ success: true });
});

export default router;
