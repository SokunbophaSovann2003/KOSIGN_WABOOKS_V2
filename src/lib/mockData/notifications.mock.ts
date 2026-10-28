export type NotificationType = "invoice" | "payment" | "approval" | "overdue" | "system"

export interface Notification {
  id: string
  type: NotificationType
  title: string
  description: string
  timestamp: string
  isRead: boolean
  link: string | null
}

export const mockNotifications: Notification[] = [
  {
    id: "n-001",
    type: "invoice",
    title: "New invoice received",
    description: "Invoice IV20260330002 from Mr. Rithynea is pending approval",
    timestamp: "2026-04-10T08:00:00Z",
    isRead: false,
    link: "/sales/invoice",
  },
  {
    id: "n-002",
    type: "overdue",
    title: "Overdue invoice alert",
    description: "Invoice IV20260311005 from ACLEDA BANK PLC. is overdue",
    timestamp: "2026-04-09T14:30:00Z",
    isRead: false,
    link: "/sales/invoice",
  },
  {
    id: "n-003",
    type: "approval",
    title: "Expense approval required",
    description: "Sok Dara submitted an expense request for $250.00",
    timestamp: "2026-04-09T10:00:00Z",
    isRead: false,
    link: "/expenses/approvals",
  },
  {
    id: "n-004",
    type: "payment",
    title: "Payment received",
    description: "Cambodia Brewery paid $45,000.00 for invoice IV20260326001",
    timestamp: "2026-04-08T16:00:00Z",
    isRead: false,
    link: "/sales/invoice",
  },
  {
    id: "n-005",
    type: "invoice",
    title: "Quotation approved",
    description: "Quotation Q-20260315001 has been approved by ACLEDA Bank",
    timestamp: "2026-04-08T09:00:00Z",
    isRead: true,
    link: "/sales/quotation",
  },
  {
    id: "n-006",
    type: "overdue",
    title: "Bill payment overdue",
    description: "Bill from Smart Axiata is 5 days overdue — $2,350.00",
    timestamp: "2026-04-07T08:00:00Z",
    isRead: true,
    link: "/purchases/bill",
  },
  {
    id: "n-007",
    type: "system",
    title: "System update completed",
    description: "WABOOKS has been updated to the latest version",
    timestamp: "2026-04-06T12:00:00Z",
    isRead: true,
    link: null,
  },
  {
    id: "n-008",
    type: "payment",
    title: "Payment confirmed",
    description: "Payment of $1,200.00 to K.O.S.I.G.N has been processed",
    timestamp: "2026-04-05T11:00:00Z",
    isRead: true,
    link: "/purchases/bill",
  },
  {
    id: "n-009",
    type: "approval",
    title: "Payroll approved",
    description: "March 2026 payroll for 10 employees has been approved",
    timestamp: "2026-04-04T15:00:00Z",
    isRead: true,
    link: "/banking/payroll-book",
  },
  {
    id: "n-010",
    type: "invoice",
    title: "Invoice sent",
    description: "Invoice IV20260330001 was sent to 2020JUN LOGISTICS",
    timestamp: "2026-04-03T09:30:00Z",
    isRead: true,
    link: "/sales/invoice",
  },
  {
    id: "n-011",
    type: "system",
    title: "Backup completed",
    description: "Daily backup completed successfully at 02:00 AM",
    timestamp: "2026-04-02T02:00:00Z",
    isRead: true,
    link: null,
  },
  {
    id: "n-012",
    type: "overdue",
    title: "Receipt overdue",
    description: "Receipt R-20260326001 from HANAN is overdue by 14 days",
    timestamp: "2026-04-01T08:00:00Z",
    isRead: true,
    link: "/expenses/receipts",
  },
  {
    id: "n-013",
    type: "payment",
    title: "Refund processed",
    description: "Refund of $500.00 issued to Monita for invoice IV20260326001",
    timestamp: "2026-03-31T14:00:00Z",
    isRead: true,
    link: "/sales/invoice",
  },
]
