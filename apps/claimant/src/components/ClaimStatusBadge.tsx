// Small status pill for a claim; exposed to other apps via Module Federation (./ClaimStatusBadge)

// Claim statuses from the backend (moves to @ec/contracts in Phase 3)
export type ClaimStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'

export interface ClaimStatusBadgeProps {
  status: ClaimStatus
}

// Label and colors per status (temporary inline styles; Tailwind arrives in Phase 3)
const STATUS_STYLES: Record<ClaimStatus, { label: string; color: string; background: string }> = {
  DRAFT: { label: 'Draft', color: '#374151', background: '#e5e7eb' },
  PENDING_APPROVAL: { label: 'Pending approval', color: '#92400e', background: '#fef3c7' },
  APPROVED: { label: 'Approved', color: '#065f46', background: '#d1fae5' },
  REJECTED: { label: 'Rejected', color: '#991b1b', background: '#fee2e2' },
}

// Default export: a federated module is easiest to consume with React.lazy, which needs one
export default function ClaimStatusBadge({ status }: ClaimStatusBadgeProps) {
  const style = STATUS_STYLES[status]

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 9999,
        fontSize: 12,
        fontWeight: 600,
        color: style.color,
        background: style.background,
      }}
    >
      {style.label}
    </span>
  )
}
