import { mockPayrolls, savePayrolls } from "@/lib/mockData/payrolls.mock"
import type { PayrollEntry, PayrollEmployeeLine } from "@/types/payroll.types"
import { normalizePayrollType } from "@/lib/payroll-book-upload-template"

/** One raw employee line as carried in from an uploaded spreadsheet row. */
export interface UploadPayrollEmployee {
  employeeId?: string
  name: string
  position: string
  basicSalary: number
  positionAllowance: number
  otherAllowance: number
  advancedPayment: number
  withholdingTax: number
  otherDeduction: number
}

/** Round to whole numbers for KHR, 2 decimals for USD. */
function roundCurrency(value: number, currency: "USD" | "KHR"): number {
  if (currency === "KHR") return Math.round(value)
  return Math.round(value * 100) / 100
}

/**
 * Multi-line payroll-run creation used by the Excel bulk-upload screen.
 * Each uploaded group (one header + N employee rows) becomes one payroll entry;
 * per-employee earnings/deductions/net and run totals are derived here.
 */
export async function createPayrollEntry(data: {
  date: string
  monthYear: string
  type: string
  subject: string
  currency: "USD" | "KHR"
  remarks: string
  employees: UploadPayrollEmployee[]
}): Promise<PayrollEntry> {
  await new Promise((resolve) => setTimeout(resolve, 120))

  const employees: PayrollEmployeeLine[] = data.employees.map((e, i) => {
    const earnings = roundCurrency(e.basicSalary + e.positionAllowance + e.otherAllowance, data.currency)
    const deductions = roundCurrency(e.advancedPayment + e.withholdingTax + e.otherDeduction, data.currency)
    const netSalary = roundCurrency(earnings - deductions, data.currency)
    return {
      id: `e${i + 1}`,
      employeeId: e.employeeId,
      name: e.name,
      position: e.position,
      basicSalary: e.basicSalary,
      positionAllowance: e.positionAllowance,
      otherAllowance: e.otherAllowance,
      advancedPayment: e.advancedPayment,
      withholdingTax: e.withholdingTax,
      otherDeduction: e.otherDeduction,
      earnings,
      deductions,
      netSalary,
    }
  })

  const totalEarnings = roundCurrency(employees.reduce((s, e) => s + e.earnings, 0), data.currency)
  const totalDeductions = roundCurrency(employees.reduce((s, e) => s + e.deductions, 0), data.currency)
  const netSalary = roundCurrency(totalEarnings - totalDeductions, data.currency)

  const newEntry: PayrollEntry = {
    id: `up-${mockPayrolls.length + 1}-${data.subject || "payroll"}`,
    date: data.date,
    monthYear: data.monthYear,
    type: normalizePayrollType(data.type) as PayrollEntry["type"],
    subject: data.subject,
    noOfEmployees: employees.length,
    currency: data.currency,
    totalEarnings,
    totalDeductions,
    netSalary,
    remarks: data.remarks,
    status: "Not Yet Approved",
    employees,
    createdBy: "Admin",
    createdAt: data.date,
  }

  mockPayrolls.unshift(newEntry)
  savePayrolls()
  return newEntry
}
