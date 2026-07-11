/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

// Import our modular backend code
import { DATA_DIR } from './src/server/db';
import { authenticateAgentApi } from './src/server/middleware';

import settingsRouter from './src/server/routes/settings';
import authorsRouter from './src/server/routes/authors';
import referencesRouter from './src/server/routes/references';
import journalsRouter from './src/server/routes/journals';
import snippetsRouter from './src/server/routes/snippets';
import papersRouter from './src/server/routes/papers';
import revisionsRouter from './src/server/routes/revisions';
import submissionsRouter from './src/server/routes/submissions';

const PORT = 3000;
const app = express();

// Set high JSON body limits for base64 image/file uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Expose static files in 'data' directory (mapped to project storage)
app.use('/data', express.static(DATA_DIR));

// Apply authenticate agent api middleware to all REST endpoints
app.use('/api', authenticateAgentApi);

// Connect modular routers
app.use('/api/settings', settingsRouter);
app.use('/api/authors', authorsRouter);
app.use('/api/references', referencesRouter);
app.use('/api/journals', journalsRouter);
app.use('/api/snippets', snippetsRouter);
app.use('/api/papers', papersRouter);
app.use('/api/revisions', revisionsRouter);
app.use('/api/submissions', submissionsRouter);

// ==========================================
// VITE CLIENT DEV / PROD HANDLER
// ==========================================
async function bootstrap() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

bootstrap().catch(err => {
  console.error('Failed to start full stack server:', err);
  process.exit(1);
});
