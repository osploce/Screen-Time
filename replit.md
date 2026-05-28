# Ekransko Vrijeme

Aplikacija za upravljanje vremenom na mobitelu za djecu — roditelji nagrađuju ili kažnjavaju djecu minutama ekranskog vremena.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — pokretanje API servera (port 8080)
- `pnpm --filter @workspace/screen-time run dev` — pokretanje frontenda (port 21190)
- `pnpm run typecheck` — provjera tipova za sve pakete
- `pnpm run build` — typecheck + build
- `pnpm --filter @workspace/api-spec run codegen` — regeneracija API hookova i Zod shema
- `pnpm --filter @workspace/db run push` — primjena promjena sheme na DB (samo dev)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui (artifact: `screen-time`, path: `/`)
- API: Express 5 (artifact: `api-server`, path: `/api`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- OpenAPI spec: `lib/api-spec/openapi.yaml`
- DB schema: `lib/db/src/schema/` (children.ts, tasks.ts, entries.ts)
- API routes: `artifacts/api-server/src/routes/` (children.ts, tasks.ts, entries.ts, summary.ts)
- Frontend pages: `artifacts/screen-time/src/pages/`
- Generated hooks: `lib/api-client-react/src/generated/`
- Generated Zod schemas: `lib/api-zod/src/generated/`

## Architecture decisions

- Contract-first API: OpenAPI spec gates codegen which gates the frontend
- Entries store the actual minutes at write time (copied from the task), so changing a task later doesn't retroactively affect history
- Summary endpoint aggregates all balances server-side for dashboard efficiency
- `@tanstack/react-query` is deduplicated in Vite config to prevent duplicate instance error (the api-client-react lib also depends on it)

## Product

- Roditelji postavljaju zadatke (nagrade) i kazne s brojem minuta
- Kliknuti na nagradu/kaznu za dijete odmah mijenja saldo
- Svako dijete ima vlastiti saldo i povijest promjena
- Sve promjena vidljive u History logu s filtrom po djetetu

## User preferences

- App name: "Ekransko Vrijeme" (Croatian)
- UI language: English (variable content in Croatian)

## Gotchas

- `History` is a global browser API — never use it as an unimported JSX element (import it from lucide-react)
- After schema changes, run `pnpm run typecheck:libs` before `pnpm --filter @workspace/api-server run typecheck`
- `pnpm --filter @workspace/db run push` must be run before starting the server after schema changes

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
