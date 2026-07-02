import { cn } from "@/lib/utils"

type StatusType = "open" | "paid" | "partially_paid" | "overdue" | "pending" | "on_hold" | "draft" | "active" | "inactive" | "confirmed" | "cancelled" | "approved"

const statusConfig: Record<StatusType, { label: string; className: string }> = {
  open: { label: "Open", className: "text-blue-600" },
  paid: { label: "Paid", className: "text-green-600" },
  partially_paid: { label: "Partially Paid", className: "text-amber-600" },
  overdue: { label: "Overdue", className: "text-red-600" },
  pending: { label: "Pending", className: "text-yellow-600" },
  on_hold: { label: "On Hold", className: "text-gray-500" },
  draft: { label: "Draft", className: "text-gray-500" },
  active: { label: "Active", className: "text-green-600" },
  inactive: { label: "Inactive", className: "text-gray-500" },
  confirmed: { label: "Confirmed", className: "text-green-600" },
  cancelled: { label: "Cancelled", className: "text-red-600" },
  approved: { label: "Approved", className: "text-green-600" },
}

interface StatusBadgeProps {
  status: StatusType
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, className: "text-gray-500" }
  return (
    <span className={cn("text-xs font-medium", config.className, className)}>
      {config.label}
    </span>
  )
}
