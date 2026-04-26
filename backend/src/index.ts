import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { env } from './lib/env.js';
import { auth } from './routes/auth.js';
import { wallsRouter } from './routes/walls.js';
import { routesRouter } from './routes/routes.js';
import { applyMigrations } from './db/index.js';

await applyMigrations();

const app = new Hono();

app.use('*', logger());
app.use(
  '*',
  cors({
    origin: env.CORS_ORIGIN,
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: false,
  }),
);

app.get('/health', (c) => c.json({ ok: true }));

app.route('/api/auth', auth);
app.route('/api/walls', wallsRouter);
app.route('/api', routesRouter);

app.use(
  '/uploads/*',
  serveStatic({
    root: './',
    rewriteRequestPath: (path) => path.replace(/^\/uploads/, `/${env.UPLOADS_DIR.replace(/^\.\//, '')}`),
  }),
);

app.notFound((c) => c.json({ error: 'Not found' }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'Internal server error' }, 500);
});

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`Routesetter API running on http://localhost:${info.port}`);
});
