import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

export interface SessionPayload {
  userId: number;
  uid: string;
  email: string;
  role: 'USER' | 'ADMIN';
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  return `np.${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token.startsWith('np.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, data, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface SafeAuthUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  avatarUrl: string | null;
  themePreference: 'light' | 'dark';
  timezonePreference: 'Asia/Kathmandu' | 'LOCAL';
  emailAlerts: boolean;
  priceAlerts: boolean;
  ipoAlerts: boolean;
  signalAlerts: boolean;
  emailVerified: boolean;
}

export interface AuthRequest extends Request {
  authUser?: SafeAuthUser;
}

export function sanitizeUser(row: typeof users.$inferSelect): SafeAuthUser {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    name: row.name,
    role: row.role === 'ADMIN' ? 'ADMIN' : 'USER',
    avatarUrl: row.avatarUrl,
    themePreference: row.themePreference === 'dark' ? 'dark' : 'light',
    timezonePreference: row.timezonePreference === 'LOCAL' ? 'LOCAL' : 'Asia/Kathmandu',
    emailAlerts: row.emailAlerts,
    priceAlerts: row.priceAlerts,
    ipoAlerts: row.ipoAlerts,
    signalAlerts: row.signalAlerts,
    emailVerified: row.emailVerified,
  };
}

async function resolveUserFromToken(token: string): Promise<SafeAuthUser | null> {
  // 1. Try local HMAC-signed session token first
  if (token.startsWith('np.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, payload.userId))
      .limit(1);
    return rows[0] ? sanitizeUser(rows[0]) : null;
  }

  // 2. Otherwise verify Firebase ID token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || `${decoded.uid}@firebase.local`).toLowerCase();
    const displayName =
      decoded.name || email.split('@')[0] || 'NEPSE Investor';
    const defaultRole =
      email === 'rexbohara2006@gmail.com' || email === 'admin@nepse-pulse.local'
        ? 'ADMIN'
        : 'USER';

    // Upsert by uid or check existing email
    const byUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);
    if (byUid[0]) {
      return sanitizeUser(byUid[0]);
    }

    const byEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (byEmail[0]) {
      const [updated] = await db
        .update(users)
        .set({
          uid: decoded.uid,
          name: byEmail[0].name || displayName,
          avatarUrl: decoded.picture || byEmail[0].avatarUrl,
        })
        .where(eq(users.id, byEmail[0].id))
        .returning();
      return sanitizeUser(updated);
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        name: displayName,
        role: defaultRole,
        avatarUrl:
          decoded.picture ||
          '/src/assets/images/investor_profile_avatar_1796562425702.jpg',
        emailVerified: Boolean(decoded.email_verified ?? true),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return sanitizeUser(created);
  } catch {
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice('Bearer '.length).trim();
  const user = await resolveUserFromToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
  req.authUser = user;
  next();
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    const user = await resolveUserFromToken(token);
    if (user) req.authUser = user;
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.authUser) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.authUser.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator privileges required' });
  }
  next();
};
