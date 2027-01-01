import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('[Kudha Error Handler]:', err);

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // Handle Prisma known errors
  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'A duplicate record already exists with the provided unique identifier.',
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      error: 'The requested record was not found or has been removed.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'An unexpected internal error occurred.';

  res.status(statusCode).json({
    error: message,
  });
};
