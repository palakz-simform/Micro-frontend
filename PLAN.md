# React Microfrontend POC: Expense Claims

**What this is:** a learning POC. It builds a React frontend for the Expense Claims backend, split into microfrontends with Webpack 5 Module Federation.
**What it is not:** a replacement for the Vue app. The Vue app and the backend stay untouched.
**Repo:** `palakz-simform/Micro-frontend`, orphan branch `feat/react-mfe`. Each branch of that repo is a standalone reference experiment (`master` = Vue MFE, `feat/vue+react-mfe` = Vue + React); none of them is ever merged. Netlify sites deploy from `feat/react-mfe`.
**How it is built:** `STEPS.md` holds the phase-by-phase steps, one small commit per step.

---

## 1. Backend

**Backend:** `~/Documents/Simform POC/Full Stack Learning /POC/backend`. It runs Express 5, Prisma 7 and Postgres on Neon.

**Live URL:** https://expense-claims-and-reimbursement.onrender.com. It runs on Render's free tier, so the first request after 15 idle minutes takes about a minute.

### API that the React MFEs will use

| Area | Endpoint | Roles |
|---|---|---|
| Auth | `POST /auth/login` returns `{ token, user: { id, email, name, role, approvalLevel } }` | public, rate limited |
| Auth | `GET /auth/me` returns `{ user }` | any signed-in user |
| Claims | `GET /claims?page&pageSize&status&from&to` (paginated, scoped by role) | all 3 |
| Claims | `GET /claims/:id` (line items, receipts, `approvals`, `lastRejection`) | all 3 (scoped, 404 when out of scope) |
| Claims | `GET /claims/:id/history?page&pageSize` | all 3 (scoped) |
| Claims | `POST /claims`, `PATCH /claims/:id` (title only), `DELETE /claims/:id` (drafts only) | claimant |
| Claims | `POST /claims/:id/submit`, `POST /claims/:id/resubmit` | claimant |
| Line items | `POST/PATCH/DELETE /claims/:id/line-items[/:itemId]` | claimant |
| Receipts | `POST /line-items/:id/receipts` (multipart `file`), `DELETE /receipts/:id` | claimant |
| Receipts | `GET /receipts/:id` (a blob, sent with the Bearer header) | all 3 (scoped) |
| Approvals | `GET /approvals?page&pageSize&from&to` (my queue) | approver |
| Approvals | `POST /approvals/:id/approve`, `POST /approvals/:id/reject` `{ reason }` | approver |
| Finance | `GET /finance/export?from&to` (CSV stream) | finance |

**Lists** come back as `{ data, pagination: { page, pageSize, totalItems, totalPages } }`.

**Errors** come back as `{ error: { code, message, details?, requestId } }`.

**Money** is a string such as `"125.50"`. Never add amounts up on the client.

**Seed users** all end in `@example.com` and share one password:
- Claimants: asha, bilal
- Level 1 approvers: ravi, sana
- Level 2 approvers: meera, kabir
- Finance: farah

---

## 2. Design rules

These rules follow from how the backend works. The backend is never changed.

**Finance**
- The Finance MFE is read-only. It has a dashboard, approved claims (list and detail with receipts), and the CSV export.

**Pages without a dedicated endpoint**
- **Dashboards:** counts per status come from `GET /claims?status=X&pageSize=1`, reading `pagination.totalItems`.
- **Approver history:** `GET /claims?status=APPROVED|REJECTED`, plus `GET /claims/:id/history`.

**Session**
- The token is a stateless JWT that lasts 1 hour.
- **Logout** happens on the client: clear the token in every MFE and go to `/login`.
- **Expiry:** an auto-logout timer runs from the JWT's `exp`, and any 401 means a global logout. After that the user logs in again.
- **Cross-tab logout** is a concept note only, because `sessionStorage` is per tab.

**CORS**
- **Locally:** each webpack dev server proxies `/api` to Render.
- **In production:** the deployed Shell URL is added to `CORS_ORIGIN` on Render. Ask before changing it.

**Running a remote on its own**
- On its own port, a remote has no token, because `sessionStorage` is per origin.
- In dev only, its bootstrap shows a `DevLoginGate` from `@ec/auth`. This gate is never part of the exposed module.

**Module Federation version**
- **Phases 1–4** use webpack's built-in `ModuleFederationPlugin`, to learn the raw concepts.
- **Phase 5** compares it with the Module Federation 2.0 runtime (`@module-federation/enhanced`).

**Async bootstrap file pattern** (this is a file name, not the Bootstrap CSS library)
- Every app uses `index.ts → import('./bootstrap')`. This avoids the "Shared module is not available for eager consumption" error.

