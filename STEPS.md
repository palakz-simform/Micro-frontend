# STEPS: React Microfrontend POC

Each step below is a small change with **one conventional commit**. `PLAN.md` holds the architecture and the decisions behind it.

## How we work, every step

1. **Concept first.** Claude explains the concept, why it is needed, and how the apps interact. It names the concept in one line (for example "Concept: shared singleton").
2. **Build.** Claude writes the step's code and goes through the important config and code line by line. Comments in the code stay short and say what each part is for.
3. **Alternatives and mistakes.** Claude covers other approaches, their trade-offs, the common mistakes and what changes in a real project.
4. **Verify.** Run the "Check" line for the step: a command, something to see in the browser, or something to look for in DevTools.
5. **Notes.** At the end of each phase, write `docs/learning/phase-N.md` in your own words. Claude reviews it.
6. **Commit.** Only when you say "commit". Then update the status column here.

**Rules**
- Name intermediate values instead of chaining calls.
- No library beyond PLAN §5 without asking first.
- Verify versions with `npm view` or the docs (webpack 5, React 19, React Router 8, Zustand 5). Don't trust memory.
- Never modify the backend or the Vue app. Ask before changing Render settings.
- **Done check per step:** `npm run typecheck --workspaces`, `npm run lint --workspaces`, `npm run build --workspaces`, then the step's Check.

Status: ⬜ todo · 🟡 in progress · ✅ done (`hash`)

---

## Phase 1: Foundation (Shell + Claimant, the first federation)

**What you learn:**
- host vs remote, and `name`, `filename`, `exposes`, `remotes`, `shared`
- what is inside `remoteEntry.js`
- the async bootstrap pattern
- consuming a remote component

| # | Status | Commit | Contains | Check |
|---|---|---|---|---|
| 1.1 | ✅ | `chore: init npm workspaces monorepo` | `git init` + `remote add origin` (the `palakz-simform/Micro-frontend` repo), an **orphan** branch `feat/react-mfe` (no shared history with the Vue branches, never merged), root `package.json` with `workspaces`, `tsconfig.base.json`, `.gitignore`, `.editorconfig`, Prettier + ESLint | `npm install` works; `npm ls -w apps/shell` |
| 1.2 | ✅ | `chore: scaffold shell app with webpack and react` | `apps/shell`: webpack 5 config written by hand (babel, html-webpack-plugin, dev server :3000), React 19, `index.tsx` → `bootstrap.tsx` | the page shows "Shell" |
| 1.3 | ✅ | `chore: scaffold claimant app` | `apps/claimant` on :3001, same setup, runs standalone | the page shows "Claimant" |
| 1.4 | ✅ | `feat: expose claimant components via module federation` | `ModuleFederationPlugin` in claimant: `name`, `filename: remoteEntry.js`, `exposes: { './ClaimStatusBadge' }`, shared react/react-dom | open `localhost:3001/remoteEntry.js` and read it together |
| 1.5 | ✅ | `feat: consume claimant remote in shell` | Shell `remotes: { claimant: 'claimant@http://localhost:3001/remoteEntry.js' }`, `React.lazy` + `Suspense`, a `.d.ts` for `claimant/*` | the badge renders inside the Shell; the Network tab shows remoteEntry + chunk |
| 1.6 | ✅ | `feat: share react as singleton` | `singleton`, `requiredVersion`; the eager-consumption error reproduced, then fixed | React loads **once** (Network tab); the hooks work |
| 1.7 | ✅ | `docs: phase 1 learning notes` | `docs/learning/phase-1.md` and the README run section | you can explain remoteEntry without notes |

**Mistakes to see on purpose:**
- Removing `bootstrap.tsx` gives "Shared module is not available for eager consumption".
- Without `singleton`, two Reacts load and you get an "Invalid hook call".
- Hardcoded `publicPath` vs `auto`.

---

## Phase 2: Complete module integration

**What you learn:**
- route-level federation
- top-level routing in the Shell vs internal routing in each remote
- lazy loading and code splitting
- error boundaries and what happens when a remote is down

