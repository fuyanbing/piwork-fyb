# Vue 3 migration plan

The target is to replace Piwork's React/Next.js browser UI with a Vue 3 SPA while preserving the existing Node.js backend and agent execution platform.

## Architecture boundary

- **Vue frontend:** Vue 3, Vite, TypeScript, Pinia and Vue Router. Owns browser UI, navigation, forms, local state and streamed-event rendering.
- **Existing backend:** Next.js Route Handlers remain the HTTP/API host during the migration. They own authentication, authorization, database access, uploads, scheduling and server-side business logic.
- **Agent platform:** Pi Agent SDK, RunManager, runtime backends, sandbox providers, MCP, model plugins, skills, scheduler and Drizzle remain server-only.
- Vue must never import server modules, database clients, secrets or Pi SDK packages.
- Preserve authorization, quotas, file ownership, collaboration permissions, replay semantics and fail-closed sandbox routing.

## Implemented on feat/vue3-migration

### Application foundation
- [x] Vue 3 + Vite + TypeScript app, Pinia and Vue Router.
- [x] API client, Vite development proxy, production build instructions and CI build workflow.
- [x] Login, registration, session loading, logout and desktop authorization screen.
- [x] Profile, avatar, password and usage-statistics views.

### Chat and agent
- [x] Chat history, search, model catalog and model selection.
- [x] Text messages, supported file attachments, streaming output and explicit stop.
- [x] Reconnect to an active run through the existing stream endpoint.
- [x] Basic tool event rendering and tool approval/denial round-trip.
- [x] Reasoning display, source links and generated-file download links.
- [x] Message copy, feedback votes, edit, regenerate, rename and delete.
- [x] Chat share links, collaboration join and fork.

### Workspace and administration
- [x] Projects list/create, project chats, project rename/delete, source upload/remove and project share/join.
- [x] Document library folder navigation, folder creation, upload, download and rename.
- [x] Enabled Skills and public Skills catalog.
- [x] Scheduled task list/create/pause/resume/run/delete.
- [x] Admin overview, members, departments, roles, MCP servers, sandbox controls, sandbox settings and upload settings.
- [x] Initial routes for models, conversations, Skills administration, search settings, token statistics and Pi Packages.

## Remaining parity work

1. **Chat:** cursor-based stream resume; complete tool state rendering; rich artifact/document editor; attachment previews; share member management; collaboration presence/typing; desktop sync; advanced message actions and keyboard shortcuts.
2. **Projects:** full collaborator/member management, nested department/project permissions, project settings and source previews.
3. **Documents:** move/delete, search, folder sharing, preview for office/PDF/image formats, upload progress and larger-file handling.
4. **Skills:** install/uninstall/enable/disable and skill detail/file browser workflows.
5. **Scheduler:** edit task, run history, detailed execution output, cron validation and timezone guidance.
6. **Admin:** complete edit/delete flows for models/providers, roles/policies, MCP/Pi packages, sandbox/search/upload settings, conversations and token analytics.
7. **Account and cross-cutting:** profile preferences, theme, localization parity, accessibility, responsive refinements, telemetry and error reporting.
8. **Cutover:** production reverse-proxy/cookie validation, authenticated browser/E2E coverage, then remove React UI dependencies. Do not remove the Next.js server while its API routes and server-only runtime still host backend functionality.

## Validation

- Latest Vue CI build checked in this branch: commit `f34432f`.
- `vue-tsc --noEmit` and `vite build` both passed in GitHub Actions.
- This validates Vue compilation and bundling only. It does not prove live authentication, API behavior or browser/E2E parity.
- Keep the original React frontend until the remaining parity work and production checks are complete.
