# Spec — Bouldering Route-Setting Web App

> This document is a self-contained specification. It is written to be pasted/loaded into a fresh conversation as the starting brief for implementation. No prior conversation context is required.

---

## Context

The user wants a web app where they can take or upload a photo of a climbing wall and mark **routes** (boulder problems) on it by placing circles on the holds. Each route is a sequence of holds (start, middle, top, optional feet) overlaid on the wall photo.

The app is **mobile/tablet first** — that is the primary target device. It will be used in climbing gyms (often on weak Wi-Fi), so it must work as a **PWA** (installable, works offline).

The app supports **multiple users with sharing** — each user can create walls and routes, and choose to publish them so other users can browse them.

This is a **fully standalone product** with its own visual identity. It is NOT meant to share design language, components, or conventions with any other project the user owns. Decisions on stack should be made on the merit of this app alone.

### Top-priority goals

1. **User-friendliness above all.** Anyone who has used a phone should be able to add a wall and create a route within a minute, with no tutorial. Every interaction should be obvious and forgiving (undo for everything destructive). Big tap targets (≥44 px), generous spacing, smooth animations, no dead ends.
2. **Dark mode by default.** Climbing gyms have low/colored lighting and users will be in the editor for long stretches; a dark UI is easier on the eyes and puts visual emphasis on the wall photo. A light theme can come later but is not v1.
3. **Mobile/tablet first.** Desktop must work but is not optimized for.

### Inspiration

The user explicitly references the **Stōkt** climbing app. Stōkt uses pre-segmented walls (each hold is outlined as a polygon once, and route-setters then tap to select from existing holds). The user has decided **not** to replicate that — instead, holds are marked with **circles** (tap to drop, drag to position, resize handle). This is the simplest viable approach and skips the wall-setup step entirely.

---

## Decisions (locked in by user)

| Topic | Decision |
|---|---|
| Hold marking | **Circles only** — tap-to-drop, drag-to-move, resize. No polygons, no freehand. |
| Wall setup | **None** — circles are placed per route directly. No pre-segmenting. |
| Storage | **New standalone backend** (separate from FitLink) |
| Backend stack | **Node.js + SQLite** |
| Multi-user | **Yes, with sharing** — auth + public/private walls and routes |
| Route metadata | **Name, Grade, Color tag, Notes** |
| PWA | **Yes** — installable, offline-capable |
| Image source | **Camera capture + gallery upload** |

---

## Architecture overview

```
┌───────────────────────────┐         ┌────────────────────────────┐
│  Frontend (PWA)           │  HTTPS  │  Backend (Node.js + SQLite)│
│  React 19 + TS + Vite     │ ──────► │  Hono + better-sqlite3     │
│  Tailwind, Framer Motion  │  JSON   │  JWT auth, multer uploads  │
│  React Router v7          │         │  /uploads served statically│
│  Zustand (state)          │         │                            │
│  vite-plugin-pwa          │         │                            │
└───────────────────────────┘         └────────────────────────────┘
```

### Frontend stack

Chosen on merit for this app — not inherited from any other project.

- **React 19 + TypeScript**
- **Vite** as bundler
- **React Router DOM v7** for routing
- **Tailwind CSS v4** for styling — using its native dark-first design tokens
- **shadcn/ui** for primitive components (button, dialog, sheet, toast, dropdown). Great accessibility and touch defaults out of the box; easy to restyle to match the brand.
- **Framer Motion** for screen transitions, modal/sheet animations, and micro-interactions on hold placement
- **Lucide React** for icons
- **Zustand** for app state (small footprint, no boilerplate, plays well with mobile)
- **TanStack Query** for server state (caching, retries, optimistic updates — important for offline/PWA feel)
- **vite-plugin-pwa** + Workbox for service worker / installability
- **react-zoom-pan-pinch** for pinch-zoom and pan on the wall image
- **No drawing library needed** — circles are rendered as SVG `<circle>` overlay on top of the image