| # | Status | Commit | Contains | Check |
|---|---|---|---|---|
| 2.1 | ✅ | `chore: scaffold approver and finance remotes` | `apps/approver` :3002 and `apps/finance` :3003, each exposing `./App` | each runs standalone |
| 2.2 | ✅ | `feat: add top-level routing in shell` | React Router 8 (shared singleton), the Shell layout, routes `/claims/*`, `/approvals/*`, `/finance/*`, 404 | links switch sections |
| 2.3a | ✅ | `feat(claimant): add nested routes` | Claimant `App` gets its own `<Routes>` (index + `new`), relative paths, no router of its own | in the Shell, `/claims` and `/claims/new` show different pages |
| 2.3b | ✅ | `feat(claimant): standalone router in bootstrap` | `bootstrap.tsx` wraps `App` in `BrowserRouter` + `<Route path="/claims/*">`; `/` redirects to `/claims` | :3001 works on its own, with the same URLs as in the Shell |
| 2.3c | ⬜ | `feat(claimant): section nav with layout route` | A layout with `NavLink`s; layout route `path="/"` so links resolve from the section root | the nav links are correct on every Claimant URL |
| 2.3d | ⬜ | `feat(claimant): claim detail and edit routes` | `:id` and `:id/edit` with `useParams`; `..` (up one route) vs `relative="path"` (up one URL segment); the section's own 404 | the back links land on the right page |
| 2.3e | ⬜ | `fix: absolute script paths for standalone deep links` | HtmlWebpackPlugin `publicPath: '/'` in the remotes | refreshing :3001/claims/42 still loads the app |
| 2.3f | ⬜ | `feat: add nested routes in approver and finance` | The same pattern, with the routes from PLAN §9 | the Approver and Finance pages work in the Shell and standalone |
| 2.4 | ⬜ | `feat: lazy load remotes with error boundaries` | `RemoteBoundary` = `ErrorBoundary` + `Suspense` + a retry button, a typed loading skeleton | stop :3002 and the Shell still works; approvals shows "unavailable, retry" |
| 2.5 | ⬜ | `chore: env-based remote urls` | Remote URLs read from `.env` (`dotenv` + `DefinePlugin` or a config at build time), root `npm run dev` runs all 4 | changing the port in `.env` alone works |
| 2.6 | ⬜ | `docs: phase 2 learning notes` | | |

---

## Phase 3: Shared architecture

**What you learn:**
- sharing as a package at build time vs at runtime through federation
- a shared Tailwind theme and CSS isolation (preflight once, prefixes per remote)
- shared dependency config
- a shared Zustand store, and the "two stores" bug
- TypeScript contracts between apps
- remote → remote components

| # | Status | Commit | Contains | Check |
|---|---|---|---|---|
| 3.1 | ⬜ | `feat: add tailwind and shared theme` | Tailwind 4 via `postcss-loader` + `@tailwindcss/postcss` in all 4 webpack configs; `@ec/styles/theme.css` (the `@theme` colors, typography, spacing); preflight imported **only** by the Shell (a remote adds it only in standalone mode) | change one theme color and every MFE updates |
| 3.2 | ⬜ | `feat: prefix tailwind classes per remote` | `prefix(cl)` / `prefix(ap)` / `prefix(fi)` in each remote; the Shell stays unprefixed. Demo first: without prefixes, two remotes' `.btn`/utility CSS overrides each other | DevTools shows `cl:` classes; no style leaks between MFEs |
| 3.3 | ⬜ | `feat: add shared ui package` | `@ec/ui`: Button, Input, Select, Modal, Table, Loader, StatusBadge, ErrorAlert, EmptyState, styled with Tailwind; each app's `@source` scans `@ec/ui` | used in shell + one remote |
| 3.4 | ⬜ | `feat: add contracts package` | `@ec/contracts`: API DTOs (User, Role, Claim, Paginated…), the `RemoteAppProps` type, event map types, `declare module 'claimant/*'` typings | a wrong prop is a type error in the Shell |
| 3.5 | ⬜ | `feat: add utils package` | `@ec/utils`: `formatMoney` (en-IN, INR), `formatDate` (UTC), `saveBlob` | used by the Shell and one remote |
| 3.6 | ⬜ | `feat: add shared zustand store across mfes` | A small `@ec/auth` store (the user only, no API yet), shared as a singleton. Demo: the Shell sets the user, a remote reads it. Then remove it from `shared` to see the two-store bug | the same instance appears in both; the bug reproduces |
| 3.7 | ⬜ | `feat: expose claim history timeline from claimant` | Claimant exposes `./ClaimHistoryTimeline`; Approver and Finance add `claimant` to their `remotes` (static data for now) | it renders in all 3 apps |
| 3.8 | ⬜ | `docs: phase 3 learning notes` | Package vs runtime sharing table; Zustand vs RTK; the cost of a global store | |

