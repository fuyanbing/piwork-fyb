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

## Document editors

Open an artifact in a chat or use **My documents → New → New note** and choose a document type. The first dialog accepts optional Markdown, CSV, or Python source. After creation the corresponding editor opens. The latest version saves edits after a pause or with Ctrl/Cmd+S. Manual edits update that version. Older versions are read-only. When AI edits the open document, the panel reloads the new version and suggestions. If a newer version exists while you have local changes, autosave pauses. Copy the draft before loading the new version. This protects version changes, but simultaneous edits to the same version still use last-write-wins.

- Text uses ProseMirror with the Markdown schema. Apply a highlighted suggestion or use the formatting toolbar. Markdown preview and version differences are available. Rich editing normalizes Markdown and does not preserve every extension outside the schema.
- Sheets start at 50 rows by 26 columns. Use Tab, Enter, arrows and Shift-click. Copy a selection or paste a tab-separated range. Changes serialize as CSV. This editor does not evaluate formulas or open binary Excel workbooks.
- Code uses CodeMirror and executes Python only on explicit request. The app serves Pyodide 0.27.7, WebAssembly and the standard library on demand. Each run starts a new worker in a sandboxed frame without same-origin access. The console supports text, errors and PNG plots. Stop cancels the run. The time limit is 60 seconds. Optional packages, including matplotlib, require access to the versioned jsDelivr Pyodide distribution.

## Page comparison

Reference tree `main` at `c2d76c07`. The retained Next.js page components and artifact implementations match the reference. The comparison used the same PostgreSQL test data and authenticated account on the Next and Vue clients, except for public login and registration. Chromium screenshots covered Chinese, light mode, 1440 × 900. All 29 page paths and three additional query views resolved to the corresponding destinations. The Vue production build also passed a navigation and overflow check on the same paths at 390 × 844 in English with a dark system theme. This checks the initial rendered state. It does not certify pixel equality or all interactions.

| Page | State checked or change |
| --- | --- |
| `/login` | Sign-in form and illustration |
| `/register` | Registration and return link |
| `/desktop-login` | Invalid challenge in the shared authentication layout |
| `/` | Empty composer, recent history and no-model state |
| `/profile` | Redirect to profile settings |
| `/settings` | Redirect to profile settings |
| `/settings/profile` | Avatar, name editing and account details |
| `/settings/security` | Password form and hints |
| `/settings/usage` | Five metrics, aligned calendar, three display modes and accessible daily tooltips |
| `/documents` | File grid, search, creation menu and limits |
| `/skills` | Enterprise list, categories and empty state |
| `/scheduled-tasks` | Quick prompt with files, filter, manual schedule dialog, history and recommendations |
| `/projects` | Project creation, rename, action menus and cancel handling |
| `/projects/:id` | Compact composer, chat list, sources and sharing dialog |
| `/projects/:id/chat/:chatId` | Project breadcrumb and composer |
| `/projects/:id/join` | Verified invite dialog |
| `/chat/:id` | Empty existing conversation |
| `/chat/:id/join` | Owner, participation summary, existing member and fork actions |
| `/admin` | Success and failure bars, distribution percentages, service indicators, duration and activity |
| `/admin/models` | Provider cards, installation, credentials, context windows and custom endpoint dialog |
| `/admin/organization` | Department tree and creation with a selected parent |
| `/admin/organization?view=members` | Counts, member list and pagination |
| `/admin/organization?view=permissions` | Role list, member picker, single-member replacement, model and quota tabs |
| `/admin/tools` | MCP empty state, HTTP and stdio cards, scrollable fields and fixed actions |
| `/admin/tools?view=pi-plugins` | Installed packages, search, pinned versions and source confirmation |
| `/admin/tools?view=pi-plugins&capability=web-search` | Search switch, service credentials and connection tests, filtered catalog and ZIP upload confirmation |
| `/admin/data` | Planned features, matching the reference placeholder |
| `/admin/conversations` | Record, filters and pagination |
| `/admin/token-statistics` | Filters, totals, stacked bars, model distribution, department and role rankings and a department table |
| `/admin/skills` | Link and archive installation tabs, status counts, enterprise table and empty state |
| `/admin/sandboxes` | Status filters, empty state and a right-side details drawer |
| `/admin/sandbox-settings` | Deployment information and resource fields |
| `/admin/settings` | Language, segmented appearance control and upload limit |

## Interaction checks

Run `pnpm test:vue` to exercise the Vue workflows in Chromium. The browser tests intercept API responses for populated chart data, custom provider setup, heatmap cells, department creation, task attachments, project dialogs and keyboard search. To inspect the same UI manually, compare these states with the same user on both ports.

- Press Ctrl+K, search for two conversations, use the arrows, then press Enter. Open a new project dialog on a narrow screen and dismiss it with Escape.
- Check the task percentages against the distribution sum. Check department averages against recorded usage and switch between light and dark appearance.
- Open a provider, inspect its network hosts and cancel. In the custom form check password visibility, validation, test and save separately. Use a disposable provider account to test external calls.
- Open a single-member role, select a replacement and cancel. Verify the original member is unchanged. Save a replacement only in a test workspace.
- Check ZIP selection, then switch back to the link tab. Preview a multi-skill repository and verify no candidate is selected by default. Switching away should release the preview. The third-party tab carries the same coming-soon message as the reference.

Sharing follows the original owner flow. Reopening a dialog reuses the unexpired link in memory. After refreshing the page, opening the dialog can rotate the active link and invalidate the old one. Use disposable project and chat records for this check.

For the extra web-search view, check that a selected file stays local until confirmation. Toggle the switch off and on in a test workspace and verify that it retains the selected channel. A connection test uses the saved revision. Saving and testing uses the new revision and leaves the result in the dialog. Live tests may incur provider fees.

The remaining visual checks include populated lists, per-row menus, modal transitions, file thumbnails, typography and date formatting. The scheduled task quick prompt opens a prefilled conversation for review. Live paid model calls, optional package downloads, simultaneous collaborators, native desktop authorization and remote sandbox execution need separate integration testing. Repeat visual checks for other themes, screen sizes and languages before claiming exact parity.
