// Types for federated modules. TypeScript can't see the remote's code (it lives on another server),
// so the Shell declares what it expects. This is the contract with each remote team
// (moves to @ec/contracts in Phase 3).

// Route-level federation: each remote's whole section. No props: a remote reads the URL itself.
declare module 'claimant/App' {
  import type { ComponentType } from 'react'
  const App: ComponentType
  export default App
}

declare module 'approver/App' {
  import type { ComponentType } from 'react'
  const App: ComponentType
  export default App
}

declare module 'finance/App' {
  import type { ComponentType } from 'react'
  const App: ComponentType
  export default App
}

// Component-level federation: one component with a props contract
declare module 'claimant/ClaimStatusBadge' {
  import type { ComponentType } from 'react'

  export type ClaimStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'

  const ClaimStatusBadge: ComponentType<{ status: ClaimStatus }>
  export default ClaimStatusBadge
}
