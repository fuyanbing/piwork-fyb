# Vue 3 migration

The branch keeps the original Next.js routes and API in `server/`. Compare the same path on ports 3000 and 5173 with the same account and dataset. Vue uses its own router, views, stores and SSE reader. Both clients use the same database and permissions.

## Upgrading an existing checkout

Stop both dev servers first. From the workspace root run the following commands.

```sh
pnpm install
pnpm migrate:local
pnpm db:migrate
pnpm dev
```

The one-time migration copies local environment files and moves `.uploads`, `.pi` and `.piwork/pi-agent` into `server/`. It skips existing destinations. Check any reported conflicts before restarting. Build caches and old plugin links stay in place and the server builds fresh artifacts. Check custom relative storage paths and externally registered absolute paths after the move. Keep the existing encryption secret for stored credentials.

## Route coverage

| Area | Vue workflows |
| --- | --- |
| Authentication | Sign-in, registration, return URL, desktop authorization, password and profile settings |
| Chat | Search and history, slash commands, model choice, attachments, long-text conversion, stream rendering and reconnect, approvals, source filtering, edit, retry, stop, votes, forks and sharing |
| Projects and documents | Project chats, sources, invitations, uploads, folders, move, rename, preview, note editing, version selection, streamed document panel and suggested edits |
| Skills and tasks | Skill discovery, installation, inspection and management, scheduling, pause, resume and run history |
| Administration | Overview, departments, members, roles, model permissions, quotas, providers, custom endpoints, MCP, Pi packages, search settings, conversation records, token statistics, sandbox settings and uploads |

## Verification

Run `pnpm type-check`, `pnpm build:vue` and `pnpm test:vue`. Run server tests from the root with `pnpm test:unit` and `pnpm test:runtime`. The runtime suite requires Unix socket access. The provider build test covers parallel publication, existing bundles and corruption. The workflow runs it on Windows and Linux.

Keep the reference UI available for side-by-side checks. Remaining verification includes live provider streaming, multi-user collaboration, desktop handoff, remote sandbox execution, and per-screen visual comparison across languages, themes and viewport sizes. The Vue document editor currently supports Markdown, code and CSV text plus image preview. Rich text editing, interactive spreadsheets and in-browser code execution remain separate parity items.
