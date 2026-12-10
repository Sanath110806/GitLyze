import mongoose from 'mongoose';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found`,
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      error: messages[0] || 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: messages,
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      error: 'Invalid identifier format',
      code: 'INVALID_ID',
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      error: 'An account with that email already exists.',
      code: 'DUPLICATE_KEY',
    });
  }

  const statusCode = err?.statusCode || 500;
  const payload = {
    error: err?.message || 'Internal server error',
    code: err?.code || 'INTERNAL_ERROR',
  };

  if (err?.details) {
    payload.details = err.details;
  }

  if (env.nodeEnv === 'development' && statusCode >= 500 && err?.stack) {
    payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
}
