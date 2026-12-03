# Phase 1 — Module Federation basics

What was built: a monorepo with two webpack apps. **Claimant** (remote, :3001) exposes
`ClaimStatusBadge`; **Shell** (host, :3000) loads it at runtime. Both share one copy of React.

## 1. The mental model

A microfrontend is an app that is **built and deployed on its own**, but **runs inside another app's
page**. Module Federation (MF) is the webpack 5 feature that makes this work: one build can `import`
code from another build **at runtime**, over HTTP, without the code being in its bundle.

```
Browser at :3000
 ├─ main.js (Shell)                       ← the Shell's own code
 ├─ http://localhost:3001/remoteEntry.js  ← Claimant's "menu" (the container)
 └─ http://localhost:3001/<chunk>.js      ← the badge code, downloaded only when rendered
```

| Term | Meaning |
|---|---|
| **Host** | The app that consumes remote code (Shell). Configured with `remotes`. |
| **Remote** | The app that offers code (Claimant). Configured with `exposes` and `filename`. |
| **Container** | The object a remote creates at runtime (`window.claimant`). It has two methods: `init(shareScope)` and `get('./ClaimStatusBadge')`. |
| **remoteEntry.js** | A small file that creates the container. It holds the list of exposed modules and shared libraries, **not** their code. |
| **Share scope** | A runtime registry where every app lists the shared libraries it can provide (React 19.3.1, …). Apps pick one copy from it. |

## 2. Remote config (Claimant)

```js
output: { publicPath: 'auto' },
new HtmlWebpackPlugin({ template: './public/index.html', excludeChunks: ['claimant'] }),
new ModuleFederationPlugin({
  name: 'claimant',                    // global name of the container + name of its entry chunk
  filename: 'remoteEntry.js',          // the file hosts download
  exposes: { './ClaimStatusBadge': './src/components/ClaimStatusBadge' }, // the public API
  shared: { react: { singleton: true, requiredVersion: '^19.3.1' }, /* react-dom same */ },
}),
devServer: { headers: { 'Access-Control-Allow-Origin': '*' } },
```

- **`publicPath: 'auto'`**: chunks load from wherever `remoteEntry.js` came from. With `'/'`, the
  Shell would ask **:3000** for the Claimant's chunks and get a 404.
- **`excludeChunks`**: MF creates an extra entry chunk named after `name`. The standalone page
  (:3001) doesn't need it, so it is left out of `index.html`.
- **`exposes`**: only what is listed here can be reached from outside. Everything else stays private.
- **CORS header**: the Shell's page (:3000) fetches files from another origin (:3001).

## 3. Host config (Shell)

```js
remotes: { claimant: 'claimant@http://localhost:3001/remoteEntry.js' },
//         ↑ alias     ↑ global name  ↑ where to download the container
```

```tsx
const ClaimStatusBadge = lazy(() => import('claimant/ClaimStatusBadge'))
<Suspense fallback={<span>Loading badge…</span>}><ClaimStatusBadge status="APPROVED" /></Suspense>
```

- `import('claimant/…')` is **not** resolved at build time. Webpack turns it into: download
  remoteEntry.js → `init` → `get('./ClaimStatusBadge')` → download the chunk.
- `lazy` + `Suspense` because that is a network request. The exposed module must have a
  **default export** for `lazy`.
- **`src/types/remotes.d.ts`** declares the module's types, because TypeScript can't see code on
  another server. It's an ambient file: no imports needed, `tsconfig` `include: ["src"]` picks it up.
  (It moves to `@ec/contracts` in Phase 3.)

## 4. The async bootstrap

```ts
// index.ts
import('./bootstrap') // bootstrap.tsx does createRoot(...).render(<App />)
```

The entry file only makes an async import. That async gap gives MF time to load remoteEntry files
and agree on shared versions **before** any code needs React.
If you write `import './bootstrap'` instead, you get
**"Shared module is not available for eager consumption"**.

## 5. Sharing React as a singleton

React keeps module-level state (the hooks dispatcher). Two copies on one page → **"Invalid hook call"**.

| Option | Effect |
|---|---|
| `singleton: true` | Only one copy is ever loaded. On a version mismatch, a console warning (not a second copy). |
| `requiredVersion` | The range this app supports. Read from `package.json` so it never drifts. |
| `strictVersion: true` | Throws instead of warning on mismatch. |
| `eager: true` | Puts the library in the initial bundle. No bootstrap needed, but every app ships its own copy. Avoid. |

Proof: in the Network tab on :3000, React loads once from :3000. :3001 serves only `remoteEntry.js`
and the badge chunk.

## 6. npm workspaces vs MF `shared`

|  | npm workspaces | MF `shared` |
|---|---|---|
| When | Install time | Runtime, in the browser |
| What it shares | One `node_modules` and one lockfile | One loaded copy of a library on the page |
| Configured in | Root `package.json` | Each app's `webpack.config.js` |

They solve different problems; you need both.

## 7. Dev-loop rules

| You changed | What to do |
|---|---|
| A remote's source file | It rebuilds automatically. Reload the **Shell** page (HMR doesn't cross apps). |
| The Shell's source | HMR updates it on its own. |
| Any `webpack.config.js` | **Restart** that dev server; it doesn't reload its config. |

## 8. Errors met in this phase

| Error | Cause | Fix |
|---|---|---|
| `ScriptExternalLoadError: Loading script failed (…:3001/remoteEntry.js)` | The remote isn't running, or is running an old config with no MF | Start or restart the remote |
| 404 for remote chunks on :3000 | Remote's `publicPath` is `'/'` | `publicPath: 'auto'` |
| `Shared module is not available for eager consumption` | No async bootstrap | `index.ts` → `import('./bootstrap')` |
| `Invalid hook call` | Two copies of React | `singleton: true` on both sides |
| Standalone remote page also loads `remoteEntry.js` | HtmlWebpackPlugin injects every entry chunk | `excludeChunks: ['<name>']` |

## Check yourself

1. What is inside `remoteEntry.js`, and what isn't?
2. Why does the remote need `publicPath: 'auto'` but the Shell can use `'/'`?
3. What happens, step by step, when the Shell first renders `<ClaimStatusBadge />`?
4. Why does `import './bootstrap'` break things, but `import('./bootstrap')` doesn't?
5. Two remotes declare `react ^19.3.1` and `^18.0.0`, both `singleton`. What loads, and what do you see?
