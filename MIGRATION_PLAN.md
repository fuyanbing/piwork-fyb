# Vue 3 migration plan

This fork migrates the browser UI from Next.js/React to Vue 3 incrementally. The existing Next.js application remains the backend/API host during the transition.

## Boundaries
- Keep Pi Agent SDK, RunManager, runtime backends, sandbox providers, MCP, model plugins, scheduler, Drizzle schema/queries, and authorization on the server.
- Vue communicates through HTTP APIs and streamed responses only. It must not import server modules or Pi SDK packages.
- Preserve RuntimeEvent and chat stream semantics: replay cursors, tool approval, reasoning, artifacts, and fail-closed sandbox routing.
- Do not weaken authentication, model authorization, quotas, file ownership checks, or role permissions.
- Keep the React UI available until equivalent Vue routes pass parity tests.

## Target layout
- web-vue/: Vue 3 + TypeScript + Vite SPA, Pinia state, Vue Router.
- Existing app/**/api: temporary backend/API host (Next.js).
- Existing lib/ai, lib/runtime, lib/db, lib/mcp, lib/scheduler: server-only domain and execution layers.

In development, Vite proxies /api to Next.js. In production, deploy the Vite build as static assets and reverse-proxy /api/** to the Next.js service. Never expose server secrets to the browser.

## Sequence
1. Foundation: Vue app, router, Pinia session store, API boundary, local proxy.
2. Authentication: NextAuth session, credentials sign-in/out, protected navigation, role-aware navigation.
3. Chat vertical slice: history, composer, attachments, POST streaming, GET resume/cursor replay, stop/regenerate/edit, approvals, reasoning, sources, artifacts.
4. Workspace: projects, documents/library, skills, scheduled tasks, collaboration and desktop sync.
5. Admin: models/providers, roles/members/departments, MCP/Pi packages, sandbox/search settings, token statistics.
6. Parity and cutover: API contracts, UI/E2E coverage, accessibility/responsive checks, production deployment docs; only then retire React page rendering.

## Status
- [x] Fork write access verified.
- [x] Dedicated feat/vue3-migration branch created.
- [x] Vue SPA foundation scaffolded.
- [ ] Authentication parity verified.
- [ ] Chat streaming and resume parity.
- [ ] Feature-by-feature route migration.
- [ ] Production cutover.

The scaffold is not yet a replacement for the existing UI.
