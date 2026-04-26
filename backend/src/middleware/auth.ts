import type { MiddlewareHandler } from 'hono';
import { verifyToken } from '../lib/auth.js';

declare module 'hono' {
  interface ContextVariableMap {
    userId: number;
  }
}

export const requireAuth: MiddlewareHandler = async (c, next) => {
  const header = c.req.header('Authorization');
  if (!header?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const token = header.slice('Bearer '.length).trim();
  const userId = await verifyToken(token);
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  c.set('userId', userId);
  await next();
};

export const optionalAuth: MiddlewareHandler = async (c, next) => {
  const header = c.req.header('Authorization');
  if (header?.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    const userId = await verifyToken(token);
    if (userId) c.set('userId', userId);
  }
  await next();
};
