// Claimant root component, exposed as './App' (internal routes come in step 2.3).
// Default export: the Shell loads it with React.lazy, which expects { default: Component }.
import ClaimStatusBadge from './components/ClaimStatusBadge'

export default function App() {
  return (
    <main>
      <h1>Claimant</h1>
      <p>Remote application: claims, line items and receipts. Port :3001.</p>

      {/* The same component the Shell also loads on its own as 'claimant/ClaimStatusBadge' */}
      <p>
        <ClaimStatusBadge status="DRAFT" /> <ClaimStatusBadge status="PENDING_APPROVAL" />{' '}
        <ClaimStatusBadge status="APPROVED" /> <ClaimStatusBadge status="REJECTED" />
      </p>
    </main>
  )
}
