# ENS Social Network

Look up any ENS name, see their onchain profile, and map out friend connections in a graph.

## What it does

**Step 1: Profile lookup.** Type an ENS name (e.g. `vitalik.eth`) and the app resolves it on-chain via the ENS Registry contracts. You get their avatar, bio, socials, website, and ETH address — all pulled straight from the resolver, no third-party API.

**Step 2: Network graph.** Paste a list of ENS name pairs (comma-separated, one per line) and hit Visualize. A force-directed graph renders with avatars on the nodes. Click any node to jump to their profile.

**Step 3: Persistent edges.** Friend relationships are stored in PostgreSQL through a Django REST API. You can add edges from the graph UI and delete them by clicking on a link. DB-backed edges show up in green; manually entered ones are grey.

## Running locally

### Frontend

```
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:3000`. Works out of the box with a public RPC, but resolution is faster with an Alchemy key:

```
# frontend/.env.local
PUBLIC_ALCHEMY_API_KEY=your_key_here
```

### Backend

```
cd backend
python -m venv ../backend_env
source ../backend_env/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 8000
```

By default it uses SQLite. For Postgres, set `DATABASE_URL`:

```
DATABASE_URL=postgres://user:pass@host:5432/dbname python manage.py runserver 8000
```

The frontend talks to `http://localhost:8000` by default. Override with `PUBLIC_API_URL` in your `.env.local` if the backend is elsewhere.

## Stack

| Layer | Tech | Why |
|-------|------|-----|
| Frontend | React 19 + Rsbuild + Tailwind v4 | Rsbuild is stupid fast for dev, Tailwind v4 has native CSS |
| ENS | viem | Direct contract reads, first-class ENS support, smaller than ethers |
| Graph | force-graph | Canvas-based, handles custom node rendering cleanly |
| Backend | Django + DRF | Quick to scaffold, solid ORM, easy REST endpoints |
| DB | PostgreSQL (SQLite for dev) | Railway gives you a managed Postgres in one click |

## API

```
GET    /api/edges/              — list all edges (paginated, ?ens_name= filter)
POST   /api/edges/              — create edge { "ens_name_1": "...", "ens_name_2": "..." }
DELETE /api/edges/{id}/         — delete edge
```

Pairs are stored in sorted order (`nick.eth` < `vitalik.eth`) so duplicates and reversed pairs are caught by a unique constraint.

## Deploying

**Frontend → Vercel.** Push to GitHub, import in Vercel, set `PUBLIC_ALCHEMY_API_KEY` and `PUBLIC_API_URL` as env vars. Build command is `npm run build`, output dir is `dist`.

**Backend → Railway.** Add a Postgres plugin, set `DATABASE_URL` (Railway does this automatically), `DJANGO_SECRET_KEY`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `DEBUG=False`. The Procfile handles migrations on deploy.

## Project structure

```
frontend/
  src/
    lib/ens.ts          — viem client, ENS resolution, IPFS gateway
    lib/api.ts          — fetch/create/delete edges
    pages/HomePage.tsx   — search bar
    pages/ProfilePage.tsx — ENS profile display
    pages/GraphPage.tsx  — graph input + force-graph visualization
    components/          — layout, error boundary

backend/
  relationships/
    models.py           — FriendRelationship model
    serializers.py      — DRF serializer with validation
    views.py            — ViewSet (list, create, delete)
    urls.py             — /api/edges/ router
  backend/
    settings.py         — CORS, DRF, database config
```

## Notes

- Avatars that come back as `ipfs://` URIs get rewritten to Cloudflare's IPFS gateway before rendering.
- Text records are fetched with `Promise.allSettled` so a broken record on one field doesn't tank the whole profile.
- The graph uses custom canvas rendering — nodes show the ENS avatar if available, otherwise a gradient circle with the first letter.
- Rate limiting is on (100 req/min anonymous) in production. CORS is locked to the Vercel domain.
