import { Router } from 'express';
import { db } from '../db';

const router = Router();

router.get('/', (req, res) => {
  const list = db.prepare('SELECT * FROM snippets ORDER BY category ASC, title ASC').all();
  res.json(list);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const snippet = db.prepare('SELECT * FROM snippets WHERE id = ?').get(id);
  if (!snippet) return res.status(404).json({ error: 'Snippet not found' });
  res.json(snippet);
});

router.post('/', (req, res) => {
  const { title, category, content } = req.body;
  if (!title || !category || !content) {
    return res.status(400).json({ error: 'Title, category, and content are required' });
  }

  const info = db.prepare('INSERT INTO snippets (title, category, content) VALUES (?, ?, ?)')
    .run(title, category, content);

  res.json({ id: info.lastInsertRowid, title, category, content });
});

router.put('/:id', (req, res) => {
  const { title, category, content } = req.body;
  const { id } = req.params;

  db.prepare('UPDATE snippets SET title = ?, category = ?, content = ? WHERE id = ?')
    .run(title, category, content, id);

  res.json({ id: Number(id), title, category, content });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM snippets WHERE id = ?').run(id);
  res.json({ success: true });
});

export default router;
