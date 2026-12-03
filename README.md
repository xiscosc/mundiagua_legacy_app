# Mundiagua – Datos antiguos

Read-only backoffice for the legacy Mundiagua data: customers, interventions,
ATH/Idegis/Zodiac repairs, quotes, repair quotes and engine repairs.

A single Cloudflare Worker (Hono + server-rendered JSX + Tailwind) reading from a D1 database.

```
src/index.tsx          routes
src/search.ts          search
src/views/             pages and components
src/types.ts           document shapes (shared with the build script)
src/styles.css         Tailwind input (compiled to public/styles.css)
scripts/build-db.ts    Postgres dump -> D1 SQL
```

## Data

`scripts/build-db.ts` converts a Postgres dump into one JSON document per record
plus a trigram full-text index, and writes two SQL files for D1. Requires Node ≥ 22.18.

```sh
pnpm install
pnpm db:build /path/to/dump.sql      # build/1-docs.sql + build/2-search.sql
```

`build/` contains customer data and is git-ignored.

Create the database once and put its id in `wrangler.jsonc`:

```sh
npx wrangler d1 create mundiagua-legacy --jurisdiction eu
pnpm db:load:remote
```

The import writes ~60k rows (~200 MB), within the D1 free plan. If the second file
ever hits the daily write limit, run it again the next day:
`npx wrangler d1 execute DB --remote --file build/2-search.sql`.

## Development

```sh
pnpm db:load:local
pnpm dev               # http://localhost:8787
pnpm check
```

## Deploy

```sh
pnpm deploy
```
