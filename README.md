# Expense Claims — React microfrontends

A React frontend for the Expense Claims API, split into microfrontends with webpack 5 Module
Federation. Architecture: [PLAN.md](PLAN.md). Build steps: [STEPS.md](STEPS.md). Notes per phase:
[docs/learning/](docs/learning/).

| App | Role | Port |
|---|---|---|
| `apps/shell` | Host: layout, routing, auth | 3000 |
| `apps/claimant` | Remote: claims, line items, receipts | 3001 |
| `apps/approver` | Remote: approval queue, approve and reject | 3002 |
| `apps/finance` | Remote (read-only): dashboard, approved claims, CSV export | 3003 |

## Requirements

Node 24+ and npm 11+.

## Run locally

```bash
npm install                      # once, from the repo root (installs every workspace)

npm run dev -w apps/claimant     # terminal 1: start the remote first
npm run dev -w apps/shell        # terminal 2
```

- Open http://localhost:3000 for the Shell, with Claimant components loaded at runtime.
- Open http://localhost:3001 for the Claimant on its own.

After changing a remote's code, reload the Shell page. After changing any `webpack.config.js`,
restart that dev server.

## Other commands (from the root)

| Command | Does |
|---|---|
| `npm run build -w apps/<app>` | Production build into `apps/<app>/dist` |
| `npm run typecheck` | `tsc` in every workspace |
| `npm run lint` | ESLint on the whole repo |
| `npm run format` / `format:check` | Prettier |
