export type ApprovalStatus = "Pending" | "Approved"

export interface ApprovalLineItem {
  id: string
  purposeAccount: string
  contact: string
  description: string
  amountKHR: number
  amountUSD: number
}

/**
 * Payroll-specific payload — populated when an approval is created from
 * Payroll Book → Request Approval. Drives the No. of Employees panel
 * (Basic Salary / Allowances / Deductions / Net Salary breakdown).
 */
export interface PayrollApprovalEmployeeBreakdown {
  earnings: { label: string; amount: number }[]
  deductions: { label: string; amount: number }[]
}

export interface PayrollApprovalPayload {
  employeeCount: number
  currency: "USD" | "KHR"
  totalEarnings: number
  totalDeductions: number
  netSalary: number
  /** Aggregate breakdown across all selected employees. */
  breakdown: PayrollApprovalEmployeeBreakdown
}

/**
 * Frozen copy of the Approval print format (Settings → Environment for Payments) captured at
 * the moment an approval is created. The printed voucher renders from this snapshot, so editing
 * the settings afterwards does NOT change already-created approvals — only new ones pick up the
 * new format. Absent on legacy/seed records → the print falls back to the current live settings.
 */
export interface ApprovalFormatSnapshot {
  useApprovalTable: boolean
  blocks: number
  columnLabels: string[]
  signers: string[]
  showLogo: boolean
  showDrafter: boolean
}

export interface Approval {
  id: string
  documentType: string
  documentNo: string
  title: string
  subject: string
  expensesKHR: number
  expensesUSD: number
  date: string
  scheduledDate: string
  requestor: string
  requestType: string
  requestedDate: string
  approver: string
  totalAmountKHR: number
  totalAmountUSD: number
  status: ApprovalStatus
  description: string
  lineItems: ApprovalLineItem[]
  attachments: string[]
  ownerId: string
  approvedBy?: string
  approvedAt?: string
  /** Set when this approval was created from Payroll Book Request Approval. */
  payrollPayload?: PayrollApprovalPayload
  /** Print-format snapshot frozen at creation time (see ApprovalFormatSnapshot). */
  printFormat?: ApprovalFormatSnapshot
}

const approvalsSeed: Approval[] = [
  { id: "1", ownerId: "Admin", documentType: "Approval", documentNo: "VO_241224_002", title: "CSC", subject: "CSC", expensesKHR: 0, expensesUSD: 22.00, date: "24-12-2024", scheduledDate: "24-12-2024", requestor: "Heng Hab", requestType: "Expense approval", requestedDate: "24-12-2024", approver: "Kol Boran", totalAmountKHR: 0, totalAmountUSD: 22.00, status: "Approved", approvedBy: "Admin", approvedAt: "24-12-2024 09:15", description: "", lineItems: [{ id: "1", purposeAccount: "Supplies", contact: "KOSIGN Cambodia", description: "Office supplies", amountKHR: 0, amountUSD: 22.00 }], attachments: [] },
  { id: "2", ownerId: "Admin", documentType: "Approval", documentNo: "VO_241224_001", title: "KOSIGN", subject: "KOSIGN", expensesKHR: 0, expensesUSD: 50.00, date: "24-12-2024", scheduledDate: "24-12-2024", requestor: "Heng Hab", requestType: "Expense approval", requestedDate: "24-12-2024", approver: "Kol Boran", totalAmountKHR: 0, totalAmountUSD: 50.00, status: "Approved", approvedBy: "Admin", approvedAt: "24-12-2024 10:30", description: "", lineItems: [{ id: "1", purposeAccount: "Employee Benefits", contact: "KOSIGN Cambodia", description: "Team lunch", amountKHR: 0, amountUSD: 50.00 }], attachments: [] },
  { id: "3", ownerId: "Admin", documentType: "Expense Approval", documentNo: "VO_240611_001", title: "Hhhh", subject: "Hhhh", expensesKHR: 5555, expensesUSD: 0, date: "11-06-2024", scheduledDate: "11-06-2024", requestor: "Chou Kimleng", requestType: "Expense approval", requestedDate: "11-06-2024", approver: "", totalAmountKHR: 5555, totalAmountUSD: 0, status: "Pending", description: "", lineItems: [], attachments: [] },
  { id: "4", ownerId: "Admin", documentType: "Expense Approval", documentNo: "VO_240506_005", title: "EXPENSE TETS", subject: "EXPENSE TETS", expensesKHR: 0, expensesUSD: 70.00, date: "06-05-2024", scheduledDate: "06-05-2024", requestor: "Roth Nak", requestType: "Expense approval", requestedDate: "06-05-2024", approver: "", totalAmountKHR: 0, totalAmountUSD: 70.00, status: "Pending", description: "Test expense", lineItems: [{ id: "1", purposeAccount: "Travel Expenses", contact: "", description: "Business trip", amountKHR: 0, amountUSD: 70.00 }], attachments: [] },
  {
    id: "5", ownerId: "Admin", documentType: "Payroll Approval", documentNo: "VO_240506_004", title: "PAYROLL HENG", subject: "PAYROLL HENG",
    expensesKHR: 0, expensesUSD: 847.00, date: "06-05-2024", scheduledDate: "06-05-2024", requestor: "Roth Nak",
    requestType: "Payroll approval", requestedDate: "06-05-2024", approver: "", totalAmountKHR: 0, totalAmountUSD: 847.00,
    status: "Pending", description: "May 2024 payroll", lineItems: [], attachments: [],
    payrollPayload: {
      employeeCount: 1, currency: "USD",
      totalEarnings: 890, totalDeductions: 43, netSalary: 847,
      breakdown: {
        earnings: [
          { label: "Basic Salary", amount: 750 },
          { label: "Position Allowance", amount: 140 },
        ],
        deductions: [
          { label: "Withholding TAX", amount: 28 },
          { label: "Advanced Payment", amount: 15 },
        ],
      },
    },
  },
  { id: "6", ownerId: "Admin", documentType: "Approval", documentNo: "VO_240506_002", title: "post twstr", subject: "post twstr", expensesKHR: 0, expensesUSD: 120.00, date: "06-05-2024", scheduledDate: "06-05-2024", requestor: "Sum Taimo", requestType: "Expense approval", requestedDate: "06-05-2024", approver: "", totalAmountKHR: 0, totalAmountUSD: 120.00, status: "Pending", description: "", lineItems: [{ id: "1", purposeAccount: "Fee & Charges", contact: "", description: "Post and twitter fees", amountKHR: 0, amountUSD: 120.00 }], attachments: [] },
  { id: "7", ownerId: "Admin", documentType: "Approval", documentNo: "VO_240506_001", title: "Approval", subject: "Approval", expensesKHR: 45530, expensesUSD: 0, date: "06-05-2024", scheduledDate: "06-05-2024", requestor: "Sum Taimo", requestType: "Expense approval", requestedDate: "06-05-2024", approver: "", totalAmountKHR: 45530, totalAmountUSD: 0, status: "Pending", description: "", lineItems: [], attachments: [] },
  { id: "8", ownerId: "Admin", documentType: "Bill Approval", documentNo: "VO_240419_001", title: "Tydd", subject: "Tydd", expensesKHR: 45530, expensesUSD: 0, date: "19-04-2024", scheduledDate: "27-04-2024", requestor: "Chou Kimleng", requestType: "Bill approval", requestedDate: "19-04-2024", approver: "", totalAmountKHR: 45530, totalAmountUSD: 0, status: "Pending", description: "", lineItems: [], attachments: [] },
  { id: "9", ownerId: "Admin", documentType: "Approval", documentNo: "VO_240418_001", title: "Prod_Appr", subject: "Prod_Appr", expensesKHR: 0, expensesUSD: 10.00, date: "18-04-2024", scheduledDate: "18-04-2024", requestor: "Roth Nak", requestType: "Expense approval", requestedDate: "18-04-2024", approver: "", totalAmountKHR: 0, totalAmountUSD: 10.00, status: "Approved", approvedBy: "Admin", approvedAt: "18-04-2024 14:22", description: "", lineItems: [], attachments: [] },
  { id: "10", ownerId: "Admin", documentType: "Approval", documentNo: "VO_240410_002", title: "How are not long", subject: "How are not long", expensesKHR: 56000, expensesUSD: 0, date: "10-04-2024", scheduledDate: "30-04-2024", requestor: "Chou Kimleng", requestType: "Expense approval", requestedDate: "10-04-2024", approver: "", totalAmountKHR: 56000, totalAmountUSD: 0, status: "Pending", description: "", lineItems: [], attachments: [] },
]

