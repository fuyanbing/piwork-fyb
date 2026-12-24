# Vue 3 migration plan

The target is to replace the React/Next.js browser UI with a Vue 3 SPA while preserving Piwork's existing Node.js backend and execution platform.

## Architecture boundary

- **Vue 3 frontend:** Vite, TypeScript, Pinia, Vue Router. It owns browser UI, navigation, forms, local view state and stream rendering.
- **Existing backend:** Next.js Route Handlers remain the HTTP/API host during the migration. They continue to own authentication, authorization, database access, uploads and server actions that are converted to APIs.
- **Agent platform:** Pi Agent SDK, RunManager, runtime backends, sandbox providers, MCP, model plugins, skills, scheduler and Drizzle remain server-only.
- Vue must never import server modules, database clients, secrets or Pi SDK packages.
- Preserve access control, quotas, file ownership, collaboration permissions, replay semantics and fail-closed sandbox routing.

## Implemented in feat/vue3-migration

- [x] Vue 3 + Vite + TypeScript app foundation.
- [x] Pinia and Vue Router.
- [x] Session loading and initial credentials login/logout integration.
- [x] Chat history and message loading through existing APIs.
- [x] Model catalog loading and selection.
- [x] Chat POST streaming for text and basic runtime/data chunks.
- [x] Active-run GET stream reconnect (initial replay without a persisted cursor).
- [x] Explicit stop endpoint integration.
- [x] Projects list/create and project chat creation/opening.
- [x] Document library listing, folder creation and file upload.
- [x] Skills listing.
- [x] Scheduled task listing, creation, pause/resume, run and delete.
- [x] Initial admin overview and API-backed admin resource routes.
- [x] Vite API proxy, run instructions and Vue build workflow.

## Remaining migration work

1. **Chat parity:** attachments in composer, tool approval/denial round-trip, reasoning UI, rich tool cards, source citations, artifact/document editor, regenerate/edit/vote, share/collaboration, typing indicators, desktop sync and cursor-based stream resume.
2. **Projects parity:** source/document management, project sharing, project settings, rename/delete and project-specific chat controls.
3. **Documents parity:** folder navigation, preview/download, rename/move/delete, search and upload progress/error handling.
4. **Skills parity:** skill detail/file browser and admin installation/enablement workflows.
5. **Scheduler parity:** edit task, run history, validation/help for cron/time zones and detailed execution results.
6. **Admin parity:** complete forms and mutations for models/providers, members, departments, roles/policies, MCP/Pi packages, sandbox/search/upload settings, conversations and token statistics.
7. **Account parity:** profile, security, usage, avatar, registration and desktop authorization.
8. **Cross-cutting parity:** localization, theme/preferences, keyboard shortcuts, accessibility, responsive behavior, error boundaries and telemetry.
9. **Cutover:** production deployment and same-origin cookie validation; remove React UI dependencies only after feature and E2E parity; keep backend runtime dependencies.

## Validation

The Vue build workflow is defined at `.github/workflows/vue-frontend.yml`. The latest checked commit `f63c26f` passed `vue-tsc --noEmit` and `vite build` in GitHub Actions. This validates compilation only; it does not replace authenticated browser/E2E checks. Do not mark the migration complete or remove the original React frontend until feature parity and functional tests pass.