---

## Phase 4: Authentication, real data and communication

**What you learn:**
- centralized auth and the shared session
- protected routes and RBAC (with the backend as the real gate)
- 401 and expiry handling
- events vs shared state vs the backend as the source of truth

**Phase 4a: auth**

| # | Status | Commit | Contains | Check |
|---|---|---|---|---|
| 4.1 | ⬜ | `feat: add api client with dev proxy` | `@ec/api-client`: axios with baseURL `/api` in dev, `ApiError`, the Bearer interceptor; a webpack `devServer.proxy` to Render in all 4 apps | `GET /api/health` works from :3000 with no CORS error |
| 4.2 | ⬜ | `feat: add centralized login in shell` | `@ec/auth` `login`/`logout`/`loadMe`, sessionStorage persistence, the Shell `/login` page | asha can log in; a refresh keeps the session |
| 4.3 | ⬜ | `feat: add role-based routing and guards` | `RequireRole`, `RoleRedirect`, a wrong role goes to its own home, the nav shows only the user's section | ravi typing `/claims` is redirected |
| 4.4 | ⬜ | `feat: handle 401 and token expiry` | A 401 runs `logout()`, a timer reads the JWT `exp`, `auth:logout` event, `/login?reason=expired` | set a fake expiry and see the auto-logout |
| 4.5 | ⬜ | `feat: add dev login gate for standalone remotes` | `DevLoginGate` in each remote's bootstrap (dev only, not exposed) | :3001 alone can log in and call the API |

**Phase 4b: real screens (complete, same features as the Vue app)**

Each step also teaches one MF idea (see PLAN.md, "Where MF concepts show up").

| # | Status | Commit | Contains | MF concept | Check |
|---|---|---|---|---|---|
| 4.6 | ⬜ | `feat(claimant): dashboard and my claims` | Status counts, paginated list + status filter, create a claim | Status counts stay local to the remote (when **not** to share) | the data matches the Vue app |
| 4.7 | ⬜ | `feat(claimant): claim detail and editor` | Detail page, title edit, delete a draft, submit/resubmit; `ApiError.code` handled (`CLAIM_LOCKED`, `NO_LINE_ITEMS`…) | — | the claimant flow up to submit works |
| 4.8 | ⬜ | `feat(claimant): lazy line-item editor` | Line items add/edit/delete (date ≤ today, category, amount, description) as a `React.lazy` chunk | Code splitting **inside** a remote vs loading across remotes | the Network tab shows the chunk loading only on edit |
| 4.9 | ⬜ | `feat(claimant): expose receipt list` | Upload (PDF/PNG/JPEG ≤ 5 MB, at most 5), blob download, delete; exposed as `./ReceiptList` with a typed `readOnly` prop | Component federation with a **props contract** | works in the claimant |
| 4.10 | ⬜ | `feat(approver): queue and decisions` | The queue, claim review with the federated `ClaimHistoryTimeline` + `ReceiptList readOnly`, approve, a reject modal (`@ec/ui` Modal, reason 1–500 characters), the history page | Remote → remote consumption; a package component vs a federated one | ravi approves asha's claim and downloads a receipt |
| 4.11 | ⬜ | `feat(finance): claims and export` | Dashboard counts, approved claims with a date filter, detail with the timeline + receipts, CSV export | The same federated components reused by a third consumer | the CSV downloads |

**Phase 4c: communication**

