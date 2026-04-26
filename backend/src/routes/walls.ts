import { Hono } from 'hono';
import { z } from 'zod';
import { and, desc, eq, or } from 'drizzle-orm';
import { db } from '../db/index.js';
import { walls, routes, holds } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';
import {
  deleteStoredImage,
  processAndStoreImage,
  publicImageUrl,
  rotateStoredImage,
} from '../lib/image.js';

export const wallsRouter = new Hono();

wallsRouter.use('*', requireAuth);

function shapeWall(w: typeof walls.$inferSelect) {
  return {
    id: w.id,
    owner_id: w.ownerId,
    name: w.name,
    image_url: publicImageUrl(w.imagePath),
    image_width: w.imageWidth,
    image_height: w.imageHeight,
    is_public: w.isPublic,
    created_at: w.createdAt,
  };
}

wallsRouter.get('/', async (c) => {
  const userId = c.get('userId');
  const scope = c.req.query('scope') ?? 'mine';

  let where;
  if (scope === 'public') where = eq(walls.isPublic, true);
  else if (scope === 'all') where = or(eq(walls.ownerId, userId), eq(walls.isPublic, true));
  else where = eq(walls.ownerId, userId);

  const rows = await db.select().from(walls).where(where).orderBy(desc(walls.createdAt));
  return c.json({ walls: rows.map(shapeWall) });
});

wallsRouter.post('/', async (c) => {
  const form = await c.req.formData().catch(() => null);
  if (!form) return c.json({ error: 'Expected multipart/form-data' }, 400);

  const name = String(form.get('name') ?? '').trim();
  const isPublic = String(form.get('is_public') ?? 'false') === 'true';
  const file = form.get('image');
  if (!name) return c.json({ error: 'name is required' }, 400);
  if (!(file instanceof File)) return c.json({ error: 'image file is required' }, 400);

  const buffer = Buffer.from(await file.arrayBuffer());
  const processed = await processAndStoreImage(buffer);

  const userId = c.get('userId');
  const [created] = await db
    .insert(walls)
    .values({
      ownerId: userId,
      name,
      imagePath: processed.filename,
      imageWidth: processed.width,
      imageHeight: processed.height,
      isPublic,
    })
    .returning();

  return c.json({ wall: shapeWall(created) }, 201);
});

wallsRouter.get('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [wall] = await db.select().from(walls).where(eq(walls.id, id)).limit(1);
  if (!wall) return c.json({ error: 'Not found' }, 404);
  if (!wall.isPublic && wall.ownerId !== userId) return c.json({ error: 'Forbidden' }, 403);
  return c.json({ wall: shapeWall(wall), can_edit: wall.ownerId === userId });
});

const patchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  is_public: z.boolean().optional(),
});

wallsRouter.patch('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [wall] = await db.select().from(walls).where(eq(walls.id, id)).limit(1);
  if (!wall) return c.json({ error: 'Not found' }, 404);
  if (wall.ownerId !== userId) return c.json({ error: 'Forbidden' }, 403);

  const parsed = patchSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid body' }, 400);
  const { name, is_public } = parsed.data;

  const [updated] = await db
    .update(walls)
    .set({
      ...(name !== undefined && { name }),
      ...(is_public !== undefined && { isPublic: is_public }),
    })
    .where(eq(walls.id, id))
    .returning();

  return c.json({ wall: shapeWall(updated) });
});

wallsRouter.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [wall] = await db.select().from(walls).where(eq(walls.id, id)).limit(1);
  if (!wall) return c.json({ error: 'Not found' }, 404);
  if (wall.ownerId !== userId) return c.json({ error: 'Forbidden' }, 403);

  await db.delete(walls).where(eq(walls.id, id));
  await deleteStoredImage(wall.imagePath);
  return c.body(null, 204);
});

const rotateSchema = z.object({
  direction: z.enum(['cw', 'ccw']),
});

wallsRouter.post('/:id/rotate', async (c) => {
  const id = Number(c.req.param('id'));
  const userId = c.get('userId');
  const [wall] = await db.select().from(walls).where(eq(walls.id, id)).limit(1);
  if (!wall) return c.json({ error: 'Not found' }, 404);
  if (wall.ownerId !== userId) return c.json({ error: 'Forbidden' }, 403);

  const parsed = rotateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid body' }, 400);
  const { direction } = parsed.data;

  const out = await rotateStoredImage(wall.imagePath, direction);

  const wallRoutes = await db.select().from(routes).where(eq(routes.wallId, id));
  const routeIds = wallRoutes.map((r) => r.id);
  if (routeIds.length > 0) {
    const allHolds = await db.select().from(holds);
    for (const h of allHolds.filter((h) => routeIds.includes(h.routeId))) {
      const x = h.xNorm;
      const y = h.yNorm;
      const nx = direction === 'cw' ? 1 - y : y;
      const ny = direction === 'cw' ? x : 1 - x;
      await db.update(holds).set({ xNorm: nx, yNorm: ny }).where(eq(holds.id, h.id));
    }
  }

  const [updated] = await db
    .update(walls)
    .set({ imageWidth: out.width, imageHeight: out.height })
    .where(eq(walls.id, id))
    .returning();

  return c.json({ wall: shapeWall(updated) });
});
