import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { getUserById } from './db.js';
import type { PublicUser } from './types.js';

const runtimeSecret = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

export interface JwtPayload {
  sub: number;
  email: string;
  role: 'FAN' | 'ADMIN';
}

export interface AuthedRequest extends Request {
  user?: PublicUser;
}

export function signAuthToken(user: PublicUser): string {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, runtimeSecret, { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): PublicUser | null {
  try {
    const decoded = jwt.verify(token, runtimeSecret) as unknown as JwtPayload;
    if (!decoded || typeof decoded.sub !== 'number') return null;
    return getUserById(decoded.sub);
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function getOptionalUser(req: Request): PublicUser | null {
  const token = extractBearer(req);
  if (!token) return null;
  return verifyAuthToken(token);
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = verifyAuthToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
    return;
  }
  req.user = user;
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });
}
