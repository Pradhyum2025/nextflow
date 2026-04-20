# NextFlow Project Status

## Current Phase

- **Completed:** Phases 1–13 (all implementation phases before deployment)
- **Not Started:** Phase 14 - Deployment (per request: deployment excluded)

## Completed (summary)

- **Phase 1–5:** Next.js foundation, Clerk auth, Prisma + Neon-ready schema, 3-panel UI, React Flow canvas.
- **Phase 6:** Six typed custom nodes (text, uploads, LLM, crop, extract) with handles and Zustand-backed editors.
- **Phase 7:** Port-based connection rules, invalid link rejection, single connection per target handle (LLM multi-handle).
- **Phase 8:** DAG engine (`detectCycle`, `topologicalLevels`) for ordered / parallel-by-level execution inside Trigger orchestrator.
- **Phase 9:** Trigger.dev tasks: `gemini-llm`, `crop-image` (Sharp), `extract-frame` (stub + FFmpeg path documented), `orchestrate-workflow` orchestrator; Next.js API triggers runs via `tasks.trigger`.
- **Phase 10:** `ExecutionHistory` persisted; executions API; live history panel with expandable JSON (graph + results).
- **Phase 11:** Loading / error banners on dashboard shell; `animate-pulse` on running nodes; graceful API/trigger failure handling.
- **Phase 12:** Workflow `graphData` JSON persistence; PATCH save; GET export JSON; POST import; list/create workflows API.
- **Phase 13:** “Load sample” builds the specified multi-branch demo graph (image→crop→LLM, video→extract→merge LLM).

## Doing Now

- Nothing in progress. Optional next: **Phase 14** (Vercel + env hardening) when you want deployment.

## Pending

- **Phase 14:** Deployment only (explicitly out of scope for this delivery).

## Operational notes

- Run Next.js: `npm run dev`
- Run Trigger.dev worker locally: `npm run trigger:dev` (requires `TRIGGER_SECRET_KEY` and `TRIGGER_PROJECT_REF` from Trigger.dev dashboard).
- Apply DB migrations against Neon when `DATABASE_URL` / `DIRECT_URL` are set: `npm run db:migrate`
