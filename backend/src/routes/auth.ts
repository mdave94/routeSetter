import { Hono } from 'hono';
import { z } from 'zod';
import { rateLimiter } from 'hono-rate-limiter';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, walls } from '../db/schema.js';
import { hashPassword, signToken, verifyPassword } from '../lib/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { deleteStoredImage } from '../lib/image.js';

export const auth = new Hono();

const ipKey = (c: { req: { header: (k: string) => string | undefined; raw: { headers: Headers } } }) =>
  c.req.header('x-forwarded-for') ?? c.req.header('cf-connecting-ip') ?? 'local';

const loginLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-6',
  keyGenerator: (c) => `login:${ipKey(c as never)}`,
  skipSuccessfulRequests: true,
});

const registerLimiter = rateLimiter({
  windowMs: 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-6',
  keyGenerator: (c) => `register:${ipKey(c as never)}`,
});

const registerSchema = z.object({
  email: z.string().email().max(200),
  name: z.string().min(1).max(80),
  password: z.string().min(8).max(200),
});

const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
});

function publicUser(u: { id: number; email: string; name: string }) {
  return { id: u.id, email: u.email, name: u.name };
}

auth.post('/register', registerLimiter, async (c) => {
  const parsed = registerSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid body', details: parsed.error.flatten() }, 400);

  const { email, name, password } = parsed.data;
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) return c.json({ error: 'Email already in use' }, 409);

  const passwordHash = await hashPassword(password);
  const [created] = await db.insert(users).values({ email, name, passwordHash }).returning();
  const token = await signToken(created.id);
  return c.json({ token, user: publicUser(created) }, 201);
});

auth.post('/login', loginLimiter, async (c) => {
  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid body' }, 400);

  const { email, password } = parsed.data;
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) return c.json({ error: 'Email or password is incorrect' }, 401);

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return c.json({ error: 'Email or password is incorrect' }, 401);

  const token = await signToken(user.id);
  return c.json({ token, user: publicUser(user) });
});

auth.get('/me', requireAuth, async (c) => {
  const userId = c.get('userId');
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  return c.json({ user: publicUser(user) });
});

auth.delete('/me', requireAuth, async (c) => {
  const userId = c.get('userId');
  // collect wall image filenames before delete
  const ownedWalls = await db.select().from(walls).where(eq(walls.ownerId, userId));
  // Cascading FK deletes everything (routes, holds), users delete cascades walls.
  await db.delete(users).where(eq(users.id, userId));
  // Best-effort image cleanup
  await Promise.all(ownedWalls.map((w) => deleteStoredImage(w.imagePath)));
  return c.body(null, 204);
});

auth.post('/logout', (c) => c.body(null, 204));
