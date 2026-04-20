# NextFlow Project Architecture

## Layers

- `src/app`: Route-level UI and layouts.
- `src/components`: Reusable presentational components (`layout`, `ui`).
- `src/features`: Domain modules (workflows, executions, etc.).
- `src/lib`: Shared utilities and integration adapters (`env`, `utils`).
- `src/types`: Global strict TypeScript contracts.

## Principles

- Strict typing from day one (`strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`).
- Feature-oriented boundaries to support incremental phase implementation.
- App Router-first structure for scalable server/client composition.
- Infrastructure integrations isolated in `src/lib` and `src/features` to avoid tight coupling.
