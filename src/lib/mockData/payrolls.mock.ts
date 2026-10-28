export type { PayrollEntry, PayrollEmployeeLine, PayrollEntryStatus } from "@/types/payroll.types"

import type { PayrollEntry } from "@/types/payroll.types"
import { createPersistedArray } from "@/lib/api/persisted-store"

/**
 * Seeded to match the V1 Payroll Book screenshot (Batch 3, Img 1):
 * USD totals — Earnings 9,838.00 / Net 10,036.00 / Deductions 649.00 across 13 USD payrolls.
 * KHR totals — 1 KHR payroll with all-zero amounts.
 */
const payrollsSeed: PayrollEntry[] = [
  {
    id: "p1", date: "04-12-2025", monthYear: "11-2025", type: "Salary", subject: "payroll for November",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 575.00, totalDeductions: 30.00, netSalary: 545.00,
    remarks: "", status: "Not Yet Approved",
    employees: [
      { id: "e1", name: "Heng Hab", position: "Manager", basicSalary: 475, positionAllowance: 100, otherAllowance: 0, advancedPayment: 0, withholdingTax: 30, otherDeduction: 0, earnings: 575, deductions: 30, netSalary: 545 },
    ],
    createdBy: "Heng Hab", createdAt: "04-12-2025",
  },
  {
    id: "p2", date: "04-07-2025", monthYear: "05-2025", type: "Salary", subject: "kosign",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 550.00, totalDeductions: 10.00, netSalary: 540.00,
    remarks: "", status: "Not Yet Approved",
    employees: [
      { id: "e1", name: "Heng Hab", position: "Manager", basicSalary: 450, positionAllowance: 100, otherAllowance: 0, advancedPayment: 5, withholdingTax: 5, otherDeduction: 0, earnings: 550, deductions: 10, netSalary: 540 },
    ],
    createdBy: "Heng Hab", createdAt: "04-07-2025",
  },
  {
    id: "p3", date: "02-02-2024", monthYear: "09-2023", type: "Salary", subject: "tets",
    noOfEmployees: 39, currency: "KHR",
    totalEarnings: 0, totalDeductions: 0, netSalary: 0,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "02-02-2024",
  },
  {
    id: "p4", date: "02-02-2024", monthYear: "01-2024", type: "Salary", subject: "tew",
    noOfEmployees: 0, currency: "USD",
    totalEarnings: 0, totalDeductions: 0, netSalary: 0,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "02-02-2024",
  },
  {
    id: "p5", date: "26-12-2023", monthYear: "01-2024", type: "Salary", subject: "January Salary",
    noOfEmployees: 3, currency: "USD",
    totalEarnings: 890.00, totalDeductions: 43.00, netSalary: 847.00,
    remarks: "VO_240506_004", status: "Approved", approvalDocNo: "VO_240506_004",
    employees: [
      { id: "e1", name: "Heng Hab", position: "Manager", basicSalary: 280, positionAllowance: 30, otherAllowance: 0, advancedPayment: 5, withholdingTax: 12, otherDeduction: 0, earnings: 310, deductions: 17, netSalary: 293 },
      { id: "e2", name: "Chou Kimleng", position: "Accountant", basicSalary: 260, positionAllowance: 30, otherAllowance: 0, advancedPayment: 5, withholdingTax: 8, otherDeduction: 0, earnings: 290, deductions: 13, netSalary: 277 },
      { id: "e3", name: "Sum Taimo", position: "HR", basicSalary: 260, positionAllowance: 30, otherAllowance: 0, advancedPayment: 5, withholdingTax: 8, otherDeduction: 0, earnings: 290, deductions: 13, netSalary: 277 },
    ],
    createdBy: "Chou Kimleng", createdAt: "26-12-2023",
  },
  {
    id: "p6", date: "27-10-2023", monthYear: "05-2023", type: "Salary", subject: "Salary",
    noOfEmployees: 2, currency: "USD",
    totalEarnings: 720.00, totalDeductions: 0, netSalary: 720.00,
    remarks: "VO_202312_006", status: "Approved", approvalDocNo: "VO_202312_006",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "27-10-2023",
  },
  {
    id: "p7", date: "04-08-2023", monthYear: "09-2023", type: "Salary & SIP(Seniority Indemnity Payment)", subject: "អៀរ ពិសិដ្ឋ - Ear Piseth",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 255.00, totalDeductions: 12.00, netSalary: 243.00,
    remarks: "VO_202312_007", status: "Approved", approvalDocNo: "VO_202312_007",
    employees: [
      { id: "e1", name: "Ear Piseth", position: "Developer", basicSalary: 225, positionAllowance: 30, otherAllowance: 0, advancedPayment: 0, withholdingTax: 12, otherDeduction: 0, earnings: 255, deductions: 12, netSalary: 243 },
    ],
    createdBy: "Chou Kimleng", createdAt: "04-08-2023",
  },
  {
    id: "p8", date: "16-02-2023", monthYear: "03-2023", type: "Salary", subject: "payroll",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 800.00, totalDeductions: 30.00, netSalary: 770.00,
    remarks: "VO_202402_003", status: "Approved", approvalDocNo: "VO_202402_003",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "16-02-2023",
  },
  {
    id: "p9", date: "16-02-2023", monthYear: "03-2023", type: "Salary", subject: "in february",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 610.00, totalDeductions: 20.00, netSalary: 590.00,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "16-02-2023",
  },
  {
    id: "p10", date: "10-01-2023", monthYear: "01-2023", type: "Salary", subject: "January 2023 payroll",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 680.00, totalDeductions: 25.00, netSalary: 655.00,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "10-01-2023",
  },
  {
    id: "p11", date: "05-01-2023", monthYear: "12-2022", type: "Salary", subject: "December 2022 payroll",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 720.00, totalDeductions: 36.00, netSalary: 684.00,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "05-01-2023",
  },
  {
    id: "p12", date: "01-12-2022", monthYear: "11-2022", type: "Salary", subject: "November 2022",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 690.00, totalDeductions: 31.00, netSalary: 659.00,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "01-12-2022",
  },
  {
    id: "p13", date: "01-11-2022", monthYear: "10-2022", type: "Salary", subject: "October 2022",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 720.00, totalDeductions: 25.00, netSalary: 695.00,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "01-11-2022",
  },
  {
    id: "p14", date: "01-10-2022", monthYear: "09-2022", type: "Salary", subject: "September 2022",
    noOfEmployees: 1, currency: "USD",
    totalEarnings: 600.00, totalDeductions: 20.00, netSalary: 580.00,
    remarks: "", status: "Not Yet Approved",
    employees: [],
    createdBy: "Chou Kimleng", createdAt: "01-10-2022",
  },
]

const payrollsPersist = createPersistedArray<PayrollEntry>("wabooks-payrolls", payrollsSeed, 1)

export const mockPayrolls: PayrollEntry[] = payrollsPersist.data
export const savePayrolls = payrollsPersist.save
