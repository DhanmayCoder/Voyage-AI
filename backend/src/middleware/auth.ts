import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { sendError } from '../utils/apiResponse';
import prisma from '../config/prisma';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string;
        role: string;
        avatar?: string | null;
      };
    }
  }
}

/**
 * Middleware to require authentication.
 * Extracts and verifies JWT from Authorization header.
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Authentication required. Please log in.', 401);
      return;
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      sendError(res, 'Invalid authentication token.', 401);
      return;
    }

    const decoded = verifyAccessToken(token);
    
    // Fetch fresh user data to ensure account still exists and role is current
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, name: true, role: true, avatar: true },
    });

    if (!user) {
      sendError(res, 'User account not found.', 401);
      return;
    }

    req.user = user;
    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      sendError(res, 'Token expired. Please log in again.', 401);
      return;
    }
    if (error.name === 'JsonWebTokenError') {
      sendError(res, 'Invalid token. Please log in again.', 401);
      return;
    }
    sendError(res, 'Authentication failed.', 401);
  }
};

/**
 * Middleware to require admin role.
 * Must be used after requireAuth.
 */
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || req.user.role !== 'ADMIN') {
    sendError(res, 'Admin access required.', 403);
    return;
  }
  next();
};

/**
 * Optional auth — attaches user if token is present, but doesn't require it.
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      if (token) {
        const decoded = verifyAccessToken(token);
        const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: { id: true, email: true, name: true, role: true, avatar: true },
        });
        if (user) {
          req.user = user;
        }
      }
    }
  } catch {
    // Silently ignore auth errors for optional auth
  }
  next();
};
