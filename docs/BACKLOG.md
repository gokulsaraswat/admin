# BACKLOG: admin (ADM)

Rules: `RULES.md` section 4. Architecture: `docs/ARCHITECTURE.md`. Public-safe: no secrets, no employer material.
Priority: P0 broken/blocking or security, P1 important, P2 worthwhile, P3 nice to have.
Status: open, doing, blocked, done, dropped. Cross-repo: `needs:` waits on, `blocks:` is waited on by.

## Bugs
| ID | Title | Pri | Status | Needs/Blocks | Notes (where, repro, evidence) |
|---|---|---|---|---|---|

## Improvements
| ID | Title | Pri | Status | Needs/Blocks | Notes |
|---|---|---|---|---|---|
| ADM-I-001 | UI/motion upgrade: dense, scannable admin shell, tables, hub editor (presentation only) | P2 | open | needs: ADM-D-001; master: PLT-I-001 | Prompt: docs/KICKOFF-PROMPT.md "UI UPGRADE ADD-ON". motion + @formkit/auto-animate were installed 2026-11-25 but never imported; removed 2026-12-31 (re-add only if the UI pass actually uses them). Verify: lint, tsc --noEmit, build. |
| ADM-I-002 | UI pass notes (queued, from 2026-12-31 audit): dark-main soft-green is not the current theme (neutral tokens, light+dark toggle, per-app accent colours in globals.css); rail is icon/letter-only with title tooltips, no visible labels; theme toggle is a bare ◐ glyph, size-8 (<44px touch); portfolio landing repeats the 9 section descriptions that the sidebar already lists; hub landing is a 1-item list duplicating the sidebar | P2 | open | needs: ADM-I-001 design decision | Do not half-apply: one deliberate pass with Ft. No filter/search UI exists yet to simplify. |

## Features
| ID | Title | Pri | Status | Needs/Blocks | Notes |
|---|---|---|---|---|---|
| ADM-F-001 | Invite-only access requests: `access_requests` table, `request_access` / `decide_access_request` RPCs, /access-requests page | P1 | blocked | needs: Gokul applies `20261125120000_access_requests.sql` + runs `supabase/tests/access_requests_test.sql`; blocks: GSpace sign-in gate | SQL + page committed 2026-11-25 (feat(access-requests)). SQL + test verified locally in PGlite with 5 mutation checks. Contract in platform/docs/CONTRACTS.md. Not runtime-checked in the browser (migration not applied). |
| ADM-F-004 | Shared sign-in: GitHub on /login (generalized `signInWithOAuth`), Connected accounts page `/account` (link/unlink), auth/config 0.2.0, app id `converter` (+ migration `20261125140000_app_converter.sql`) | P1 | blocked | needs: Gokul: GitHub OAuth app + enable GitHub provider + Allow manual linking + redirect URLs, apply `20261125140000_app_converter.sql` + run `supabase/tests/app_converter_test.sql`; master: PLT-F-005 | Code done 2026-11-25. Verified: tsc, lint, build; dev :3001 /login shows both buttons, GitHub click reaches Supabase authorize (answers "provider is not enabled" until the manual step), Google still reaches accounts.google.com; callback error routing via curl. PGlite: all 4 SQL tests pass, 2 mutation checks caught. NOT verified: signed-in /account (needs a session) and a real link/unlink round trip. |
| ADM-F-003 | App members with emails: `list_app_members(app)` RPC for app admins; remove member = delete `user_roles` row | P1 | blocked | needs: Gokul applies `20261125130000_app_members.sql` + runs `supabase/tests/app_members_test.sql`; blocks: GSpace members screen | SQL + test 2026-11-25 (feat(auth): Google sign-in + list_app_members). PGlite: all 3 tests pass, 6 mutation checks caught. Contract in platform/docs/CONTRACTS.md. No admin UI for members yet (add when needed). |

## Ideas (unscoped, not committed to)
| ID | Idea | Pri | Status | Needs/Blocks | Notes |
|---|---|---|---|---|---|

## Tech debt
| ID | Title | Pri | Status | Needs/Blocks | Notes |
|---|---|---|---|---|---|

## Done (recent)
| ID | Title | Commit | Date |
|---|---|---|---|
| ADM-B-004 | Vercel prod ERROR (framework `null`, Node 26.x): `vercel.json` framework `nextjs`, `engines.node` `24.x`; prod READY, `/login` 200 verified 2026-12-31 | 257de97 | 2026-12-31 |
| ADM-D-002 | Removed unused deps `motion`, `@formkit/auto-animate`, direct `@supabase/supabase-js` (zero imports; supabase-js still arrives via `@supabase/ssr`/`@gokulsaraswat/auth`). Lockfile root synced by hand; orphan lock entries prune on next `npm install` with NODE_AUTH_TOKEN | (this commit) | 2026-12-31 |
| ADM-B-003 | SQL security review of all 5 migrations: no blocking issue, 7 optional notes in `docs/SQL-REVIEW.md`, notes 2/4/6 decided: accept | docs(sql): review of the admin migrations | 2026-11-26 |
| ADM-B-002 | No page loading state: only the shell had a Suspense fallback | feat(admin): loading skeleton for admin pages | 2026-11-26 |
| ADM-D-001 | node_modules incomplete; no typecheck script (`npm ci` restores; `npm run typecheck` + `npm test` added) | fix(auth): keep the OAuth callback redirect on this origin | 2026-11-25 |
| ADM-B-001 | OAuth callback `next` check passed `/<tab>/host` (URL parser strips tab/CR/LF -> `//host`, off-origin redirect after a successful code exchange; an invalid port there threw a 500). Now resolved + origin-compared; 6 `node:test` cases (old code fails 3) | fix(auth): keep the OAuth callback redirect on this origin | 2026-11-25 |
| ADM-F-002 | Google sign-in on /login (`signInWithGoogle` + `/auth/callback`), password form kept | feat(auth): Google sign-in + list_app_members | 2026-11-25 |
