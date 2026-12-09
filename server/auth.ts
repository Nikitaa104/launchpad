import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { getStore, sanitizeUser, saveStore, type StoredUser } from './store.ts';
import type { User } from '../src/types/launchpad.ts';

const SESSION_COOKIE_NAME = 'launchpad_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const RUNTIME_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export interface AuthenticatedRequest extends Request {
  authUser?: User;
  authSessionId?: string;
}

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(secret, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function hashToken(rawToken: string): string {
  return crypto.createHmac('sha256', RUNTIME_SECRET).update(rawToken).digest('hex');
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

export function createSession(userId: string, res: Response): string {
  const store = getStore();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const session = {
    id: `sess-${crypto.randomUUID()}`,
    userId,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
    createdAt: new Date(now).toISOString(),
  };

  // Prune expired sessions opportunistically
  store.sessions = store.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  store.sessions.push(session);
  saveStore(store);

  res.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}; Path=/; Max-Age=${Math.floor(
      SESSION_TTL_MS / 1000
    )}; HttpOnly; Secure; SameSite=None; Partitioned`
  );

  return rawToken;
}

export function clearSessionCookie(res: Response, rawToken?: string): void {
  if (rawToken) {
    const store = getStore();
    const tokenHash = hashToken(rawToken);
    store.sessions = store.sessions.filter((s) => s.tokenHash !== tokenHash);
    saveStore(store);
  }
  res.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function extractTokenFromRequest(req: Request): { token: string | null; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return { token: cookies[SESSION_COOKIE_NAME], viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function passesMutationCsrfCheck(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with'] === 'Launchpad') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

export function resolveSessionUser(req: Request): { user: StoredUser; sessionId: string; rawToken: string; viaCookie: boolean } | null {
  const { token, viaCookie } = extractTokenFromRequest(req);
  if (!token) return null;

  const store = getStore();
  const tHash = hashToken(token);
  const now = Date.now();
  const session = store.sessions.find((s) => s.tokenHash === tHash && new Date(s.expiresAt).getTime() > now);
  if (!session) return null;

  const user = store.users.find((u) => u.id === session.userId);
  if (!user) return null;

  return { user, sessionId: session.id, rawToken: token, viaCookie };
}

export function attachOptionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const resolved = resolveSessionUser(req);
  if (resolved) {
    req.authUser = sanitizeUser(resolved.user);
    req.authSessionId = resolved.sessionId;
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const resolved = resolveSessionUser(req);
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  if (resolved.viaCookie && !passesMutationCsrfCheck(req)) {
    res.status(403).json({ error: 'Forbidden: cross-origin state mutation rejected.' });
    return;
  }
  req.authUser = sanitizeUser(resolved.user);
  req.authSessionId = resolved.sessionId;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}
