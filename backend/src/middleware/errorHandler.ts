import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('❌ Error:', err.message);
  
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // Prisma errors
  if (err.constructor.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as any;
    switch (prismaError.code) {
      case 'P2002':
        sendError(res, `A record with that ${prismaError.meta?.target?.[0] || 'field'} already exists.`, 409);
        return;
      case 'P2025':
        sendError(res, 'Record not found.', 404);
        return;
      case 'P2003':
        sendError(res, 'Related record not found.', 400);
        return;
      default:
        sendError(res, 'Database error.', 500);
        return;
    }
  }

  // Custom AppError
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode);
    return;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    sendError(res, 'Invalid token.', 401);
    return;
  }

  if (err.name === 'TokenExpiredError') {
    sendError(res, 'Token expired.', 401);
    return;
  }

  // Default error
  sendError(
    res,
    process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred.'
      : err.message,
    500,
    process.env.NODE_ENV === 'development' ? err.stack : undefined
  );
};

/**
 * Wrap async route handlers to catch errors automatically.
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
