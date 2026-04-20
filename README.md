// ---------------------------------------------------------------------
// <copyright file="README.md" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

# NextFlow

NextFlow is a production-grade visual AI workflow builder built with Next.js App Router and strict TypeScript.

## Stack Progress

- Phase 1: Project Setup & Architecture - completed
- Phase 2: Authentication (Clerk) - completed
- Phase 3: Database & Prisma - completed (schema/client/migration artifact)

## Scripts

- `npm run dev`
- `npm run build`
- `npm run vercel-build` (Vercel deploy: generate Prisma + run migrations + build)
- `npm run start`
- `npm run lint`
- `npm run lint:fix`
- `npm run format`
- `npm run format:check`
- `npm run typecheck`
- `npm run db:generate`
- `npm run db:migrate`
- `npm run db:studio`

## Database Setup (Neon + Prisma)

1. Copy `.env.example` to `.env.local`.
2. Set:
   - `DATABASE_URL`: pooled Neon connection string.
   - `DIRECT_URL`: direct Neon connection string (used for migrations).
3. Run:
   - `npm run db:generate`
   - `npm run db:migrate -- --name init_phase_3`

## Project Tracking

See `PROJECT_STATUS.md` for the current phase state.

## Deploying to Vercel (Production)

### 1) Set Environment Variables (Vercel Project Settings)

- **Database**
  - `DATABASE_URL` (required at runtime and build time for migrations)
- **Clerk**
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
- **Trigger.dev (API trigger endpoint)**
  - `TRIGGER_SECRET_KEY`

### 2) Prisma migrations on deploy

This repo includes a `vercel-build` script that Vercel will automatically use if present. It runs:

- `prisma generate`
- `prisma migrate deploy`
- `next build`

So production schema changes are applied during deployment (requires a valid `DATABASE_URL`).

### 3) Trigger.dev tasks

Trigger.dev runs separately from Vercel. Ensure your Trigger.dev project is configured and has required env vars (e.g. `GEMINI_API_KEY`) in Trigger.dev.