**Styling: Tailwind CSS 4** (wired into webpack with `postcss-loader` + `@tailwindcss/postcss`)
- **One theme:** `@ec/styles` holds the shared Tailwind `@theme` (colors, typography, spacing). Every app imports it, so every MFE looks the same.
- **Preflight (Tailwind's base reset) loads once, in the Shell only.** Remotes import only the theme and the utilities, so a remote's reset never overrides the Shell's.
- **A class prefix per remote** (`prefix(cl)`, `prefix(ap)`, `prefix(fi)` → `cl:flex`): two MFEs on different Tailwind versions or configs can't collide on the same class name.
- **`@ec/ui` uses unprefixed classes.** The Shell's CSS scans it with `@source` and generates those classes, so mounted remotes get them for free. A remote running alone adds an unprefixed build of `@ec/ui` in its standalone-only CSS entry. This is a real MFE styling gotcha, handled in step 3.3.
- Check the exact Tailwind 4 syntax against the docs when we reach Phase 3.

**Data fetching**
- Each MFE owns its own fetching: axios plus small hooks.
- Only the HTTP client config and auth are shared.

**Downloads**
- Receipts and the CSV are fetched as blobs, because they need the Bearer header.

---

## 3. Architecture

```
                     Browser (one page, origin = Shell)
 ┌─────────────────────────────────────────────────────────────────┐
 │ SHELL (host, :3000)                                             │
 │  login · layout/nav · top-level routes · ErrorBoundary/Suspense │
 │  owns: auth session (via @ec/auth singleton)                    │
 │                                                                 │
 │   /claims/*      →  claimant/App   (remoteEntry from :3001)     │
 │   /approvals/*   →  approver/App   (remoteEntry from :3002)     │
 │   /finance/*     →  finance/App    (remoteEntry from :3003)     │
 │                                                                 │
 │  approver & finance also consume claimant/ClaimHistoryTimeline  │
 │  (component-level federation)                                   │
 └──────────────┬──────────────────────────────────────────────────┘
                │ all API calls via @ec/api-client (Bearer token)
                ▼
     dev: webpack proxy /api  ·  prod: CORS_ORIGIN = Shell URL
                ▼
       Express backend (Render)  → re-checks auth + role on every call
```

**Key idea:** remotes are not iframes. They run **inside the Shell's page and origin**. So CORS only needs the Shell's origin, and the remotes share the Shell's `window`, `sessionStorage` and singleton modules.

### Ownership

| Concern | Owner | Why |
|---|---|---|
| Login, session, logout, role → remote mapping | Shell plus the `@ec/auth` package | One login system; remotes only *read* the session |
| Top-level routes (`/login`, `/claims/*`, `/approvals/*`, `/finance/*`) | Shell | The Shell decides *which* app owns a URL |
| Routes inside a section (`/claims/new`, `/claims/:id`) | Each remote | Teams ship their own pages without touching the Shell |
| Claim editing state | Claimant | Business state stays local |
| Approval queue state | Approver | Same |
| Finance filters and export | Finance | Same |
| Design tokens, base components | `@ec/styles`, `@ec/ui` (packages, build time) | Stable, versioned, rarely changes |
| `ClaimHistoryTimeline`, `ReceiptList` | Claimant (exposed at runtime) | Shows how runtime component sharing works; one team owns them and their fixes reach every consumer without a rebuild |

### Where MF concepts show up inside the full feature set

The screens are built as complete as the Vue app, and each piece is placed to teach one idea:

| Piece | Built as | Concept it teaches |
|---|---|---|
| `ReceiptList` (`readOnly` prop) | Exposed by Claimant; Approver and Finance use it read-only | Component federation **with a props contract**: one component, different behaviour per consumer |
| `ClaimHistoryTimeline` | Exposed by Claimant | Remote → remote consumption, and the coupling it creates |
| Line-item editor | `React.lazy` chunk **inside** Claimant | Code splitting inside a remote vs loading across remotes |
| Reject-reason modal | `@ec/ui` `Modal` (a package) | Sharing at build time: a stable base component isn't worth federating |
| Status counts widget | Each remote's own, with no sharing | When **not** to share: duplication is cheaper than coupling |
| "Should receipts be their own MFE?" | Discussion only | How to choose MFE boundaries (team ownership, deploy cadence) vs over-splitting |

---

## 4. Monorepo structure

```
react-microfrontend/
├── apps/
│   ├── shell/          host     :3000   webpack.config.js, src/{index,bootstrap,App}.tsx
│   ├── claimant/       remote   :3001   exposes ./App, ./ClaimStatusBadge, ./ClaimHistoryTimeline
│   ├── approver/       remote   :3002   exposes ./App
│   └── finance/        remote   :3003   exposes ./App
├── packages/
│   ├── contracts/      @ec/contracts   TS types: API DTOs, remote props, event payloads, federated module typings
│   ├── auth/           @ec/auth        Zustand session store, token helpers, RequireRole, DevLoginGate
│   ├── api-client/     @ec/api-client  axios instance, Bearer interceptor, ApiError, 401 → logout
│   ├── ui/             @ec/ui          Button, Input, Select, Modal, Table, Loader, StatusBadge, ErrorAlert
│   ├── styles/         @ec/styles      theme.css: the shared Tailwind @theme (colors, type, spacing)
│   └── utils/          @ec/utils       formatMoney, formatDate, saveBlob, events helper
├── experiments/
│   └── build-time/     tiny host that installs a widget as a package (Phase 6 comparison)
├── docs/learning/      one note per phase (concepts in your own words)
├── PLAN.md  STEPS.md  CLAUDE.md  README.md
├── package.json (npm "workspaces")  tsconfig.base.json  .gitignore
```

- **Package manager:** **npm workspaces**. The root `package.json` declares `"workspaces": ["apps/*", "packages/*"]`, and local packages are linked by version (`"@ec/ui": "*"`).
  - Watch out for **phantom dependencies**: npm hoists packages to the root `node_modules`, so an app can import a package it never declared, and that breaks when the app is built on its own. Rule: every app declares every package it imports.
  - pnpm (stricter) is the alternative. Turborepo or Nx are **not** needed at 4 apps.
- **Every app builds on its own:** each has its own `package.json`, `webpack.config.js` and `dev`/`build` scripts (`npm run build -w apps/claimant`). The root `npm run dev` only runs them in parallel (`concurrently`, ask first).
- **Shared code comes in as packages at build time. Only the federated pieces are shared at runtime.** This split is itself one of the lessons.

---

## 5. Technology choices

| Choice | Pick | Why / the alternative |
|---|---|---|
| Bundler | Webpack 5 + `ModuleFederationPlugin` | Required by the goal. Rspack, and Vite with `@module-federation/vite`, are mentioned as alternatives only |
| TS compile | `babel-loader` with preset-typescript, plus `tsc --noEmit` for type checks | Fast builds with separate type checks. `ts-loader` is the alternative |
| Router | React Router v8 (library mode: `BrowserRouter`, `Routes`) | Shell `/claims/*` + remote nested `<Routes>`. Shared as a singleton |
| State | **Zustand** | A store exists outside React, so a singleton store shared through MF just works, with no `<Provider>` per remote root. Redux Toolkit needs a Provider and a store per tree, and is heavier for a small shared slice. Compared in the Phase 3 notes |
| HTTP | axios + small hooks per remote | The same interceptor pattern as the Vue app |
| Styling | Tailwind CSS 4: a shared theme, preflight in the Shell only, a class prefix per remote | Fast, presentable UI. Prefixes and a single preflight keep MFEs from clashing. CSS Modules are the alternative |
| Hosting | 4 × **Netlify** sites, all from one repo, each with its own base directory | Each site has its own URL, deploys, rollback and `_headers` file for caching. Netlify's CDN is a good fit for the cache lessons. The backend stays on Render |

New libraries beyond this list are asked about first, one by one, with their purpose.

---

## 6. Integration strategy

1. **Module-level (route) integration:** each remote exposes `./App`, a component that renders its own `<Routes>`. The Shell lazy-loads it with `React.lazy(() => import('claimant/App'))` inside `<ErrorBoundary><Suspense>`.
2. **Component-level integration:**
   - Phase 1, "hello world": Claimant exposes `./ClaimStatusBadge` and the Shell renders it.
   - Phase 3, the real case: Claimant exposes `./ClaimHistoryTimeline`, and Approver and Finance render it on their claim detail pages (remote → remote).
   - This is compared with the same thing done as an `@ec/ui` package component.
3. **Shared deps:** `react`, `react-dom`, `react-router`, `zustand` and `@ec/auth` are `singleton: true` with `requiredVersion`. Phase 6 then breaks the version rules on purpose to see the warnings and errors.
4. **Remote URLs:**
   - Phases 1–4: static `remotes` in the Shell's webpack config, read from env (`CLAIMANT_URL`…).
   - Phase 5: loaded **at runtime** from `remotes.json`, so moving a remote never needs a Shell rebuild.

---

## 7. Authentication and state sharing

**Flow**
1. The Shell shows `/login` and calls `POST /auth/login`.
2. `useAuthStore.setSession({ token, user })` stores the token in memory and `sessionStorage`.
3. The Shell's `RoleRedirect` sends the user to their section: claimant → `/claims`, approver → `/approvals`, finance → `/finance`.
4. The Shell's `<RequireRole role="CLAIMANT">` wraps `/claims/*` and the others. A wrong role goes back to the user's own home.
5. Remotes import `@ec/api-client`. Because `@ec/auth` is a **shared singleton**, they get the *same* store instance the Shell filled. They never log in and never touch the token directly.
6. Any 401, or the expiry timer, runs `logout()`: clear the store and storage, dispatch `auth:logout`, and send the user to `/login?reason=expired`.
7. The backend still checks every request. Frontend guards are only for UX. Phase 4 includes the "tamper with the role in DevTools, get a 403" demo.

**Why a shared singleton store, and not window globals or props-only**

| Option | Pros | Cons |
|---|---|---|
| Props (Shell passes `user`/`getToken` to `<App>`) | Explicit contract, easy to test | Every nested consumer needs it threaded down, and standalone mode must fake it |
| `window.__AUTH__` global | Trivial | No types, anything can overwrite it, globals leak |
| **Shared singleton package (chosen)** | Typed, reactive, one source of truth | If the share config is wrong you silently get **two** stores (a classic MF bug, shown on purpose in Phase 3) |
| httpOnly cookie | Safest against XSS | Needs backend changes (cookie auth, CSRF): out of scope, explained only |

The remote's `App` also receives a small typed props contract (`basename`, `onNavigate?`), so the coupling stays explicit.

**State rule:** the shared store holds the **session only** (and later one tiny UI slice for the demo). Business data stays in each remote. Phase 3 notes explain why a big global store couples deploys.

---

## 8. Communication

| Mechanism | Example in this POC | Use when |
|---|---|---|
| Custom events (`window.dispatchEvent`) | Claimant fires `claim:submitted` → the Shell shows a toast. Approver fires `approval:decided` → the Shell refreshes its nav badge | Fire-and-forget notices; the sender doesn't care who listens |
| Shared store | `auth` user/session read by every MFE | Long-lived state that many MFEs read |
| Backend-driven | Approver refetches `GET /approvals` on focus or on an interval; Finance refetches approved claims | Business truth crosses **users**. Events only reach one tab of one user |

The event names and payload types live in `@ec/contracts`, with one typed `emit`/`on` helper. That is the contract between teams.

**Demo:** use 2 tabs. `sessionStorage` is per tab, so you can log in as asha in one tab and ravi in the other on the same origin.

---

## 9. Routing

| URL | Owner | Page |
|---|---|---|
| `/login` | Shell | login |
| `/` | Shell | redirect by role |
| `/claims`, `/claims/new`, `/claims/:id`, `/claims/:id/edit` | Claimant | dashboard + my claims, create, detail, editor (line items, receipts) |
| `/approvals`, `/approvals/history`, `/approvals/claims/:id` | Approver | queue, decided claims, review + approve/reject |
| `/finance`, `/finance/claims`, `/finance/claims/:id`, `/finance/export` | Finance | dashboard, approved claims, detail, CSV export |
| `*` | Shell | 404 |

The Shell declares `path="/claims/*"`, and the Claimant's `<Routes>` uses relative paths. Standalone, a remote wraps itself in its own `BrowserRouter`; inside the Shell it doesn't. This is the standalone-vs-mounted split in each remote's `bootstrap.tsx`.

---

## 10. Local setup

| App | Port | Standalone? |
|---|---|---|
| shell | 3000 | yes; a remote that is down shows the fallback |
| claimant | 3001 | yes, with the dev login gate |
| approver | 3002 | yes |
| finance | 3003 | yes |

**Dev first, then host.** Phases 1–4 run everything on localhost. Each app runs on its own port, and they're combined because the Shell points at `localhost:300X/remoteEntry.js`. Phase 5 deploys each app as its own Netlify site, and the Shell is then pointed at the Netlify URLs through `remotes.json`. The integration doesn't change; only the URLs do.

**API:** every dev server proxies `/api/*` → `https://expense-claims-and-reimbursement.onrender.com/*`. The client's base URL is `/api` in dev and the full backend URL in prod.

You can also run the local backend (port 4000, Neon `dev` branch); then only the proxy target changes.

---

## 11. Limitations (accepted for this POC)

- Logout doesn't revoke the JWT on the server; the token stays valid until it expires.
- There is no silent refresh. You log in again after an hour.
- Remotes are trusted code. Any remote can read the token, because they share one page. That is a real MFE security consideration, covered in Phase 6.
- The free tier has cold starts, so the first load after idle is slow. The Shell's error/loading UI must handle it.
