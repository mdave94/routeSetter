import { Hono } from 'hono';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { walls, routes, holds, users, type HoldType } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';

export const routesRouter = new Hono();
routesRouter.use('*', requireAuth);

const holdSchema = z.object({
  type: z.enum(['start', 'middle', 'top', 'foot']),
  x_norm: z.number().min(0).max(1),
  y_norm: z.number().min(0).max(1),
  radius_norm: z.number().min(0.001).max(0.5),
  order_index: z.number().int().min(0).optional(),
});

const createSchema = z.object({
  name: z.string().min(1).max(120),
  grade: z.string().max(20).nullable().optional(),
  color: z.string().max(20).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  is_public: z.boolean().optional(),
  holds: z.array(holdSchema).min(1).max(200),
});

const patchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  grade: z.string().max(20).nullable().optional(),
  color: z.string().max(20).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  is_public: z.boolean().optional(),
  holds: z.array(holdSchema).min(1).max(200).optional(),
});

function shapeRoute(
  r: typeof routes.$inferSelect,
  hs: (typeof holds.$inferSelect)[],
  currentUserId: number,
  copiedFromAuthor?: { id: number; name: string } | null,
) {
  return {
    id: r.id,
    wall_id: r.wallId,
    created_by: r.createdBy,
    name: r.name,
    grade: r.grade,
    color: r.color,
    notes: r.notes,
    is_public: r.isPublic,
    copied_from: r.copiedFrom,
    copied_from_author: copiedFromAuthor ?? null,
    created_at: r.createdAt,
    can_edit: r.createdBy === currentUserId,
    holds: hs.map((h) => ({
      id: h.id,
      type: h.type,
      x_norm: h.xNorm,
      y_norm: h.yNorm,
      radius_norm: h.radiusNorm,
      order_index: h.orderIndex,
    })),
  };
}

routesRouter.get('/walls/:wallId/routes', async (c) => {
  const wallId = Number(c.req.param('wallId'));
  const userId = c.get('userId');
  const [wall] = await db.select().from(walls).where(eq(walls.id, wallId)).limit(1);
  if (!wall) return c.json({ error: 'Not found' }, 404);
  if (!wall.isPublic && wall.ownerId !== userId) return c.json({ error: 'Forbidden' }, 403);

  const rows = await db
    .select()
    .from(routes)
    .where(eq(routes.wallId, wallId))
    .orderBy(desc(routes.createdAt));

  const visible =
    wall.ownerId === userId
      ? rows
      : rows.filter((r) => r.isPublic || r.createdBy === userId);

  const grouped = new Map<number, (typeof holds.$inferSelect)[]>();
  if (visible.length > 0) {
    const ids = visible.map((r) => r.id);
    const allHolds = await db.select().from(holds);
    for (const h of allHolds) {
      if (ids.includes(h.routeId)) {
        if (!grouped.has(h.routeId)) grouped.set(h.routeId, []);
        grouped.get(h.routeId)!.push(h);
      }
    }
  }

  return c.json({
    routes: visible.map((r) => shapeRoute(r, grouped.get(r.id) ?? [], userId)),
  });
});

routesRouter.post('/walls/:wallId/routes', async (c) => {
  const wallId = Number(c.req.param('wallId'));
  const userId = c.get('userId');
  const [wall] = await db.select().from(walls).where(eq(walls.id, wallId)).limit(1);
  if (!wall) return c.json({ error: 'Not found' }, 404);

  const parsed = createSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success)
    return c.json({ error: 'Invalid body', details: parsed.error.flatten() }, 400);
  const body = parsed.data;

  const [created] = await db
    .insert(routes)
    .values({
      wallId,
      createdBy: userId,
      name: body.name,
      grade: body.grade ?? null,
      color: body.color ?? null,
      notes: body.notes ?? null,
      isPublic: body.is_public ?? false,
    })
    .returning();

  await db.insert(holds).values(
    body.holds.map((h, i) => ({
      routeId: created.id,
      type: h.type as HoldType,
      xNorm: h.x_norm,
      yNorm: h.y_norm,
      radiusNorm: h.radius_norm,
      orderIndex: h.order_index ?? i,
    })),
  );

  const newHolds = await db.select().from(holds).where(eq(holds.routeId, created.id));
  return c.json({ route: shapeRoute(created, newHolds, userId) }, 201);
});

