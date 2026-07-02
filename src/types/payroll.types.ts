export type PayrollEntryStatus = "Not Yet Approved" | "Approved" | "Paid"

export interface PayrollEmployeeLine {
  id: string
  employeeId?: string
  /** Employee No. shown on the payroll detail (e.g. "20220304_001", "2001") */
  employeeNo?: string
  name: string
  position?: string
  /** Department label — often blank in legacy data */
  department?: string
  /** Payroll (bank) account the salary is paid into — often blank in legacy data */
  payrollAccount?: string
  // --- Earnings components (shown line-by-line on the payslip) ---
  basicSalary: number
  positionAllowance: number
  otherAllowance: number
  /** Overtime pay */
  overtime?: number
  /** Annual allowance */
  annualAllowance?: number
  /** Seniority allowance */
  seniorityAllowance?: number
  /** Bonus */
  bonus?: number
  // --- Deduction components ---
  advancedPayment: number
  withholdingTax: number
  /** Loan repayment deduction */
  loan?: number
  otherDeduction: number
  /** Per-employee gross earnings total (authoritative — sum of the earnings components above) */
  earnings: number
  /** Per-employee deductions total (authoritative — sum of the deduction components above) */
  deductions: number
  /** earnings - deductions */
  netSalary: number
}

/**
 * One row in the Payroll Book register. Mirrors V1's flat-entry model:
 * each entry corresponds to one payroll run (which may cover one or many employees).
 */
export interface PayrollEntry {
  id: string
  date: string                  // entry creation date (DD-MM-YYYY)
  monthYear: string             // payroll period (MM-YYYY)
  type: "Salary" | "Salary & SIP(Seniority Indemnity Payment)" | "Bonus"
  subject: string               // free-text label (e.g. "January Salary", "kosign", "payroll for November")
  noOfEmployees: number
  currency: "USD" | "KHR"
  totalEarnings: number
  totalDeductions: number
  netSalary: number
  remarks: string               // typically the linked Approval Ref (e.g. "VO_240506_004")
  status: PayrollEntryStatus
  approvalDocNo?: string        // set after Request Approval is submitted
  /** True once a Simple Debit Confirmation has been completed for this run. */
  debitConfirmed?: boolean
  /** Details captured at debit confirmation — shown on the read-only re-open view. */
  debitConfirmation?: {
    transactionIds: string[]
    fee: number
    total: number
  }
  employees: PayrollEmployeeLine[]
  createdBy: string
  createdAt: string             // DD-MM-YYYY
}
