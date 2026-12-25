# PiWork Vue application

The Vue 3 application uses Vite, TypeScript, Pinia, Vue Router and Element Plus. It calls the existing same-origin HTTP and SSE endpoints. The Next.js API and reference UI live in [server](../server).

## Local development

Run from the repository root with Node 22.13+ and pnpm 10.32.1. Follow the [setup instructions](../README.md#-quick-start) to initialize PostgreSQL and server credentials.

- `pnpm install` installs both packages.
- `pnpm dev` starts [Vue](http://localhost:5173) and [Next.js](http://localhost:3000).
- `pnpm dev:vue` and `pnpm dev:server` start them separately.
- `pnpm build:vue` type-checks the application and builds `app/dist`.
- `pnpm --dir app exec playwright install chromium` installs the browser for `pnpm test:vue`. The tests intercept API requests and require no external credentials.

Vite forwards `/api` to the server. For another backend set `PIWORK_API_ORIGIN` in `app/.env.local`. Keep database, provider and authentication secrets in `server/.env.local`.

## Deployment

Serve `app/dist` as static files with history fallback to `index.html`. Forward `/api/*` to the Next.js service with the original cookies and streaming responses intact. `pnpm start` runs the production Next.js server. `pnpm preview:vue` previews the built SPA locally.

See the [migration notes](../MIGRATION_PLAN.md) for scope and verification.
