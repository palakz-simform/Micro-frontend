// Temporary landing page (replaced by the role redirect in Phase 4).
// Keeps the component-federation demo from step 1.5 visible.
import { lazy, Suspense } from 'react'

const ClaimStatusBadge = lazy(() => import('claimant/ClaimStatusBadge'))

export function Home() {
  return (
    <main>
      <h1>Shell</h1>
      <p>Pick a section above. Each one is a separate app loaded at runtime.</p>

      <h2>Component from the Claimant remote</h2>
      <Suspense fallback={<span>Loading badge…</span>}>
        <ClaimStatusBadge status="APPROVED" /> <ClaimStatusBadge status="REJECTED" />
      </Suspense>
    </main>
  )
}
