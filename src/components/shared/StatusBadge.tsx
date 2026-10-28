import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type StatusType = "open" | "paid" | "partially_paid" | "overdue" | "pending" | "on_hold" | "draft" | "active" | "inactive" | "confirmed" | "cancelled" | "approved"

const statusConfig: Record<StatusType, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-blue-50 text-blue-600 border-blue-200" },
  paid: { label: "Paid", className: "bg-green-50 text-green-600 border-green-200" },
  partially_paid: { label: "Partially Paid", className: "bg-amber-50 text-amber-600 border-amber-200" },
  overdue: { label: "Overdue", className: "bg-red-50 text-red-600 border-red-200" },
  pending: { label: "Pending", className: "bg-yellow-50 text-yellow-600 border-yellow-200" },
  on_hold: { label: "On Hold", className: "bg-gray-50 text-gray-500 border-gray-200" },
  draft: { label: "Draft", className: "bg-gray-50 text-gray-500 border-gray-200" },
  active: { label: "Active", className: "bg-green-50 text-green-600 border-green-200" },
  inactive: { label: "Inactive", className: "bg-gray-50 text-gray-500 border-gray-200" },
  confirmed: { label: "Confirmed", className: "bg-green-50 text-green-600 border-green-200" },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-600 border-red-200" },
  approved: { label: "Approved", className: "bg-green-50 text-green-600 border-green-200" },
}

interface StatusBadgeProps {
  status: StatusType
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, className: "bg-gray-50 text-gray-500" }
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", config.className, className)}>
      {config.label}
    </Badge>
  )
}
