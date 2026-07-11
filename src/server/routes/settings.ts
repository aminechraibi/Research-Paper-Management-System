import { Router } from 'express';
import { db, getApiConfig } from '../db';

const router = Router();

router.get('/', (req, res) => {
  const conf = getApiConfig();
  res.json(conf);
});

router.post('/', (req, res) => {
  const { defaultProjectDir, apiEnabled, apiToken } = req.body;
  
  const updateStmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  updateStmt.run('defaultProjectDir', String(defaultProjectDir || ''));
  updateStmt.run('apiEnabled', String(apiEnabled));
  updateStmt.run('apiToken', String(apiToken || ''));
  
  res.json({ message: 'Settings updated successfully', settings: getApiConfig() });
});

export default router;
