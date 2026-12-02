// Claimant root component (its own routes come in Phase 2)
import ClaimStatusBadge from './components/ClaimStatusBadge'

export function App() {
  return (
    <main>
      <h1>Claimant</h1>
      <p>Remote application: claims, line items and receipts. Running standalone on :3001.</p>

      {/* The same component the Shell will load remotely */}
      <p>
        <ClaimStatusBadge status="DRAFT" /> <ClaimStatusBadge status="PENDING_APPROVAL" />{' '}
        <ClaimStatusBadge status="APPROVED" /> <ClaimStatusBadge status="REJECTED" />
      </p>
    </main>
  )
}
