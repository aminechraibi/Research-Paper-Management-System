import { Router } from 'express';
import { db } from '../db';

const router = Router();

router.get('/', (req, res) => {
  const authors = db.prepare('SELECT * FROM authors ORDER BY name ASC').all();
  res.json(authors);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(id);
  if (!author) return res.status(404).json({ error: 'Author not found' });
  res.json(author);
});

router.post('/', (req, res) => {
  const { name, email, institution, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'Author name is required' });
  
  const info = db.prepare('INSERT INTO authors (name, email, institution, notes) VALUES (?, ?, ?, ?)')
    .run(name, email || '', institution || '', notes || '');
  
  res.json({ id: info.lastInsertRowid, name, email, institution, notes });
});

router.put('/:id', (req, res) => {
  const { name, email, institution, notes } = req.body;
  const { id } = req.params;
  
  db.prepare('UPDATE authors SET name = ?, email = ?, institution = ?, notes = ? WHERE id = ?')
    .run(name, email || '', institution || '', notes || '', id);
  
  res.json({ id: Number(id), name, email, institution, notes });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM authors WHERE id = ?').run(id);
  res.json({ success: true });
});

export default router;
