# Piwork Vue frontend

This is the Vue 3 SPA being migrated alongside the existing Next.js application.

## Requirements
- Node.js 22+
- pnpm 10+

## Current migration coverage

The current Vue app includes the login flow, chat text streaming, history/model selection, initial active-run reconnect, project basics, document-library upload/folders, skills listing, scheduled-task controls, and a first admin resource shell. It is not yet feature-equivalent to the React application. See the repository-root `MIGRATION_PLAN.md` for the parity checklist.

## Current migration coverage

The Vue SPA currently includes login and registration, desktop authorization, account settings, chat history/search, model selection, streamed chat, file attachments, basic tool approvals, reasoning/source rendering, message feedback/edit/regenerate, chat share/fork, project and document-library workflows, Skills catalog, scheduled-task controls, and an initial admin workspace.

This is not yet feature parity with the React application. Some admin pages are read-only or have only basic create/update controls; rich artifacts, cursor-based resume, collaboration presence, complete settings and E2E verification remain outstanding. See the repository-root `MIGRATION_PLAN.md`.

## Run locally

Terminal 1 — start the existing Next.js API/backend from the repository root:

```bash
pnpm dev
```

Terminal 2 — install and start the Vue app:

```bash
cd web-vue
pnpm install
pnpm dev
```

Open http://localhost:5173. Vite proxies `/api/**` to http://localhost:3000 by default. Set `PIWORK_API_ORIGIN` in a Vite env file if the backend runs elsewhere.

## Build

```bash
pnpm build
pnpm preview
```

## Important

- The existing Next.js app remains the backend host, including NextAuth, API routes, server actions, database access and Pi Agent runtime.
- This Vue app is a migration scaffold, not feature parity yet.
- Do not import server-only modules or Pi SDK packages into `src/**`.
- Production deployment must route `/api/**` to the Next.js backend and serve the Vite output as static files. Configure same-origin cookies and HTTPS; do not expose backend secrets through Vite env variables.
