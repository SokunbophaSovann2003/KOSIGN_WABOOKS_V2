// Notification taxonomy covers the in-scope business workflow:
// 4 domains × 11 event types (Invoice / Bill / Approval / Payroll).
// Out-of-scope sources (Board "new article", system/backup, tax-accountant,
// and the mobile push-notification settings screen) are intentionally excluded
// — see CLAUDE.md §3.

export type NotificationType =
  | "invoice" // Sales — invoices
  | "bill" // Purchase — bills/expenses
  | "approval" // Approval workflow
  | "payroll" // Payroll

// Maps 1:1 to the setting IDs the user can toggle in Mobile Notification settings.
export type NotificationEvent =
  | "inv_new"
  | "inv_payment"
  | "inv_overdue"
  | "bill_new"
  | "bill_due"
  | "bill_overdue"
  | "appr_new"
  | "appr_approved"
  | "appr_rejected"
  | "pay_processed"
  | "pay_slip"

export interface Notification {
  id: string
  type: NotificationType
  event: NotificationEvent
  title: string
  description: string
  timestamp: string
  isRead: boolean
  link: string | null
}

export const mockNotifications: Notification[] = [
  // ── Invoice (Sales) ──────────────────────────────────────────────
  // Links deep-link to the exact record (?view=<docNo>) so clicking opens its
  // detail directly. Doc numbers / contacts / amounts match invoices.mock.
  {
    id: "n-001",
    type: "invoice",
    event: "inv_new",
    title: "New invoice issued",
    description:
      "Invoice IV20260330002 for $789.24 to Mr. Rithynea has been created",
    timestamp: "2026-04-10T08:00:00Z",
    isRead: false,
    link: "/sales/invoice?view=IV20260330002",
  },
  {
    id: "n-002",
    type: "invoice",
    event: "inv_payment",
    title: "Invoice paid",
    description: "Monita paid $44.00 for invoice IV20260326001",
    timestamp: "2026-04-09T16:00:00Z",
    isRead: false,
    link: "/sales/invoice?view=IV20260326001",
  },
  {
    id: "n-003",
    type: "invoice",
    event: "inv_overdue",
    title: "Invoice overdue",
    description:
      "Invoice IV20260311005 to ACLEDA BANK PLC. is overdue — $245.00",
    timestamp: "2026-04-09T09:00:00Z",
    isRead: false,
    link: "/sales/invoice?view=IV20260311005",
  },

  // ── Approval ─────────────────────────────────────────────────────
  {
    id: "n-004",
    type: "approval",
    event: "appr_new",
    title: "Approval requested",
    description:
      "Expense approval VO_240611_001 from Chou Kimleng (៛5,555) needs your review",
    timestamp: "2026-04-09T07:30:00Z",
    isRead: false,
    link: "/expenses/approvals?view=VO_240611_001",
  },
  {
    id: "n-005",
    type: "approval",
    event: "appr_approved",
    title: "Approval completed",
    description: "Expense approval VO_241224_002 (CSC, $22.00) was approved",
    timestamp: "2026-04-08T14:20:00Z",
    isRead: true,
    link: "/expenses/approvals?view=VO_241224_002",
  },
  {
    id: "n-006",
    type: "approval",
    event: "appr_rejected",
    title: "Approval returned",
    description:
      "Expense approval VO_240506_001 (៛45,530) was returned by the approver",
    timestamp: "2026-04-08T10:05:00Z",
    isRead: true,
    link: "/expenses/approvals?view=VO_240506_001",
  },

  // ── Bill (Purchase) ──────────────────────────────────────────────
  {
    id: "n-007",
    type: "bill",
    event: "bill_new",
    title: "New bill recorded",
    description:
      "Bill BL-20260401001 from 2020JUN LOGISTICS for $133.10 has been recorded",
    timestamp: "2026-04-07T13:00:00Z",
    isRead: true,
    link: "/purchases/bill?view=BL-20260401001",
  },
  {
    id: "n-008",
    type: "bill",
    event: "bill_due",
    title: "Bill due soon",
    description:
      "Bill BL-20260401003 from K.O.S.I.G.N (Cambodia) is due for payment",
    timestamp: "2026-04-07T08:00:00Z",
    isRead: true,
    link: "/purchases/bill?view=BL-20260401003",
  },
  {
    id: "n-009",
    type: "bill",
    event: "bill_overdue",
    title: "Bill overdue",
    description:
      "Bill BL-20260401002 from K.O.S.I.G.N (Cambodia) — $248.39 — is past its due date",
    timestamp: "2026-04-06T08:00:00Z",
    isRead: true,
    link: "/purchases/bill?view=BL-20260401002",
  },

  // ── Payroll ──────────────────────────────────────────────────────
  // Payroll Book has no per-record detail view, so these open the book itself.
  {
    id: "n-012",
    type: "payroll",
    event: "pay_processed",
    title: "Payroll processed",
    description:
      "March 2026 payroll for 10 employees (៛48,750,000) has been processed",
    timestamp: "2026-04-04T15:00:00Z",
    isRead: true,
    link: "/banking/payroll-book",
  },
  {
    id: "n-013",
    type: "payroll",
    event: "pay_slip",
    title: "Payslips sent",
    description:
      "Payslips for March 2026 were emailed to 10 subscribed employees",
    timestamp: "2026-04-04T15:05:00Z",
    isRead: true,
    link: "/banking/payroll-book",
  },
]