import { createPersistedArray } from "@/lib/api/persisted-store"

const approvalsPersist = createPersistedArray<Approval>("wabooks-approvals", approvalsSeed, 5)

export const mockApprovals: Approval[] = approvalsPersist.data
export const saveApprovals = approvalsPersist.save

export function deleteApproval(id: string): boolean {
  const idx = mockApprovals.findIndex((a) => a.id === id)
  if (idx === -1) return false
  mockApprovals.splice(idx, 1)
  saveApprovals()
  return true
}

function todayDDMMYYYY(): string {
  const d = new Date()
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
}

/** Generate next document number for today: VO_YYMMDD_NNN. */
export function nextApprovalDocNo(): string {
  const d = new Date()
  const yy = String(d.getFullYear()).slice(-2)
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  const prefix = `VO_${yy}${mm}${dd}_`
  const maxSeq = mockApprovals
    .filter((a) => a.documentNo.startsWith(prefix))
    .reduce((max, a) => {
      const n = parseInt(a.documentNo.slice(prefix.length), 10)
      return Number.isFinite(n) && n > max ? n : max
    }, 0)
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`
}

export function addApproval(input: {
  title: string
  requestor: string
  requestType: string
  requestedDate?: string
  scheduledDate?: string
  approver: string
  description: string
  lineItems: ApprovalLineItem[]
  status: ApprovalStatus
  documentType?: string
}): Approval {
  const today = todayDDMMYYYY()
  const totalKHR = input.lineItems.reduce((s, li) => s + li.amountKHR, 0)
  const totalUSD = input.lineItems.reduce((s, li) => s + li.amountUSD, 0)
  const created: Approval = {
    id: `a-${Date.now()}`,
    documentType: input.documentType || "Approval",
    documentNo: nextApprovalDocNo(),
    title: input.title,
    subject: input.title,
    expensesKHR: totalKHR,
    expensesUSD: totalUSD,
    date: today,
    scheduledDate: input.scheduledDate || today,
    requestor: input.requestor,
    requestType: input.requestType,
    requestedDate: input.requestedDate || today,
    approver: input.approver,
    totalAmountKHR: totalKHR,
    totalAmountUSD: totalUSD,
    status: input.status,
    description: input.description,
    lineItems: input.lineItems,
    attachments: [],
  }
  mockApprovals.unshift(created)
  saveApprovals()
  return created
}
