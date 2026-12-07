import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return res.status(400).json({
      message: firstIssue?.message || 'Validation error',
      errors: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier' });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ message: `An account with that ${field} already exists` });
  }

  const statusCode = err?.statusCode || 500;
  res.status(statusCode).json({
    message: err?.message || 'Internal server error',
    ...(env.isProd ? {} : { stack: err?.stack }),
  });
}
