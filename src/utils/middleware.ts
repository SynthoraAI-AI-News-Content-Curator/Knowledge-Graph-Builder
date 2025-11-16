/**
 * Express Middleware Configuration
 */

import { Application, Request, Response, NextFunction } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import morgan from 'morgan';
import { config } from '../config';
import { logger, logStream } from './logger';

/**
 * Error response interface
 */
interface ErrorResponse {
  error: {
    message: string;
    status: number;
    timestamp: string;
    path?: string;
    details?: any;
  };
}

/**
 * Setup all middleware
 */
export async function setupMiddleware(app: Application): Promise<void> {
  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // HTTP request logging
  if (config.nodeEnv === 'development') {
    app.use(morgan('dev'));
  } else {
    app.use(morgan('combined', { stream: logStream }));
  }

  // Rate limiting
  const limiter = rateLimit({
    windowMs: config.security.apiRateLimitWindow,
    max: config.security.apiRateLimitMax,
    message: {
      error: {
        message: 'Too many requests, please try again later.',
        status: 429,
      },
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', limiter);

  // Request ID middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    req.id = req.headers['x-request-id'] as string || crypto.randomUUID();
    res.setHeader('X-Request-ID', req.id);
    next();
  });

  // Request logging
  app.use((req: Request, res: Response, next: NextFunction) => {
    logger.info(`${req.method} ${req.path}`, {
      requestId: req.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    next();
  });
}

/**
 * Error handling middleware
 */
export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  logger.error('Request error:', {
    requestId: req.id,
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  const response: ErrorResponse = {
    error: {
      message,
      status,
      timestamp: new Date().toISOString(),
      path: req.path,
    },
  };

  if (config.nodeEnv === 'development') {
    response.error.details = {
      stack: err.stack,
      ...err,
    };
  }

  res.status(status).json(response);
}

/**
 * 404 handler
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      message: 'Resource not found',
      status: 404,
      timestamp: new Date().toISOString(),
      path: req.path,
    },
  });
}

/**
 * Validation error handler
 */
export function handleValidationErrors(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        status: 400,
        timestamp: new Date().toISOString(),
        details: errors.array(),
      },
    });
  }
  next();
}

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      id: string;
      user?: {
        id: string;
        email: string;
        role: string;
      };
    }
  }
}

export default {
  setupMiddleware,
  errorHandler,
  notFoundHandler,
  handleValidationErrors,
};
