# admin

Super admin for the gokulsaraswat platform: one login, app switcher, per-app admin sections, roles. Next.js 16 + Supabase Auth + Tailwind v4, hosted on Vercel.
Status: login (Google/GitHub/email), platform overview, `/account`, `/access-requests` and the hub config publisher are built; portfolio sections are empty states until the portfolio data migration lands (see `WORKLOG.md`, `docs/FEATURES.md`). Master docs: [platform/docs](https://github.com/gokulsaraswat/platform/tree/main/docs).

## Requirements
- Node 24 (`.nvmrc`), npm.
- `NODE_AUTH_TOKEN`: GitHub classic token with `read:packages` only, to install private `@gokulsaraswat/*` from GitHub Packages (`.npmrc`). Export it in your shell before `npm install`/`npm ci`; npm does not read `.env.local`.

## Run
```bash
cp .env.example .env.local   # fill values; never commit
npm ci
npm run dev                  # http://localhost:3000
```

## Build / lint (same as CI and Vercel)
```bash
rm -rf node_modules .next && npm ci && npm run lint && npm run build
```

## Deploy (Vercel)
- Project: `admin`. Framework preset Next.js, install `npm ci`, build `npm run build` — pinned in `vercel.json` (a `framework: null`/Other preset does not serve a Next.js app). Node 24.x: `engines.node` in `package.json` (Vercel does not read `.nvmrc`); keep the dashboard Node.js Version on 24.x too.
- Env vars (Production + Preview): `NODE_AUTH_TOKEN` (read:packages only), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only). Supabase vars are needed from the login slice on.
- Checked 2026-12-31: latest production deployments ERROR with framework `null` and Node 26.x in project settings; the `vercel.json` + `engines` pin above is the fix, then redeploy and confirm the build log shows Node 24.x.

## CI
`.github/workflows/ci.yml`: `npm ci`, lint, build on Node from `.nvmrc`. Installs `@gokulsaraswat/*` with `GITHUB_TOKEN` (`packages: read`); verified green. If it ever fails with 403, grant this repo read access under each package's Manage Actions access.

## Docs
`CLAUDE.md` (agent rules), `AGENTS.md`, `WORKLOG.md`, `.claude-session.json`, `docs/CONTRACTS.md`, `docs/ARCHITECTURE.md`, `docs/SUPABASE-SETUP.md`, `COLLABORATORS.md`, `SECURITY.md`.

## License
All rights reserved. See `LICENSE`
