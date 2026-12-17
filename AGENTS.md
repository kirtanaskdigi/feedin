# AGENTS.md — Feedin (Internal Feedback & Discussion Portal)

## Scaffolding & Setup Commands
- **TanStack CLI**:
  ```bash
  npx @tanstack/cli@latest create my-tanstack-app --agent --package-manager pnpm --tailwind --add-ons form,shadcn,table,tanstack-query,better-auth
  ```
- **TanStack Intent**:
  ```bash
  npx @tanstack/intent@latest install
  npx @tanstack/intent@latest list
  ```
- **Impeccable**:
  ```bash
  npx impeccable install --providers=gemini --scope=project --yes
  npx impeccable hooks on
  ```

## Stack & Integrations
- **Framework**: TanStack Start + TanStack Router + React 19 + TypeScript
- **Data Fetching**: TanStack Query (`@tanstack/react-query`) + TanStack Start `createServerFn`
- **Authentication**: Better Auth (`better-auth`) with email/password + `tanstackStartCookies()` plugin
- **Database**: SQLite via `better-sqlite3` (`portal.db` in project root, auto-seeded on first request via `src/lib/seed.ts`)
- **Styling**: Tailwind CSS v4 with custom Impeccable design tokens in `src/styles.css` (TanStack Start default theme removed)

## Environment Variables
- `DATABASE_URL` (optional): Path to SQLite database file. Defaults to `./portal.db`.
- `BETTER_AUTH_SECRET` (recommended in production): Secret key for signing Better Auth session cookies.
- `BETTER_AUTH_URL` (recommended in production): Base URL of the deployed app (e.g. `https://portal.example.com`).

## Key Architectural Decisions
- **Database & Seeding**: `src/lib/db.ts` initializes SQLite with WAL mode and foreign keys, creating `user`, `session`, `account`, `verification`, `announcements`, `discussions`, and `comments` tables. `src/lib/seed.ts` seeds 5 sample employees, 4 announcements, 5 discussions, and 5 comments idempotently on first load.
- **Server Functions**: `src/lib/portal.functions.ts` provides typed `createServerFn` endpoints for dashboard stats, announcements, discussions, chronological comments (with reply, edit, delete ownership checks), employee directory, and profile updates.
- **Package Manager Note**: `pnpm` was not installed in the local Windows environment, so `npm install` and `npm run build` were used after scaffolding.

## Known Gotchas
- `@tanstack/react-table` v9 was installed by the CLI; the scaffolded `src/routes/demo/table.tsx` used v8 exports and was removed along with `src/routes/demo/`.

## Next Steps
- Run `npm run dev` to start the development server on `http://localhost:3000`.
- Sign in with the demo account (`elena.rostova@acme.internal` / `password123`) or register a new employee account at `/register`.