routesRouter.get('/routes/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [route] = await db.select().from(routes).where(eq(routes.id, id)).limit(1);
  if (!route) return c.json({ error: 'Not found' }, 404);
  if (!route.isPublic && route.createdBy !== userId) return c.json({ error: 'Forbidden' }, 403);

  const hs = await db.select().from(holds).where(eq(holds.routeId, id));

  let copiedFromAuthor: { id: number; name: string } | null = null;
  if (route.copiedFrom) {
    const [src] = await db.select().from(routes).where(eq(routes.id, route.copiedFrom)).limit(1);
    if (src) {
      const [u] = await db.select().from(users).where(eq(users.id, src.createdBy)).limit(1);
      if (u) copiedFromAuthor = { id: u.id, name: u.name };
    }
  }

  return c.json({ route: shapeRoute(route, hs, userId, copiedFromAuthor) });
});

routesRouter.patch('/routes/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [route] = await db.select().from(routes).where(eq(routes.id, id)).limit(1);
  if (!route) return c.json({ error: 'Not found' }, 404);
  if (route.createdBy !== userId) return c.json({ error: 'Forbidden' }, 403);

  const parsed = patchSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid body' }, 400);
  const body = parsed.data;

  const set: Record<string, unknown> = {};
  if (body.name !== undefined) set.name = body.name;
  if (body.grade !== undefined) set.grade = body.grade;
  if (body.color !== undefined) set.color = body.color;
  if (body.notes !== undefined) set.notes = body.notes;
  if (body.is_public !== undefined) set.isPublic = body.is_public;
  if (Object.keys(set).length > 0) {
    await db.update(routes).set(set).where(eq(routes.id, id));
  }

  if (body.holds) {
    await db.delete(holds).where(eq(holds.routeId, id));
    await db.insert(holds).values(
      body.holds.map((h, i) => ({
        routeId: id,
        type: h.type as HoldType,
        xNorm: h.x_norm,
        yNorm: h.y_norm,
        radiusNorm: h.radius_norm,
        orderIndex: h.order_index ?? i,
      })),
    );
  }

  const [updated] = await db.select().from(routes).where(eq(routes.id, id)).limit(1);
  const hs = await db.select().from(holds).where(eq(holds.routeId, id));
  return c.json({ route: shapeRoute(updated, hs, userId) });
});

routesRouter.delete('/routes/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [route] = await db.select().from(routes).where(eq(routes.id, id)).limit(1);
  if (!route) return c.json({ error: 'Not found' }, 404);
  if (route.createdBy !== userId) return c.json({ error: 'Forbidden' }, 403);
  await db.delete(routes).where(eq(routes.id, id));
  return c.body(null, 204);
});

routesRouter.post('/routes/:id/copy', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [src] = await db.select().from(routes).where(eq(routes.id, id)).limit(1);
  if (!src) return c.json({ error: 'Not found' }, 404);
  if (!src.isPublic && src.createdBy !== userId) return c.json({ error: 'Forbidden' }, 403);

  const srcHolds = await db.select().from(holds).where(eq(holds.routeId, id));

  const [created] = await db
    .insert(routes)
    .values({
      wallId: src.wallId,
      createdBy: userId,
      name: `${src.name} (copy)`,
      grade: src.grade,
      color: src.color,
      notes: src.notes,
      isPublic: false,
      copiedFrom: src.id,
    })
    .returning();

  if (srcHolds.length > 0) {
    await db.insert(holds).values(
      srcHolds.map((h) => ({
        routeId: created.id,
        type: h.type,
        xNorm: h.xNorm,
        yNorm: h.yNorm,
        radiusNorm: h.radiusNorm,
        orderIndex: h.orderIndex,
      })),
    );
  }

  const hs = await db.select().from(holds).where(eq(holds.routeId, created.id));
  return c.json({ route: shapeRoute(created, hs, userId) }, 201);
});

export type { HoldType };
