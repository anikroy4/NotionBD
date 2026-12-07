import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { getDbStatus } from './config/db.js';
import { getMailStatus } from './services/mailer.js';
import authRoutes from './routes/authRoutes.js';
import pageRoutes from './routes/pageRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST_DIR = path.resolve(__dirname, '../..', 'frontend', 'dist');

const normalizeOrigin = (url = '') => url.trim().replace(/\/+$/, '');

export function createApp() {
  const app = express();

  // Required on Render / reverse proxies for accurate IP rate-limiting and secure cookies
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = new Set(
    [
      ...env.clientUrl.split(',').map(normalizeOrigin),
      normalizeOrigin(process.env.RENDER_EXTERNAL_URL || ''),
    ].filter(Boolean)
  );

  app.use(
    cors((req, callback) => {
      const origin = normalizeOrigin(req.headers.origin || '');
      const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
        .split(',')[0]
        .trim();

      const isSameHost =
        Boolean(origin && host) &&
        (origin === `https://${host}` || origin === `http://${host}`);
      const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
      const isTrustedDeployHost =
        /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(onrender\.com|vercel\.app|netlify\.app)$/i.test(
          origin
        );

      if (
        !origin ||
        isSameHost ||
        allowedOrigins.has(origin) ||
        isLocalhost ||
        isTrustedDeployHost
      ) {
        return callback(null, { origin: true, credentials: true });
      }

      return callback(null, { origin: false });
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  if (!env.isProd) {
    app.use(morgan('dev'));
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'notionbd-api',
      timestamp: new Date().toISOString(),
      database: getDbStatus(),
      mail: getMailStatus(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/pages', pageRoutes);
  app.use('/api/tasks', taskRoutes);

  // Serve built frontend SPA when frontend/dist exists (single-service Render deployment)
  const indexHtmlPath = path.join(FRONTEND_DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(indexHtmlPath);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
