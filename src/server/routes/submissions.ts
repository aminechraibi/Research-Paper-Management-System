import { Router } from 'express';
import { db } from '../db';

const router = Router();

router.get('/', (req, res) => {
  const { paperId, journalId } = req.query;
  let submissions;
  if (paperId && journalId) {
    submissions = db.prepare('SELECT s.*, j.name as journalName FROM submissions s LEFT JOIN journals j ON s.journalId = j.id WHERE s.paperId = ? AND s.journalId = ? ORDER BY s.submissionDate DESC').all(paperId, journalId);
  } else if (paperId) {
    submissions = db.prepare('SELECT s.*, j.name as journalName FROM submissions s LEFT JOIN journals j ON s.journalId = j.id WHERE s.paperId = ? ORDER BY s.submissionDate DESC').all(paperId);
  } else if (journalId) {
    submissions = db.prepare('SELECT s.*, j.name as journalName FROM submissions s LEFT JOIN journals j ON s.journalId = j.id WHERE s.journalId = ? ORDER BY s.submissionDate DESC').all(journalId);
  } else {
    submissions = db.prepare('SELECT s.*, j.name as journalName FROM submissions s LEFT JOIN journals j ON s.journalId = j.id ORDER BY s.submissionDate DESC').all();
  }
  res.json(submissions);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const submission = db.prepare('SELECT s.*, j.name as journalName FROM submissions s LEFT JOIN journals j ON s.journalId = j.id WHERE s.id = ?').get(id);
  if (!submission) return res.status(404).json({ error: 'Submission not found' });
  res.json(submission);
});

router.post('/', (req, res) => {
  const { paperId, journalId, submissionDate, status, editorialDecision, decisionDescription, submittedRevisionId, usefulUrls, notes } = req.body;
  if (!paperId) return res.status(400).json({ error: 'Paper ID is required' });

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

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { paperId, journalId, submissionDate, status, editorialDecision, decisionDescription, submittedRevisionId, usefulUrls, notes } = req.body;

  const current = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id) as any;
  if (!current) return res.status(404).json({ error: 'Submission not found' });

  db.prepare(`
    UPDATE submissions 
    SET paperId = ?, journalId = ?, submissionDate = ?, status = ?, editorialDecision = ?, decisionDescription = ?, submittedRevisionId = ?, usefulUrls = ?, notes = ?
    WHERE id = ?
  `).run(
    paperId !== undefined ? paperId : current.paperId,
    journalId !== undefined ? (journalId ? Number(journalId) : null) : current.journalId,
    submissionDate !== undefined ? submissionDate : current.submissionDate,
    status !== undefined ? status : current.status,
    editorialDecision !== undefined ? editorialDecision : current.editorialDecision,
    decisionDescription !== undefined ? decisionDescription : current.decisionDescription,
    submittedRevisionId !== undefined ? (submittedRevisionId ? Number(submittedRevisionId) : null) : current.submittedRevisionId,
    usefulUrls !== undefined ? (typeof usefulUrls === 'string' ? usefulUrls : JSON.stringify(usefulUrls || [])) : current.usefulUrls,
    notes !== undefined ? notes : current.notes,
    id
  );

  res.json({ success: true });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const info = db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Submission not found' });
  res.json({ success: true });
});

export default router;
