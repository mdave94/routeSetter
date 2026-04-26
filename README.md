# Routesetter

Bouldering route-setting PWA. Take a photo of a wall, mark holds with circles, share routes.

The complete specification lives in [`SPEC.md`](./SPEC.md).

## Quick start

Two services. Run each in its own terminal.

### Backend (port 4000)

```bash
cd backend
npm install
cp .env.example .env   # edit JWT_SECRET in production
npm run dev
```

### Frontend (port 5174)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5174` in a browser. On a phone in the same Wi-Fi: `http://<your-machine-ip>:5174`.

## Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind v4, React Router v7, TanStack Query, Zustand, Framer Motion, Lucide, vite-plugin-pwa
- **Backend**: Node.js, TypeScript, Hono, Drizzle ORM, libSQL (SQLite), Sharp, Zod, jose (JWT), bcryptjs, hono-rate-limiter

## Layout

```
routesetter/
├── SPEC.md             ← full specification
├── README.md
├── backend/
│   ├── src/
│   │   ├── db/         drizzle schema + migrations
│   │   ├── lib/        env, auth, image pipeline
│   │   ├── middleware/ requireAuth
│   │   ├── routes/     auth, walls, routes
│   │   └── index.ts    hono app + serve
│   └── uploads/        wall images (gitignored)
└── frontend/
    └── src/
        ├── api/         fetch client + tanstack-query hooks
        ├── components/
        │   ├── ui/      typed UI primitives — no raw HTML in pages
        │   └── RouteEditor/
        ├── pages/       Login, Register, Home, WallNew, WallDetail, RouteView, RouteEditor, Profile
        ├── store/       zustand auth store
        ├── styles/      tailwind + design tokens (dark-first)
        └── types/       shared TS types
```

## What's implemented

- Auth: register, login, JWT, rate-limited endpoints, delete-my-account flow
- Walls: list (mine/public), upload (with `sharp` EXIF-rotate + resize + strip metadata), view, rotate (cw/ccw with hold coordinate transform), delete
- Routes: list per wall, create with holds (start/middle/top/foot), view, edit, delete, copy from public
- Route editor: SVG overlay on image, tap-to-place circles, drag, resize handle, type toolbar, undo/redo, validation (≥1 start, exactly 1 top), metadata sheet (name, grade, color tag, notes, public toggle)
- PWA: manifest, runtime caching for `/uploads/*` and `/api/*`
- Dark mode by default

## Smoke test

1. `npm run dev` in both `backend` and `frontend`.
2. Open `http://localhost:5174` → register a new user.
3. "Add wall" → choose any photo from the gallery → name → save.
4. Open the wall → "New route" → tap "Start" then tap a hold; tap "Hold" then tap a few more; tap "Top" then tap one → name "Test V2" → Save.
5. Reopen the route — circles render in the right place.
