// Types for federated modules. TypeScript can't see the remote's code (it lives on another server),
// so the Shell declares what it expects. This is the contract with the Claimant team
// (moves to @ec/contracts in Phase 3).

declare module 'claimant/ClaimStatusBadge' {
  import type { ComponentType } from 'react'

  export type ClaimStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'

  const ClaimStatusBadge: ComponentType<{ status: ClaimStatus }>
  export default ClaimStatusBadge
}
