// Shell root component (layout and routes come in Phase 2)
import { lazy, Suspense } from 'react'

// Federated import: 'claimant/...' is resolved at runtime from the Claimant's remoteEntry.js.
// lazy() turns the async import into a component that loads on first render.
const ClaimStatusBadge = lazy(() => import('claimant/ClaimStatusBadge'))

export function App() {
  return (
    <main>
      <h1>Shell</h1>
      <p>Host application: it will load the Claimant, Approver and Finance remotes.</p>

      <h2>Component from the Claimant remote</h2>
      {/* Suspense shows the fallback while remoteEntry.js and the badge chunk download */}
      <Suspense fallback={<span>Loading badge…</span>}>
        <ClaimStatusBadge status="APPROVED" /> <ClaimStatusBadge status="REJECTED" />
      </Suspense>
    </main>
  )
}