### Design system (dark-first)

A small, distinct palette that keeps the wall photo as the visual hero.

| Token | Hex | Use |
|---|---|---|
| `bg` | `#0B0D10` | App background |
| `surface` | `#14181D` | Cards, sheets, top/bottom bars |
| `surface-2` | `#1C2128` | Raised surfaces, inputs |
| `border` | `#2A313A` | Dividers, input borders |
| `text` | `#E6EAF0` | Primary text |
| `text-muted` | `#9AA4B2` | Secondary text |
| `accent` | `#7C5CFF` | Primary actions, focus ring |
| `accent-fg` | `#FFFFFF` | Foreground on accent |
| `success` | `#3DDC97` | Start hold ring, success toasts |
| `danger` | `#FF5C7A` | Top hold ring, destructive actions |
| `warning` | `#F5C451` | Foot hold ring, warnings |

Type: **Inter** (system fallback to `-apple-system`). One serif accent is not needed.
Radii: `8px` inputs, `12px` cards, `16px` sheets. Generous.
Shadows: minimal — rely on `surface`/`surface-2` separation, not glows, to avoid muddiness on OLED.
Motion: 150–220 ms ease-out for most things; springs only for hold drag/drop feedback.

The HTML root ships with `class="dark"` and `color-scheme: dark` set so native form controls match. A theme toggle is **out of scope for v1**.

### Backend stack

