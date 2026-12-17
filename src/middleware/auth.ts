import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
    role: string;
    status: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token' });
    return;
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token' });
    return;
  }

  try {
    // Atomic user upsert & fetch role
    const email = decoded.email ?? 'recruiter@hirewise.ai';
    const fullName = decoded.name ?? email.split('@')[0];
    const avatarUrl = decoded.picture ?? null;

    // First user in DB becomes admin if no admin exists yet, or preserve existing role
    const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
    if (existing.length > 0) {
      if (existing[0].status === 'suspended') {
        res.status(403).json({ error: 'Account suspended. Contact your administrator.' });
        return;
      }
      const updated = await db
        .update(users)
        .set({ email, fullName, avatarUrl, lastLoginAt: new Date() })
        .where(eq(users.id, existing[0].id))
        .returning();
      req.dbUser = updated[0];
    } else {
      const allUsers = await db.select({ id: users.id }).from(users).limit(1);
      const assignedRole = allUsers.length === 0 ? 'admin' : 'recruiter';
      const inserted = await db
        .insert(users)
        .values({
          uid: decoded.uid,
          email,
          fullName,
          avatarUrl,
          role: assignedRole,
          status: 'active',
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email, fullName, avatarUrl, lastLoginAt: new Date() },
        })
        .returning();
      req.dbUser = inserted[0];
    }

    next();
  } catch (error) {
    console.error('Database error during recruiter sync:', error);
    res.status(503).json({
      error:
        'Database unavailable. Verify PostgreSQL credentials (DATABASE_URL or SQL_HOST/SQL_USER/SQL_PASSWORD/SQL_DB_NAME) and schema migrations.',
    });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Administrator role required' });
    return;
  }
  next();
};