| # | Status | Commit | Contains | Check |
|---|---|---|---|---|
| 4.12 | ⬜ | `feat: add typed custom event bus` | `emit`/`on` helpers in `@ec/utils`, typed by the event map in `@ec/contracts`; `claim:submitted` → a Shell toast, `approval:decided` → the Shell nav badge refreshes | submitting shows a Shell toast |
| 4.13 | ⬜ | `feat: shared ui state example` | A small `notifications` slice in the shared store (unread count shown in the Shell header) | the count updates across MFEs |
| 4.14 | ⬜ | `feat: backend-driven refresh` | Refetch on window focus + polling in the Approver queue and Finance list | Tab A (asha) submits → Tab B (ravi) sees it with no event |
| 4.15 | ⬜ | `docs: phase 4 learning notes` | Includes the tamper demo (edit the role in DevTools → 403 from the API) and "should receipts be their own MFE?" (choosing MFE boundaries) | |

---

## Phase 5: Independent builds and deployment

**What you learn:**
- production builds
- `publicPath`
- runtime remote URLs
- CDN caching
- deploying one remote on its own
- rollback

| # | Status | Commit | Contains | Check |
|---|---|---|---|---|
| 5.1 | ⬜ | `chore: production webpack configs` | `mode` production, `[contenthash]` filenames, `publicPath: 'auto'`, env per app (`API_URL`) | `npm run build -w apps/claimant` works on its own |
| 5.2 | ⬜ | `feat: load remote urls at runtime` | The Shell fetches `/remotes.json` and loads containers by hand (`__webpack_init_sharing__`, `container.init`, `container.get`) | change the JSON without a rebuild and the new URL is used |
| 5.3 | ⬜ | `docs: compare with module federation 2.0 runtime` | Notes, plus an optional spike branch: `@module-federation/enhanced` `loadRemote`, `mf-manifest.json` | |
| 5.4 | ⬜ | `chore: add netlify configs and cache headers` | A `netlify.toml` per app (base dir, build command, publish `dist`); `_headers`: `remoteEntry.js` + `remotes.json` → `no-cache`, hashed assets → `immutable`; SPA `_redirects` for the Shell; CORS headers on the remotes only if needed (manifest fetch) | `netlify build` works locally (CLI, ask first) |
| 5.5 | Manual | Deploy 4 Netlify sites | Deploy the remotes first, then the Shell with their URLs in `remotes.json`; **ask first**, then add the Shell's Netlify URL to the backend `CORS_ORIGIN` on Render | the prod login works with no CORS errors |
| 5.6 | ⬜ | `feat(claimant): visible change for independent deploy test` | Change only the claimant (for example a new badge color) and redeploy **only** the claimant | the Shell shows the change with no Shell redeploy |
| 5.7 | ⬜ | `docs: phase 5 learning notes` | Versioning (`/v1/remoteEntry.js`), rollback (Netlify "publish previous deploy"), breaking vs compatible contract changes | |

---

## Phase 6: Advanced considerations

| # | Status | Commit | Contains | Check |
|---|---|---|---|---|
| 6.1 | ⬜ | `perf: analyze bundles and shared deps` | `webpack-bundle-analyzer` (ask first), prefetching a remote on nav hover, checking for duplicate dependencies | a before/after screenshot |
| 6.2 | ⬜ | `chore: version compatibility experiment` | A spike branch: a mismatched React `requiredVersion`, `strictVersion`, reading the console warnings | written notes |
| 6.3 | ⬜ | `feat: basic logging and monitoring` | Remote load timing + failure logs (a `logger` in `@ec/utils`), ErrorBoundary reports with the remote name and version | a failed remote shows in the console log |
| 6.4 | ⬜ | `docs: security notes` | Remotes are trusted code (they can read the token), CSP and allowed script origins, CORS, XSS → token theft, the httpOnly cookie alternative | |
| 6.5 | ⬜ | `feat: build-time integration experiment` | `experiments/build-time`: a tiny host installs a `@ec/claim-widget` workspace package; then change the widget → the host must rebuild | the comparison table filled in |
| 6.6 | ⬜ | `docs: final architecture write-up` | README: an architecture diagram, how to run, decisions, limitations, the build-time vs runtime table | you can explain the whole thing without assistance |

