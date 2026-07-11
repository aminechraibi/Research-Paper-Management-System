import { Request, Response, NextFunction } from 'express';
import { getApiConfig } from './db';

// Middleware: API authentication check
export const authenticateAgentApi = (req: Request, res: Response, next: NextFunction) => {
  const { apiEnabled, apiToken } = getApiConfig();
  if (!apiEnabled) {
    return res.status(403).json({ error: 'Local API is currently disabled in Settings.' });
  }
  
  // If no token is set in DB, allow request
  if (!apiToken) {
    return next();
  }

  const authHeader = req.headers.authorization;
  const queryToken = req.query.token as string;
  let token = '';

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (queryToken) {
    token = queryToken;
  }

  // Allow standard browser requests from local UI without forcing Bearer header
  const referer = req.headers.referer;
  const isFromLocalUI = referer && (
    referer.includes('localhost') || 
    referer.includes('.run.app') || 
    referer.includes('127.0.0.1')
  );

  if (isFromLocalUI || token === apiToken) {
    return next();
  }

  return res.status(401).json({ error: 'Unauthorized: Invalid or missing local API token.' });
};