- **Node.js 20+** with **TypeScript**
- **Hono** as the HTTP framework (fast, modern, great TS DX)
- **better-sqlite3** for the database (synchronous, zero-config, ideal for a small app)
- **Drizzle ORM** for type-safe queries and migrations
- **jose** for JWT signing/verification
- **bcrypt** for password hashing
- **multer** (or Hono's built-in formData) for image uploads, stored to local `/uploads` directory
- Static file serving for uploaded images

---

## Data model

All coordinates are stored **normalized to [0, 1]** relative to the image's natural width/height — so the same data renders correctly at any display size or device rotation.

```sql
-- users
id            INTEGER PRIMARY KEY
email         TEXT UNIQUE NOT NULL
name          TEXT NOT NULL
password_hash TEXT NOT NULL
created_at    TIMESTAMP

-- walls
id            INTEGER PRIMARY KEY
owner_id      INTEGER NOT NULL → users.id
name          TEXT NOT NULL
image_path    TEXT NOT NULL          -- e.g. "/uploads/abc123.jpg"
image_width   INTEGER NOT NULL       -- natural pixel size
image_height  INTEGER NOT NULL
is_public     BOOLEAN DEFAULT FALSE
created_at    TIMESTAMP

-- routes
id           INTEGER PRIMARY KEY
wall_id      INTEGER NOT NULL → walls.id
created_by   INTEGER NOT NULL → users.id        -- the OWNER; only this user can edit
name         TEXT NOT NULL          -- e.g. "Yellow V3"
grade        TEXT                   -- e.g. "V3", "6B+"
color        TEXT                   -- hex e.g. "#FFD700"
notes        TEXT
is_public    BOOLEAN DEFAULT FALSE
copied_from  INTEGER NULL → routes.id  -- if this route was duplicated from another, its source id
created_at   TIMESTAMP

-- holds (circles on a route)
id          INTEGER PRIMARY KEY
route_id    INTEGER NOT NULL → routes.id (ON DELETE CASCADE)
type        TEXT NOT NULL          -- 'start' | 'middle' | 'top' | 'foot'
x_norm      REAL NOT NULL          -- 0..1, center x
y_norm      REAL NOT NULL          -- 0..1, center y
radius_norm REAL NOT NULL          -- 0..1, fraction of image min(width,height)
order_index INTEGER                -- optional ordering within route
```

**Hold types & default colors** (overlay rendering, not the route color):

| Type | Color | Convention |
|---|---|---|
| `start` | Green ring | One or two start holds |
| `middle` | White/route-color ring | Body of the route |
| `top` | Red ring | Single top hold (the finish) |
| `foot` | Yellow ring | Optional feet-only holds |

---

## API endpoints

All routes prefixed with `/api`. Auth via `Authorization: Bearer <jwt>` header.

```
POST   /auth/register             { email, name, password } → { token, user }
POST   /auth/login                { email, password }       → { token, user }
POST   /auth/logout
GET    /auth/me                                              → { user }

GET    /walls                     ?scope=mine|public|all     → Wall[]
POST   /walls                     multipart: name, image     → Wall
GET    /walls/:id                                            → Wall
PATCH  /walls/:id                 { name?, is_public? }      → Wall
DELETE /walls/:id

GET    /walls/:id/routes                                     → Route[]
POST   /walls/:id/routes          { name, grade, color, notes, holds[] } → Route
GET    /routes/:id                                           → Route { holds[], can_edit, copied_from }
PATCH  /routes/:id                { name?, grade?, color?, notes?, is_public?, holds? } → Route
DELETE /routes/:id
POST   /routes/:id/copy                                      → Route   (duplicates a public route into the caller's account)

GET    /uploads/:filename          (static file serve)
```

**Hold payload shape** (sent inside route create/update):

```ts
{ type: 'start'|'middle'|'top'|'foot', x_norm: number, y_norm: number, radius_norm: number, order_index?: number }[]
```

---

## Frontend screens (mobile-first)

| Path | Screen | Notes |
|---|---|---|
| `/login`, `/register` | Auth | Email + password |
| `/` | Home | Tabs: "My walls" / "Browse public". Card list with thumbnails. |
| `/walls/new` | Add wall | Image picker (camera + gallery via `<input type="file" accept="image/*" capture="environment">`), name field, public toggle |
| `/walls/:id` | Wall detail | Image preview at top, list of routes below, FAB "+ New route" |
| `/walls/:id/routes/new` | **Route editor** ← core screen | See UX below |
| `/walls/:id/routes/:routeId` | Route view | Same canvas, read-only by default with "Edit" button |
| `/profile` | Account | Logout, list of own routes |

### Route editor UX (the core screen)

Layout (portrait phone):

```
┌───────────────────────────┐
│ ← Back        Save  ⋮     │  top bar
├───────────────────────────┤
│                           │
│                           │
│   [wall image with        │  fills available height
│    SVG circle overlay]    │  pinch-zoom + pan
│                           │
│                           │
├───────────────────────────┤
│ Name | Grade | Color      │  collapsible meta panel
├───────────────────────────┤
│ ⊕Start ⊕Mid ⊕Top ⊕Foot ↶↷ │  tool bar (selected type highlighted)
└───────────────────────────┘
```

**Interactions** (use **Pointer Events** so mouse/touch/pen all work):

- Pick a hold type from the toolbar → it is now the "active type"
- **Tap on image** (empty area): drops a circle of default radius at the tap point, with the active type
- **Tap on existing circle**: selects it; handles appear (resize handle on the right edge, type chip floating above)
- **Drag selected circle**: repositions it
- **Pinch on selected circle, or drag the resize handle**: resizes
- **Tap selected circle's type chip**: cycles type / opens type picker
- **Long-press selected circle**: delete confirmation
- **Two-finger pinch on background**: zoom whole image (`react-zoom-pan-pinch`)
- **Two-finger drag**: pan
- Toolbar **undo/redo** maintains a stack of hold edits (add, move, resize, type-change, delete)

Validation on save: route must have at least 1 `start` and exactly 1 `top`. If the user tries to save without these, **don't block with an error dialog** — show an inline hint at the top of the toolbar ("Add a top hold to finish") and highlight the missing-type button. This is friendlier than a modal.

---

## Frontend conventions (non-negotiable)

- **No raw HTML elements in pages or feature components.** Pages and feature components must compose typed React components, never raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<a>`, `<img>`, `<dialog>`, `<form>`, or layout `<div>` with ad-hoc class lists.
- The only place raw HTML is allowed is **inside** the `src/components/ui/` primitives themselves (where the JSX wraps the underlying tag once).
- Each primitive lives in its own file under `src/components/ui/` and exports a strictly typed React component. shadcn/ui generates these for the standard set; build any additional ones (e.g. `<HoldChip>`, `<GradeBadge>`, `<ColorSwatch>`, `<ImagePicker>`, `<ZoomCanvas>`) the same way.
- **Required primitive set** (all dark-mode-styled, all with proper a11y, all tap-target ≥ 44 px where interactive):
  - Layout: `Screen`, `TopBar`, `BottomBar`, `Sheet`, `Card`, `Stack`, `Row`, `Divider`
  - Inputs: `Button`, `IconButton`, `TextField`, `TextArea`, `Select`, `Switch`, `Slider`, `Segmented`, `ColorSwatch`, `GradePicker`, `ImagePicker`
  - Feedback: `Toast`, `Banner`, `Spinner`, `EmptyState`, `ConfirmDialog`
  - Domain: `WallCard`, `RouteCard`, `HoldChip`, `HoldTypeToolbar`, `ZoomCanvas`, `RouteEditor`
- **Variants are props, not classnames at the call site.** Example: `<Button variant="primary" size="lg" />`, never `<button className="bg-accent rounded-xl ...">`.
- **Linting** — add an ESLint rule to the project that flags raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<a>`, `<img>`, `<form>`, `<dialog>` JSX outside of `src/components/ui/`. This makes the rule mechanical, not a code-review burden.
- **Icon usage** goes through `<Icon name="..." />` wrapping Lucide, not direct lucide-react imports in pages.
- **Asset access** goes through `<Image src=... />` (handles loading states, fallback, and image cache priority for PWA), not raw `<img>`.

This keeps the design system the single source of truth — restyling the app later means editing `components/ui/`, not touching pages.

---

## User-friendliness principles

These are non-negotiable guardrails for every screen and interaction. When a design decision is unclear during implementation, defer to these:

- **Tap targets ≥ 44×44 px.** Toolbar buttons, list items, and the resize handle on a selected hold all meet this minimum even when visual size is smaller (use invisible padding).
- **One primary action per screen.** A bottom sheet or a single bright accent button — never two competing CTAs.
- **Undo, never confirm.** Destructive actions (delete hold, delete route) execute immediately and surface an undo toast for ~5 s. The only modal confirmation in the app is "Delete wall?" because that cascades to all routes.
- **No empty empty-states.** Every empty list shows a clear next step ("No walls yet — take a photo of your first wall") with the action attached.
- **Image stays the hero.** Chrome shrinks/auto-hides while the user is interacting with the canvas. Top bar collapses on scroll/pinch; bottom toolbar stays but at reduced opacity until tapped.
- **Forgiving touch.** Tap-to-place tolerates a 6 px finger jitter before counting as a drag. Selecting a hold uses a hit area larger than the visible circle.
- **No spinners over 200 ms without explanation.** Long actions (image upload) show progress + cancel.
- **Hungarian or English?** v1 ships English copy. Strings live in a single `i18n.ts` map so a Hungarian translation can be dropped in later without touching components.

---

## PWA / offline behavior

- `vite-plugin-pwa` with `registerType: 'autoUpdate'`
- App shell (HTML/JS/CSS) is precached
- Wall images are cached at runtime via Workbox `CacheFirst` strategy with a max-age and entry cap
- Route data: `NetworkFirst` with fallback to IndexedDB cache
- Manifest with icon set, `display: standalone`, theme color, and proper iOS meta tags so it installs cleanly from Safari

---

## Project layout

A working name is used below — `routesetter`. The two services live as **siblings** under `D:/REACT/`, fully independent of any existing project in that directory.

```
D:/REACT/
└── routesetter/                  ← NEW (standalone product)
    ├── frontend/
    │   ├── src/
    │   │   ├── api/              (typed fetch wrappers + TanStack Query hooks)
    │   │   ├── components/
    │   │   │   ├── RouteEditor/  (canvas, toolbar, hold rendering)
    │   │   │   ├── ui/           (shadcn primitives)
    │   │   │   ├── WallCard.tsx
    │   │   │   └── ...
    │   │   ├── pages/
    │   │   ├── store/            (zustand stores)
    │   │   ├── styles/           (tailwind, design tokens)
    │   │   ├── types/
    │   │   └── App.tsx
    │   ├── public/
    │   ├── vite.config.ts        (with vite-plugin-pwa)
    │   └── package.json
    └── backend/
        ├── src/
        │   ├── routes/           (auth, walls, routes)
        │   ├── db/               (drizzle schema + migrations)
        │   ├── middleware/       (auth)
        │   └── index.ts          (Hono app entrypoint)
        ├── uploads/              (gitignored, served statically)
        ├── data.db               (gitignored)
        └── package.json
```

---

## Implementation milestones

Suggested order to ship value early and de-risk the hardest part (the editor) first.

1. **Backend skeleton** — Hono + Drizzle, users + JWT auth, walls CRUD with image upload, routes CRUD with holds. Smoke-test with `curl`.
2. **Frontend skeleton** — Vite + Tailwind + Router, auth screens, walls list, wall create with camera/gallery picker.
3. **Route editor (core)** — image render with `react-zoom-pan-pinch`, SVG overlay, tap-to-add circle, drag-to-move, resize handle, type toolbar, undo/redo, save.
4. **Route view + list on wall page** — read-only render of holds.
5. **Sharing** — `is_public` toggles, public browse tab on home.
6. **PWA** — manifest, service worker, runtime image caching, "Add to Home Screen" prompt.
7. **Polish** — Framer Motion transitions, empty states, error handling, mobile touch tuning.

---

## Verification (end-to-end test the user can run)

After implementation, the user should be able to:

1. Start backend: `cd routesetter/backend && npm run dev` (port 4000)
2. Start frontend: `cd routesetter/frontend && npm run dev` (port 5173)
3. On the **phone**, visit `http://<dev-machine-ip>:5173` over LAN
4. Register → log in → "Add wall" → take a photo with the rear camera → name it → save
5. Open the wall → "+ New route" → tap "Start", tap a hold; tap "Middle", tap several holds; tap "Top", tap one hold; set name "Test V2", grade, color → Save
6. Reopen the route — circles render in the same positions even after pinch-zoom and rotation
7. Toggle the route to public, log in as a second user, see it under "Browse public"
8. Use Chrome's "Add to Home Screen" → reopen from home screen → confirm offline cache works (airplane mode → previously viewed wall + route still loads)

---

## Image pipeline (locked)

Every wall image goes through the same backend pipeline on upload, using **`sharp`**:

1. **Read EXIF** orientation, then physically rotate the pixel data to match (`sharp().rotate()` honors EXIF by default).
2. **Strip all metadata** (EXIF, GPS, etc.) — privacy + smaller files + no orientation surprises later.
3. **Resize** so the long edge is at most **2048 px**, preserving aspect ratio. Bouldering walls don't need more resolution than that for hold marking, and it caps storage/bandwidth.
4. **Re-encode** as JPEG quality 82 (good visual quality, ~70% smaller than original phone photo) or WebP quality 80 if `Accept` allows.
5. **Record** the post-processed `image_width` and `image_height` in the `walls` row, so the frontend can use them for normalization without re-reading the file.

The frontend can do an optional client-side downscale before upload (using `<canvas>`) to save mobile data, but the server is the **authoritative** processor — it never trusts client-supplied dimensions.

---

## Auth security (locked)

- **Password hashing**: bcrypt, cost factor 12.
- **Token**: JWT, signed HS256, 30-day expiry. Stored in `localStorage` for v1 (acceptable for a single-purpose app; document the trade-off and revisit if XSS surface grows).
- **Rate limiting** on `/auth/*`:
  - `POST /auth/login` — max **5 failed attempts per IP per 15 minutes** → 429.
  - `POST /auth/register` — max **3 per IP per minute** → 429.
  - Successful logins do not count against the failed-attempts budget.
  - Implementation: `hono-rate-limiter` (or equivalent) with an in-memory store. SQLite-backed store can be swapped in if the app moves to multiple processes.
- Generic error messages on login failure ("Email or password is incorrect") — never disclose which of the two was wrong, to prevent account enumeration.
- HTTPS-only in production (set the cookie/JWT transport accordingly).

---

## Hold defaults & color tag picker (locked)

- **Default circle radius** when a hold is placed: **4% of `min(image_width, image_height)`**, clamped to a minimum of 16 px on screen so it remains tappable on small zoom levels. The user can resize via the handle.
- **Color tag picker**: a fixed **`<ColorSwatch>` palette** of 8 colors corresponding to common gym tape/tag conventions. No free color picker, no hex input.

  | Color | Hex | Typical gym meaning |
  |---|---|---|
  | Yellow | `#FFD23F` | Beginner |
  | Green | `#3DDC97` | Easy |
  | Blue | `#3FA9FF` | Intermediate |
  | Red | `#FF5C5C` | Hard |
  | Black | `#1A1A1A` | Project / hardest |
  | White | `#F2F2F2` | Warm-up / shared |
  | Orange | `#FF9747` | Gym-specific |
  | Purple | `#A975FF` | Gym-specific |

  Stored as the hex string in `routes.color`. The picker UI is one row of 8 swatches; selecting one is a single tap.

---

## Ownership & editing (locked)

The rule is simple and uniform: **a user can only edit / delete content they own.**

- A route can only be modified or deleted by the user whose id matches `routes.created_by`.
- A wall can only be modified or deleted by the user whose id matches `walls.owner_id`.
- The backend enforces this on every `PATCH` and `DELETE` — never trusts the frontend.
- Unauthorized attempts return `403 Forbidden`.
- The `GET /routes/:id` response includes a computed `can_edit: boolean` so the frontend can hide/show the Edit button without a second round-trip.

### Editing your own routes

After creating a route, the user can come back later and edit anything about it: name, grade, color, notes, public/private, and the holds themselves.

- The route view screen (`/walls/:id/routes/:routeId`) shows an **Edit** button in the top bar when `can_edit === true`.
- Tapping Edit re-opens the same `<RouteEditor>` used during creation, **pre-loaded with the existing holds**. All editor interactions (add, move, resize, type-change, delete, undo/redo) work on existing holds the same way they do on new ones.
- Saving issues `PATCH /routes/:id` with the full holds array (the simplest correct semantics — replace the set, not diff it). Backend wraps the `DELETE FROM holds WHERE route_id=?` + `INSERT INTO holds ...` in a transaction.
- Metadata-only edits (name, grade, color, notes, is_public) can be done from the route view via a `<MetadataSheet>` without entering the full editor.

### Copy route (locked)

Lets a user duplicate any **public** route — created by anyone — into their own account, where they can then freely edit it.

**Where it appears in the UI:**
- On any route view screen where `can_edit === false` AND `route.is_public === true`, a `<Button>Copy to my routes</Button>` appears in the top bar (or a "⋯" menu).
- Available equally on routes attached to walls owned by other users — the copy lands on the *same* wall (i.e. wall ownership is unchanged; only the route is duplicated). This way a copied route stays anchored to its original wall photo.

**Backend (`POST /routes/:id/copy`):**
- Verify the source route is `is_public === true` OR `created_by === current_user`. Otherwise `403`.
- Insert a new row into `routes`:
  - `wall_id` = source `wall_id` (same wall — coordinates stay valid)
  - `created_by` = current user
  - `name` = source name + ` (copy)`
  - `grade`, `color`, `notes` = copied verbatim
  - `is_public` = `false` (a copy starts private)
  - `copied_from` = source route id
- Insert all `holds` rows for the new route, copied verbatim from the source (same `x_norm`, `y_norm`, `radius_norm`, `type`, `order_index`).
- All in a single transaction. Return the new route.

**Frontend after copy:**
- Show toast: *"Copied to your routes."* with an "Open" action that navigates to the new route's edit screen, so the user can start tweaking immediately.
- The copy is now fully owned by the user — full edit/delete/share permissions apply.

**Attribution:**
- The route view screen for a copy shows a small line under the title: *"Copied from @originalUser"* (looked up via `copied_from → routes.created_by → users.name`). Purely informational; doesn't grant the original creator any rights over the copy.
- If the source route is later deleted, the copy survives but the attribution line falls back to *"Copied from a deleted route"* (do not cascade-delete).

**Boundaries:**
- You can copy a route as many times as you like, including copying your own private route (handy as a "Save as" / "Duplicate" feature).
- You cannot copy a private route you don't own.
- Copy chains aren't tracked beyond one level — `copied_from` points only to the immediate source.

---

## Wall image rotation (locked)

Users can rotate a wall image after upload — useful when a desktop-uploaded photo lands sideways, or when the user wants a different orientation for the climbing perspective.

**API:**
```
POST /walls/:id/rotate   { direction: 'cw' | 'ccw' }   → Wall (updated)
```

**Backend behavior:**
- Loads the stored image, applies `sharp().rotate(90)` (cw) or `sharp().rotate(-90)` (ccw), re-encodes through the same pipeline used on upload, overwrites the file.
- Updates `image_width` / `image_height` in the `walls` row (they swap).
- **Hold coordinates of all routes on this wall must rotate too**, since they are normalized relative to the image. For each hold:
  - `cw`: `(x, y) → (1 - y, x)`
  - `ccw`: `(x, y) → (y, 1 - x)`
- Done in a single SQL transaction so a partial failure can't leave routes misaligned.

**Frontend:**
- On the wall detail screen, a `<RotateButton>` in the top bar with two options (cw / ccw). On tap: optimistic rotation in the UI, `POST /rotate`, on failure roll back and show a toast.
- Disabled while any route on the wall is being edited unsaved.

---

## Delete my account (locked)

GDPR-friendly account deletion. Available from `/profile` as a destructive action.

**API:**
```
DELETE /auth/me            (no body — uses the bearer token)   → 204
```

**Backend behavior:**
- Verifies the bearer token, identifies the user.
- Inside a single transaction:
  1. Delete all `holds` belonging to all `routes` created by the user.
  2. Delete all `routes` created by the user (cascades from `holds` for safety).
  3. Delete all `walls` owned by the user — for each wall, **also delete the image file from `/uploads/`** (don't leak orphan files on disk).
  4. Delete the `users` row.
  5. Invalidate any other active tokens for that user (token blocklist or short JWT expiry — for v1, just rely on the user row being gone, which makes `GET /auth/me` 401).
- Note: when a user deletes their account, **public routes/walls they created are deleted too**. This is the simplest, most private behavior. If keeping shared content alive becomes important later, add a "anonymize and keep public" option — but v1 hard-deletes everything.

**Frontend:**
- `/profile` shows a `<DangerZone>` card at the bottom with a `<Button variant="danger">Delete my account</Button>`.
- Tapping opens a `<ConfirmDialog>` (this is one of the rare cases where a confirm modal is appropriate, since the action is irreversible and not undoable). The dialog requires the user to type their email address to enable the confirm button — friction proportional to consequence.
- On confirmation: call `DELETE /auth/me`, clear local token + IndexedDB caches, redirect to `/login` with a banner "Your account and all data have been deleted."
- Display a one-line privacy note above the button: *"This permanently deletes your account, walls, routes, and uploaded images. This cannot be undone."*
