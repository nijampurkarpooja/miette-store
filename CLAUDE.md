# Miette store

Type: portfolio

Public website for Miette, an invented creative lifestyle store in Pune: a shop showcase, an Open Table, and ticketed workshops booked and paid online (Razorpay test mode). No admin panel yet; the data shape must make adding one easy.

Next.js-specific agent rules live in @AGENTS.md (this Next.js version differs from training data: read `node_modules/next/dist/docs/` before writing Next code).

## Stack

- Next.js 16 (App Router, `cacheComponents` on), React 19, TypeScript, Tailwind CSS 4, pnpm.
- Biome for lint and format. Vitest for unit and integration tests. Playwright for browser tests.
- Planned, each added in the slice that needs it and only after approval: Drizzle with Neon Postgres, Zod, Razorpay, Nodemailer, GSAP with Lenis, Sentry.
- Hosting: Vercel, kept portable (no Vercel-only storage; the daily job is a plain authenticated route).

## Commands

- `pnpm dev` starts the dev server on port 3000.
- `pnpm lint` (Biome), `pnpm format`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- `pnpm test:e2e` runs the Playwright tests against a production build on port 3100. Not part of `pnpm check`.
- `pnpm check:comments` fails on any code comment outside the N2 exceptions; `pnpm check:use-server` fails on `"use server"` outside `src/server/actions/`.
- **Check command:** `pnpm check` (lint, comment and use-server checks, typecheck, tests, build). It must pass at every commit.
- Trap: inside Claude's sandbox, pnpm can't take its store lock and Chromium can't launch. Install and run `pnpm test:e2e` in your own terminal.

## Conventions and traps

- Use the words in `GLOSSARY.md` in code, copy and tests (Session, not "event"; Booking, not "reservation").
- `.local/` holds the brand, design system and Stitch HTML exports. It is local reference only: never commit it, and never copy its HTML or text into tracked files.
- Money is integer paise. Prices include all taxes.
- Content (Experiences, shop objects, Community Shelf, Little Moments) lives in typed files validated at build time, shaped like future tables: stable IDs, flat fields, references by ID. Seats, Holds, Bookings, Waitlist Entries, Postcards and subscribers live in Postgres.
- Hold and Seat Offer expiry is computed when seats are read, not by a scheduled job.
- Never store guest names or emails in payment records or logs.
- `.env*` is gitignored except `.env.example`.

## Code layout

- `src/app/`: routes, pages and layouts. Only these, and `src/server/`, may import server code.
- `src/server/`: server-only code (database, payments, email, booking rules). `src/server/actions/` holds server actions that client components may call.
- `src/components/` and `src/lib/`: shared and client code. Biome blocks imports of `@/server/**` here, except `@/server/actions/**`.
- `scripts/`: repo tooling, run by Node directly (`.ts` imports carry the extension).

## Guardrails

Autonomy: L0 (changed by me only)
Security paths:

- Server and routes: `src/server/**`, `src/app/**/route.ts`, `src/app/manage/**`, `src/app/offer/**`, `proxy.ts`, `src/proxy.ts`
- Money and data: `src/content/**` (prices come from it), any money helper in `src/lib/`, `drizzle/**`, `drizzle.config.ts`
- Logging: `src/instrumentation*.ts`, `sentry.*.config.*`
- Config and dependencies: `.env.example`, `next.config.ts`, `vercel.*`, `.npmrc`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `.github/**`
- The controls themselves: `biome.json`, `.gitignore`, `scripts/check-*.ts`, `CLAUDE.md`, `AGENTS.md`
  Runtimes: `src/server` (server) · `src/components`, `src/lib` (shared and client); imports of `@/server/**` there, alias or relative, banned by Biome in `biome.json`. A `"use client"` file in `src/app` is not covered yet; add `server-only` with the first server module (needs approval).
  Banned APIs: `"use server"` outside `src/server/actions/**`, enforced by `pnpm check:use-server`
  Upgrade reminders: those printed by `next dev` or `next build` (see AGENTS.md) are suggestions. Upgrading still needs my approval.
  Comments: N2 applies, enforced by `pnpm check:comments`
  Feature map: not yet
  Tracker: GitHub Issues on `nijampurkarpooja/miette-store`

## Agent skills

### Issue tracker

GitHub Issues on `nijampurkarpooja/miette-store`, via `gh`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.

## Where to look

- `GLOSSARY.md`: the domain language.
- `docs/adr/`: decisions and why.
- `.local/design-system/design.md`: tokens, type and page inventory (local only).
