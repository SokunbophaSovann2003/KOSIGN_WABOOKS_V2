export type PayrollEntryStatus = "Not Yet Approved" | "Approved" | "Paid"

export interface PayrollEmployeeLine {
  id: string
  employeeId?: string
  name: string
  position?: string
  basicSalary: number
  positionAllowance: number
  otherAllowance: number
  advancedPayment: number
  withholdingTax: number
  otherDeduction: number
  /** Per-employee gross (basicSalary + positionAllowance + otherAllowance) */
  earnings: number
  /** Per-employee deductions sum (advancedPayment + withholdingTax + otherDeduction) */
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
  employees: PayrollEmployeeLine[]
  createdBy: string
  createdAt: string             // DD-MM-YYYY
}
