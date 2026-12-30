import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.ts';
import { repo } from '../db/repository.ts';
import { UserRecord } from '../types.ts';

export const AUTH_COOKIE = 'naturora_token';
export const CART_COOKIE = 'naturora_cart_id';

export interface AuthedRequest extends Request {
  user?: UserRecord;
  authSource?: 'bearer' | 'cookie';
  cartOwnerKey?: string;
}

interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  email: string;
}

export function signUserToken(user: UserRecord): string {
  const payload: TokenPayload = {
    sub: user.id,
    role: user.role,
    email: user.email,
  };
  return jwt.sign(payload, ENV.JWT_SECRET, { expiresIn: '7d' });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  } as any);
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  } as any);
}

export function sanitizeUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    addresses: user.addresses,
    createdAt: user.createdAt,
  };
}

function verifyCsrfForCookieMutation(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (!origin || !host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host.split(',')[0].trim();
  } catch {
    return false;
  }
}

export async function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    let token: string | undefined;
    let source: 'bearer' | 'cookie' | undefined;

    if (header && header.startsWith('Bearer ')) {
      token = header.slice(7).trim();
      source = 'bearer';
    } else if (req.cookies && typeof req.cookies[AUTH_COOKIE] === 'string') {
      token = req.cookies[AUTH_COOKIE];
      source = 'cookie';
    }

    if (token) {
      const decoded = jwt.verify(token, ENV.JWT_SECRET) as TokenPayload;
      if (decoded?.sub) {
        const user = await repo.findUserById(decoded.sub);
        if (user) {
          req.user = user;
          req.authSource = source;
        }
      }
    }
  } catch {
    // Invalid/expired token treated as unauthenticated
  }
  next();
}

export function enforceCsrfOnCookieAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (req.authSource === 'cookie' && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Cross-origin request rejected.' });
    return;
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  if (req.authSource === 'cookie' && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Cross-origin request rejected.' });
    return;
  }
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  if (req.authSource === 'cookie' && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Cross-origin request rejected.' });
    return;
  }
  next();
}

export function resolveCartOwner(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (req.user) {
    req.cartOwnerKey = `user:${req.user.id}`;
    next();
    return;
  }
  const headerCartId = req.headers['x-cart-session'];
  let cartId =
    (req.cookies && typeof req.cookies[CART_COOKIE] === 'string' && req.cookies[CART_COOKIE]) ||
    (typeof headerCartId === 'string' && /^[a-zA-Z0-9_-]{12,64}$/.test(headerCartId) ? headerCartId : '');

  if (!cartId) {
    cartId = `gc_${crypto.randomBytes(12).toString('hex')}`;
    res.cookie(CART_COOKIE, cartId, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      path: '/',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    } as any);
  }
  req.cartOwnerKey = `guest:${cartId}`;
  next();
}
