import * as XLSX from "xlsx-js-style"
import { toast } from "@/lib/ui/app-toast"
import type { Contact } from "@/types/contact.types"
import type { Invoice, InvoicePayment } from "@/types/invoice.types"
import type { Bill, BillPayment } from "@/types/bill.types"
import type { Receipt } from "@/types/receipt.types"
import type { Quotation } from "@/lib/mockData/quotations.mock"
import type { PurchaseOrder } from "@/lib/mockData/purchaseOrders.mock"
import type { BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import type { BankTransaction } from "@/lib/mockData/bankTransactions.mock"
import type { CashBookEntry } from "@/types/cashBook.types"
import type { Cheque } from "@/lib/mockData/cheques.mock"
import type { TimeDeposit } from "@/lib/mockData/timeDeposits.mock"
import type { Loan } from "@/lib/mockData/loans.mock"
import type { PayrollEntry, PayrollEmployeeLine } from "@/types/payroll.types"
import type {
  CreditConfirmation,
  DebitConfirmation,
} from "@/lib/mockData/creditConfirmations.mock"
import type { Approval } from "@/lib/mockData/approvals.mock"
import type { Employee } from "@/lib/mockData/employees.mock"

const HEADER_STYLE = {
  font: { bold: true },
  fill: { patternType: "solid", fgColor: { rgb: "E5E7EB" } },
  alignment: { horizontal: "center", vertical: "center" },
  border: {
    top: { style: "thin", color: { rgb: "B0B0B0" } },
    bottom: { style: "thin", color: { rgb: "B0B0B0" } },
    left: { style: "thin", color: { rgb: "B0B0B0" } },
    right: { style: "thin", color: { rgb: "B0B0B0" } },
  },
}

function applyHeaderStyle(ws: XLSX.WorkSheet, rowIndex: number, colCount: number) {
  for (let c = 0; c < colCount; c++) {
    const ref = XLSX.utils.encode_cell({ r: rowIndex, c })
    if (ws[ref]) ws[ref].s = HEADER_STYLE
  }
}

export function exportToExcel(
  rows: Record<string, unknown>[],
  fileName: string,
  sheetName = "Sheet1"
) {
  if (rows.length === 0) {
    toast.error("No data to export")
    return
  }

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  XLSX.writeFile(wb, fileName)
}

// E-Filing fields are optional on the record; mirror the Payroll screen's
// fallbacks so the exported columns are never blank.
function payrollEFiling(e: Employee) {
  return {
    citizen: e.eFiling?.citizen ?? (e.nationality === "Cambodian" ? "Cambodian" : "Foreigner"),
    employeeType: e.eFiling?.employeeType ?? "Resident",
    married: e.eFiling?.married ?? "No",
    dependentChild: e.eFiling?.dependentChild ?? 0,
    position: e.eFiling?.position ?? "Others",
  }
}

/**
 * Exports the Payroll list in the canonical legacy WABOOKS layout
 * (`Payroll_DDMMYYYY.xls`): a "Payroll" title banner (rows 1-2) + a merged blank
 * spacer (row 3) + a 19-column header row (row 4) + data. There is NO "No." index
 * column, and "Position" appears twice — the internal job title and the E-Filing
 * position. "Account No." combines bank + account number.
 */
export function exportPayrollToExcel(employees: Employee[], fileName: string) {
  if (employees.length === 0) {
    toast.error("No data to export")
    return
  }

  const headers = [
    "Full Name (English)", "Full Name (Khmer)", "Employee No.", "National ID", "Gender",
    "Date of Birth", "Nationality", "Department", "Position", "Entry Date", "Status",
    "Citizen", "Employee Type", "Married", "Dependent Child", "Position", "Account No.",
    "Mobile No.", "Email",
  ]

  const dataRows: (string | number)[][] = employees.map((e) => {
    const ef = payrollEFiling(e)
    const account = [e.bankName, e.bankAccount].filter(Boolean).join(" ")
    return [
      `${e.nameEn.given} ${e.nameEn.family}`.trim(),
      `${e.nameKh.given} ${e.nameKh.family}`.trim(),
      e.employeeNo,
      e.legalIdNumber || "",
      e.gender,
      e.dateOfBirth || "",
      e.nationality || "",
      e.department || "",
      e.position || "",
      e.entryDate || "",
      e.status,
      ef.citizen,
      ef.employeeType,
      ef.married,
      ef.dependentChild,
      ef.position,
      account,
      e.mobileNo || "",
      e.email || "",
    ]
  })

  const blank19: string[] = Array(19).fill("")
  const aoa: (string | number)[][] = [
    ["Payroll", ...blank19.slice(1)],
    blank19,
    blank19,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 18 } }, // "Payroll" title banner (rows 0-1)
    { s: { r: 2, c: 0 }, e: { r: 2, c: 18 } }, // merged blank spacer
  ]
  ws["!cols"] = [
    { wch: 22 }, { wch: 22 }, { wch: 16 }, { wch: 18 }, { wch: 10 },
    { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 22 }, { wch: 14 }, { wch: 10 },
    { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 16 }, { wch: 22 },
    { wch: 18 }, { wch: 28 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

/**
 * Exports the Payroll DETAIL (per-run employee breakdown) in the legacy
 * `Payroll Details_DDMMYYYY` layout: a "Payroll Details" title banner merged
 * across A1:I2, a context/totals row (filter label merged A3:D3 + currency totals
 * merged E3:I3), the 9-column header row, then one row per employee.
 */
export function exportPayrollDetailToExcel(
  employees: PayrollEmployeeLine[],
  currency: "USD" | "KHR",
  contextLabel: string,
  fileName: string,
) {
  if (employees.length === 0) {
    toast.error("No employees to export")
    return
  }

  const money = (amount: number, cur: "USD" | "KHR") =>
    amount.toLocaleString(undefined, { minimumFractionDigits: cur === "USD" ? 2 : 0 })

  const sum = (cur: "USD" | "KHR", key: "netSalary" | "earnings" | "deductions") =>
    cur === currency ? employees.reduce((s, e) => s + e[key], 0) : 0
  const count = (cur: "USD" | "KHR") => (cur === currency ? employees.length : 0)

  const totalsLabel =
    `Total (KHR) ${count("KHR")} payroll(s) / R${money(sum("KHR", "netSalary"), "KHR")} / ` +
    `R${money(sum("KHR", "earnings"), "KHR")} / R${money(sum("KHR", "deductions"), "KHR")}, ` +
    `Total (USD) ${count("USD")} payroll(s) / $${money(sum("USD", "netSalary"), "USD")} / ` +
    `$${money(sum("USD", "earnings"), "USD")} / $${money(sum("USD", "deductions"), "USD")}`

  const headers = [
    "Employee No.", "Name", "Position", "Department", "Payroll Account",
    "Currency", "Net Salary", "Total Earnings", "Deductions",
  ]

  const dataRows: string[][] = employees.map((e) => [
    e.employeeNo || "",
    e.name,
    e.position || "",
    e.department || "",
    e.payrollAccount || "",
    currency,
    money(e.netSalary, currency),
    money(e.earnings, currency),
    money(e.deductions, currency),
  ])

  const blank9 = Array(9).fill("")
  const aoa: string[][] = [
    ["Payroll Details", ...blank9.slice(1)],
    blank9,
    [contextLabel, "", "", "", totalsLabel, "", "", "", ""],
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 8 } }, // "Payroll Details" title banner
    { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } }, // filter/context label (left)
    { s: { r: 2, c: 4 }, e: { r: 2, c: 8 } }, // currency totals (right)
  ]
  ws["!cols"] = [
    { wch: 16 }, { wch: 20 }, { wch: 20 }, { wch: 16 }, { wch: 18 },
    { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
  ]
  // Title: bold + centered across the banner.
  if (ws["A1"]) ws["A1"].s = { font: { bold: true, sz: 14 }, alignment: { horizontal: "center", vertical: "center" } }
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

const SUPPLIER_LABELS: Record<string, string> = {
  taxable_person: "Taxable Person",
  non_taxable: "Non-Taxable Person",
  overseas_company: "Overseas Company",
}

function formatDateDMY(value?: string): string {
  if (!value) return ""
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) return value
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split("-")
    return `${d}-${m}-${y}`
  }
  const dt = new Date(value)
  if (!isNaN(dt.getTime())) {
    const d = String(dt.getDate()).padStart(2, "0")
    const m = String(dt.getMonth() + 1).padStart(2, "0")
    return `${d}-${m}-${dt.getFullYear()}`
  }
  return value
}

function formatTel(tel?: { code: string; number: string }): string {
  if (!tel) return ""
  return `${tel.code ?? ""} ${tel.number ?? ""}`.trim()
}

function pickPicName(contact: Contact): string {
  const billing = contact.employeeInfo?.find((e) => e.inChargeOfBilling)
  return (billing ?? contact.employeeInfo?.[0])?.name ?? ""
}

export function exportContactsToExcel(contacts: Contact[], fileName: string) {
  if (contacts.length === 0) {
    toast.error("No contacts to export")
    return
  }

  const headers = [
    "Company Name",
    "Name",
    "Tax ID",
    "Representative",
    "TEL",
    "PIC Info",
    "Last Update",
    "Register Date",
    "Type of Supplier",
    "Email",
    "Memo",
  ]

  const dataRows = contacts.map((c) => [
    c.companyNameEn || c.companyNameKh || "",
    c.displayName || "",
    c.taxId || "",
    c.representative?.nameEn || c.representative?.nameKh || "",
    formatTel(c.tel),
    pickPicName(c),
    formatDateDMY(c.lastUpdate),
    formatDateDMY(c.registeredDate),
    SUPPLIER_LABELS[c.typeOfSupplier] || c.typeOfSupplier || "",
    c.email || "",
    c.memo || "",
  ])

  const blank = ["", "", "", "", "", "", "", "", "", "", ""]
  const aoa: (string | number)[][] = [
    ["Contacts Inquiry", ...blank.slice(1)],
    blank,
    [`Total ${contacts.length} Contact(s)`, ...blank.slice(1)],
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 10 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 10 } },
  ]
  ws["!cols"] = [
    { wch: 74 },
    { wch: 50 },
    { wch: 24 },
    { wch: 29 },
    { wch: 23 },
    { wch: 20 },
    { wch: 18 },
    { wch: 20 },
    { wch: 23 },
    { wch: 33 },
    { wch: 81 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

function formatDateDMYFromDate(d: Date): string {
  const day = String(d.getDate()).padStart(2, "0")
  const m = String(d.getMonth() + 1).padStart(2, "0")
  return `${day}-${m}-${d.getFullYear()}`
}

const STATUS_LABELS: Record<string, string> = {
  Open: "Open",
  Paid: "Paid",
  "Partially Paid": "Partially Paid",
  Overdue: "Overdue",
  "On Hold": "On Hold",
}

function formatPaymentMethod(payments?: InvoicePayment[]): string {
  if (!payments || payments.length === 0) return ""
  const latest = [...payments].sort((a, b) => b.date.localeCompare(a.date))[0]
  return `${latest.method}, ${latest.date}\n`
}

export function exportInvoicesToExcel(
  invoices: Invoice[],
  fileName: string,
  period: { from: Date; to: Date }
) {
  if (invoices.length === 0) {
    toast.error("No invoices to export")
    return
  }

  const headers = [
    "Date",
    "Document No.",
    "Name",
    "Currency",
    "Amount",
    "Amount (KHR)",
    "VAT",
    "Sub Amount",
    "Purpose/Account",
    "Status",
    "Description",
    "Payment method",
    "Author",
    "Last modified date",
    "Last modified by",
    "Balance",
    "Type",
    "Memo",
  ]

  const usdInvs = invoices.filter((i) => i.currency === "USD")
  const khrInvs = invoices.filter((i) => i.currency === "KHR")
  const usdSum = usdInvs.reduce((s, i) => s + i.total, 0)
  const khrSum = khrInvs.reduce((s, i) => s + i.total, 0)

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const totalStr = `Total (USD) ${usdInvs.length} transaction(s)/ $${usdSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, Total (KHR) ${khrInvs.length} transaction(s)/ R${khrSum.toLocaleString()}`

  const dataRows: (string | number)[][] = invoices.map((inv) => [
    inv.date,
    inv.invoiceNo,
    inv.contactName,
    inv.currency,
    inv.total,
    inv.totalKHR,
    inv.tax,
    inv.subtotal,
    inv.purposeAccount || "",
    STATUS_LABELS[inv.status] || inv.status,
    inv.description || "",
    formatPaymentMethod(inv.payments),
    inv.author,
    inv.lastModifiedDate,
    inv.lastModifiedBy,
    inv.total - (inv.paidAmount ?? 0),
    inv.type === "tax" ? "Tax" : "Commercial",
    "",
  ])

  const blank18: string[] = Array(18).fill("")
  const summaryRow: string[] = Array(18).fill("")
  summaryRow[0] = periodStr
  summaryRow[9] = totalStr

  const aoa: (string | number)[][] = [
    ["Invoice", ...blank18.slice(1)],
    blank18,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 17 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } },
    { s: { r: 2, c: 9 }, e: { r: 2, c: 17 } },
  ]

  applyHeaderStyle(ws, 3, headers.length)
  ws["!cols"] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 38 },
    { wch: 10 },
    { wch: 14 },
    { wch: 18 },
    { wch: 10 },
    { wch: 14 },
    { wch: 20 },
    { wch: 14 },
    { wch: 25 },
    { wch: 22 },
    { wch: 16 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
    { wch: 16 },
  ]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

function formatBillPaymentMethod(payments?: BillPayment[]): string {
  if (!payments || payments.length === 0) return "None"
  const latest = [...payments].sort((a, b) => b.date.localeCompare(a.date))[0]
  return `${latest.method}, ${latest.date}`
}

function latestBillPaymentDate(payments?: BillPayment[]): string {
  if (!payments || payments.length === 0) return ""
  return [...payments].sort((a, b) => b.date.localeCompare(a.date))[0].date
}

export function exportBillsToExcel(
  bills: Bill[],
  fileName: string,
  period: { from: Date; to: Date }
) {
  if (bills.length === 0) {
    toast.error("No bills to export")
    return
  }

  const headers = [
    "Type",
    "Document No.",
    "Date",
    "Name",
    "Currency",
    "Amount",
    "VAT",
    "Purpose/Account",
    "Amount (KHR)",
    "User",
    "Approval Ref.",
    "Description",
    "Payment method",
    "Debit Date",
    "Author",
    "Last modified date",
    "Last modified by",
    "Memo",
  ]

  const usdBills = bills.filter((b) => b.currency === "USD")
  const khrBills = bills.filter((b) => b.currency === "KHR")
  const usdSum = usdBills.reduce((s, b) => s + b.total, 0)
  const khrSum = khrBills.reduce((s, b) => s + b.total, 0)

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const totalStr = `Total (KHR) ${khrBills.length} transaction(s) / R${khrSum.toLocaleString()}, Total (USD) ${usdBills.length} transaction(s) / $${usdSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const dataRows: (string | number)[][] = bills.map((b) => [
    "Bill",
    b.billNo,
    b.date,
    b.name,
    b.currency,
    b.total,
    b.vat,
    b.purposeAccount || "",
    b.totalKHR,
    b.user,
    b.approvalRef || "",
    b.description || "",
    formatBillPaymentMethod(b.payments),
    latestBillPaymentDate(b.payments),
    b.user,
    b.date,
    b.user,
    "",
  ])

  const blank18: string[] = Array(18).fill("")
  const summaryRow: string[] = Array(18).fill("")
  summaryRow[0] = periodStr
  summaryRow[9] = totalStr

  const aoa: (string | number)[][] = [
    ["Bill", ...blank18.slice(1)],
    blank18,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 17 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } },
    { s: { r: 2, c: 9 }, e: { r: 2, c: 17 } },
  ]
  ws["!cols"] = [
    { wch: 10 },
    { wch: 18 },
    { wch: 12 },
    { wch: 38 },
    { wch: 10 },
    { wch: 14 },
    { wch: 10 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 25 },
    { wch: 22 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 16 },
    { wch: 16 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

function receiptApprovalRef(r: Receipt): string {
  if (r.status !== "Approved" && !r.approvedBy) return ""
  const stripped = r.receiptNo.replace(/^R-?/, "")
  return `VO_${stripped.slice(0, 6)}_${r.receiptNo.slice(-3)}`
}

export function exportReceiptsToExcel(
  receipts: Receipt[],
  fileName: string,
  period: { from: Date; to: Date }
) {
  if (receipts.length === 0) {
    toast.error("No receipts to export")
    return
  }

  const headers = [
    "Receipt No.",
    "Date",
    "Name",
    "Currency",
    "Amount",
    "VAT",
    "Amount (KHR)",
    "Payment method",
    "Purpose/Account",
    "Description",
    "User",
    "Approval Ref.",
    "Project/Site",
    "Memo",
  ]

  const usdRcpts = receipts.filter((r) => r.currency === "USD")
  const khrRcpts = receipts.filter((r) => r.currency === "KHR")
  const usdSum = usdRcpts.reduce((s, r) => s + r.amount, 0)
  const khrSum = khrRcpts.reduce((s, r) => s + r.amount, 0)

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const totalStr = `Total (KHR)${khrRcpts.length} transaction(s)${khrSum.toLocaleString()} / Total (USD)${usdRcpts.length} transaction(s)${usdSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const dataRows: (string | number)[][] = receipts.map((r) => [
    r.receiptNo,
    r.date,
    r.name,
    r.currency,
    r.amount,
    r.taxAmount,
    r.amountKHR,
    r.paymentMethod || "None",
    r.purposeAccount || "",
    r.description || "",
    r.requestedBy || "",
    receiptApprovalRef(r),
    r.projectSite || "",
    "",
  ])

  const blank14: string[] = Array(14).fill("")
  const summaryRow: string[] = Array(14).fill("")
  summaryRow[0] = periodStr
  summaryRow[7] = totalStr

  const aoa: (string | number)[][] = [
    ["Receipts", ...blank14.slice(1)],
    blank14,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 13 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 6 } },
    { s: { r: 2, c: 7 }, e: { r: 2, c: 13 } },
  ]
  ws["!cols"] = [
    { wch: 18 },
    { wch: 12 },
    { wch: 38 },
    { wch: 10 },
    { wch: 14 },
    { wch: 10 },
    { wch: 18 },
    { wch: 22 },
    { wch: 22 },
    { wch: 25 },
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportQuotationsToExcel(
  quotations: Quotation[],
  fileName: string,
  period: { from: Date; to: Date }
) {
  if (quotations.length === 0) {
    toast.error("No quotations to export")
    return
  }

  const headers = [
    "Date",
    "Name",
    "Currency",
    "Amount",
    "Status",
    "Description",
    "Document No.",
    "Author",
    "Last modified date",
    "Last modified by",
    "Memo",
  ]

  const usdQs = quotations.filter((q) => q.currency === "USD")
  const khrQs = quotations.filter((q) => q.currency === "KHR")
  const usdSum = usdQs.reduce((s, q) => s + q.amount, 0)
  const khrSum = khrQs.reduce((s, q) => s + q.amount, 0)

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)}) `
  const totalStr = `Total(KHR) ${khrQs.length} transaction(s) / R${khrSum.toLocaleString()}, Total(USD) ${usdQs.length} transaction(s) / $${usdSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const dataRows: (string | number)[][] = quotations.map((q) => [
    q.date,
    q.name,
    q.currency,
    q.amount,
    q.status,
    q.description || "",
    q.documentNo,
    q.author,
    q.lastModifiedDate,
    q.lastModifiedBy,
    "",
  ])

  const blank11: string[] = Array(11).fill("")
  const summaryRow: string[] = Array(11).fill("")
  summaryRow[0] = periodStr
  summaryRow[5] = totalStr

  const aoa: (string | number)[][] = [
    ["Quotation", ...blank11.slice(1)],
    blank11,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 10 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 4 } },
    { s: { r: 2, c: 5 }, e: { r: 2, c: 10 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 38 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 25 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportPurchaseOrdersToExcel(
  orders: PurchaseOrder[],
  fileName: string,
  period: { from: Date; to: Date }
) {
  if (orders.length === 0) {
    toast.error("No purchase orders to export")
    return
  }

  const headers = [
    "Date",
    "Name",
    "Currency",
    "Total",
    "Status",
    "Document No.",
    "Author",
    "Last modified date",
    "Last modified by",
    "Memo",
  ]

  const usdPOs = orders.filter((o) => o.currency === "USD")
  const khrPOs = orders.filter((o) => o.currency === "KHR")
  const usdSum = usdPOs.reduce((s, o) => s + o.total, 0)
  const khrSum = khrPOs.reduce((s, o) => s + o.total, 0)

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)}) `
  const totalStr = `Total(KHR) ${khrPOs.length} transaction(s) / R${khrSum.toLocaleString()}, Total(USD) ${usdPOs.length} transaction(s) / $${usdSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const dataRows: (string | number)[][] = orders.map((o) => [
    o.date,
    o.name,
    o.currency,
    o.total,
    o.status,
    o.poNo,
    o.author,
    o.lastModifiedDate,
    o.lastModifiedBy,
    "",
  ])

  const blank10: string[] = Array(10).fill("")
  const summaryRow: string[] = Array(10).fill("")
  summaryRow[0] = periodStr
  summaryRow[5] = totalStr

  const aoa: (string | number)[][] = [
    ["Purchase Order", ...blank10.slice(1)],
    blank10,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 4 } },
    { s: { r: 2, c: 5 }, e: { r: 2, c: 9 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 38 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportAccountInquiryToExcel(
  accounts: BankAccount[],
  fileName: string,
  currency: "USD" | "KHR"
) {
  if (accounts.length === 0) {
    toast.error("No accounts to export")
    return
  }

  const headers = [
    "Bank",
    "Account No.",
    "Account Type",
    "Account Nickname",
    "Balance",
    "Available Balance",
    "Last Update",
    "Results",
  ]

  const balSum = accounts.reduce((s, a) => s + a.balance, 0)
  const availSum = accounts.reduce((s, a) => s + a.availableBalance, 0)
  const fmtNum = (n: number) =>
    currency === "USD"
      ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : n.toLocaleString()
  const totalStr = `Total(${currency}) ${accounts.length} account(s)/ Balance ${fmtNum(balSum)}, Available Balance ${fmtNum(availSum)}`

  const dataRows: (string | number)[][] = accounts.map((a) => [
    a.bank,
    a.accountNo,
    a.accountType,
    a.accountNickname,
    a.balance,
    a.availableBalance,
    a.inputType === "manual" ? "via Manual Input" : a.lastUpdate || "",
    a.syncResult ?? "",
  ])

  const blank8: string[] = Array(8).fill("")
  const summaryRow: string[] = Array(8).fill("")
  summaryRow[0] = totalStr

  const aoa: (string | number)[][] = [
    ["Account Inquiry", ...blank8.slice(1)],
    blank8,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 22 },
    { wch: 18 },
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 12 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportTransactionHistoryToExcel(
  transactions: BankTransaction[],
  fileName: string,
  currency: "USD" | "KHR",
  period: { from: Date; to: Date }
) {
  if (transactions.length === 0) {
    toast.error("No transactions to export")
    return
  }

  const headers = [
    "Date",
    "Bank",
    "Account No.",
    "Account Nickname",
    "Deposit",
    "Withdrawal",
    "Balance",
    "Remarks",
    "Memo",
  ]

  const depositSum = transactions.reduce((s, t) => s + t.deposit, 0)
  const withdrawalSum = transactions.reduce((s, t) => s + t.withdrawal, 0)
  const fmtNum = (n: number) =>
    currency === "USD"
      ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : n.toLocaleString()

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const totalStr = `Total(${currency}) ${transactions.length} transaction(s)/ ${fmtNum(depositSum)}, ${fmtNum(withdrawalSum)}`

  const dataRows: (string | number)[][] = transactions.map((t) => [
    t.date,
    t.bank,
    t.accountNo,
    t.accountNickname,
    t.deposit,
    t.withdrawal,
    t.balance,
    t.remarks || "",
    t.memo || "",
  ])

  const blank9: string[] = Array(9).fill("")
  const summaryRow: string[] = Array(9).fill("")
  summaryRow[0] = periodStr
  summaryRow[4] = totalStr

  const aoa: (string | number)[][] = [
    ["Transaction History", ...blank9.slice(1)],
    blank9,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 8 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
    { s: { r: 2, c: 4 }, e: { r: 2, c: 8 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 12 },
    { wch: 22 },
    { wch: 22 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 30 },
    { wch: 16 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportCashBookToExcel(
  entries: CashBookEntry[],
  fileName: string,
  currency: "USD" | "KHR",
  period: { from: Date; to: Date }
) {
  const rows = entries.filter(
    (e) => e.entryType !== "opening_balance" && e.entryType !== "closing_balance"
  )
  if (rows.length === 0) {
    toast.error("No entries to export")
    return
  }

  const headers = [
    "Date",
    "Name",
    "Currency",
    "Debit",
    "Credit",
    "Balance",
    "Purpose/Account",
    "Description",
    "Reference",
    "Project/Site",
    "Author",
    "Last modified date",
    "Last modified by",
  ]

  const debitSum = rows.reduce((s, e) => s + e.debit, 0)
  const creditSum = rows.reduce((s, e) => s + e.credit, 0)
  const fmtNum = (n: number) =>
    currency === "USD"
      ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : n.toLocaleString()

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const totalStr = `Total (${currency}) \n\t\t${rows.length} document(s) ${fmtNum(debitSum)} ${fmtNum(creditSum)}`

  const dataRows: (string | number)[][] = rows.map((e) => [
    e.date || "",
    e.contactName || "",
    e.currency,
    e.debit,
    e.credit,
    e.balance,
    e.purposeAccount || "",
    e.description || "",
    e.referenceNo || "",
    "",
    e.author || "",
    e.lastModifiedAt || "",
    e.lastModifiedBy || "",
  ])

  const blank13: string[] = Array(13).fill("")
  const summaryRow: string[] = Array(13).fill("")
  summaryRow[0] = periodStr
  summaryRow[6] = totalStr

  const aoa: (string | number)[][] = [
    ["Cash Book", ...blank13.slice(1)],
    blank13,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 12 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 5 } },
    { s: { r: 2, c: 6 }, e: { r: 2, c: 12 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 30 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 25 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportChequesToExcel(
  cheques: Cheque[],
  fileName: string,
  period: { from: Date; to: Date }
) {
  if (cheques.length === 0) {
    toast.error("No cheques to export")
    return
  }

  const headers = [
    "Issue Date",
    "Type",
    "Name",
    "Currency",
    "Transaction Amount",
    "Bank",
    "Cheque No.",
    "Purpose/Account",
    "Status",
    "Description",
  ]

  const usd = cheques.filter((c) => c.currency === "USD")
  const khr = cheques.filter((c) => c.currency === "KHR")
  const usdDebit = usd.filter((c) => c.type === "Debit").reduce((s, c) => s + c.amount, 0)
  const usdCredit = usd.filter((c) => c.type === "Credit").reduce((s, c) => s + c.amount, 0)
  const khrDebit = khr.filter((c) => c.type === "Debit").reduce((s, c) => s + c.amount, 0)
  const khrCredit = khr.filter((c) => c.type === "Credit").reduce((s, c) => s + c.amount, 0)
  const fmtUsd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const fmtKhr = (n: number) => `R${n.toLocaleString()}`

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const khrTotalStr = `Total(KHR) ${khr.length} transaction(s), Debit  ${fmtKhr(khrDebit)}, Credit  ${fmtKhr(khrCredit)}`
  const usdTotalStr = `Total(USD) ${usd.length} transaction(s), Debit  ${fmtUsd(usdDebit)}, Credit  ${fmtUsd(usdCredit)}`

  const dataRows: (string | number)[][] = cheques.map((c) => [
    c.date,
    c.type,
    c.name,
    c.currency,
    c.amount,
    c.issuedBank,
    c.chequeNo,
    c.purposeAccount || "",
    c.status,
    c.description || "",
  ])

  const blank10: string[] = Array(10).fill("")
  const summaryRow1: string[] = Array(10).fill("")
  summaryRow1[0] = periodStr
  summaryRow1[5] = khrTotalStr
  const summaryRow2: string[] = Array(10).fill("")
  summaryRow2[0] = usdTotalStr

  const aoa: (string | number)[][] = [
    ["Cheque ", ...blank10.slice(1)],
    blank10,
    summaryRow1,
    summaryRow2,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 4 } },
    { s: { r: 2, c: 5 }, e: { r: 2, c: 9 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 9 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 30 },
    { wch: 10 },
    { wch: 16 },
    { wch: 14 },
    { wch: 18 },
    { wch: 22 },
    { wch: 12 },
    { wch: 25 },
  ]
  applyHeaderStyle(ws, 4, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportTimeDepositsToExcel(
  deposits: TimeDeposit[],
  fileName: string
) {
  if (deposits.length === 0) {
    toast.error("No time deposits to export")
    return
  }

  const headers = [
    "Bank",
    "Account No.",
    "Account Nickname",
    "Deposit Title",
    "Maturity Date",
    "Currency",
    "Subscription Amount",
    "Installment Amount",
    "Available Balance",
  ]

  const usd = deposits.filter((d) => d.currency === "USD")
  const khr = deposits.filter((d) => d.currency === "KHR")
  const sumBy = (arr: TimeDeposit[], k: keyof TimeDeposit) =>
    arr.reduce((s, d) => s + (d[k] as number), 0)
  const fmtUsd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const fmtKhr = (n: number) => `R${n.toLocaleString()}`

  const khrTotalStr = `Total(KHR)  ${khr.length} account(s) / Subscription Amount : ${fmtKhr(sumBy(khr, "subscriptionAmount"))} , Installment Amount: ${fmtKhr(sumBy(khr, "installmentAmount"))}`
  const usdTotalStr = `Total(USD) ${usd.length} account(s) / Subscription Amount : ${fmtUsd(sumBy(usd, "subscriptionAmount"))} , Installment Amount : ${fmtUsd(sumBy(usd, "installmentAmount"))}, Balance: ${fmtUsd(sumBy(usd, "balance"))}`

  const dataRows: (string | number)[][] = deposits.map((d) => [
    d.bank,
    d.accountNo,
    d.accountNickname,
    d.depositTitle || "",
    d.maturityDate,
    d.currency,
    d.subscriptionAmount,
    d.installmentAmount,
    d.balance,
  ])

  const blank9: string[] = Array(9).fill("")
  const khrRow: string[] = Array(9).fill("")
  khrRow[0] = khrTotalStr
  const usdRow: string[] = Array(9).fill("")
  usdRow[0] = usdTotalStr

  const aoa: (string | number)[][] = [
    ["Time Deposit", ...blank9.slice(1)],
    blank9,
    khrRow,
    usdRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 8 } },
  ]
  ws["!cols"] = [
    { wch: 14 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 14 },
    { wch: 10 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
  ]
  // Title row style
  if (ws["A1"]) ws["A1"].s = { font: { bold: true, sz: 14 }, alignment: { horizontal: "left", vertical: "center" } }
  // Summary rows style
  const summaryStyle = { font: { bold: true }, alignment: { horizontal: "left", vertical: "center" } }
  if (ws["A3"]) ws["A3"].s = summaryStyle
  if (ws["A4"]) ws["A4"].s = summaryStyle
  applyHeaderStyle(ws, 4, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportLoansToExcel(loans: Loan[], fileName: string) {
  if (loans.length === 0) {
    toast.error("No loans to export")
    return
  }

  const headers = [
    "Bank",
    "Account No.",
    "Account Nickname",
    "Loan Title",
    "Currency",
    "Loan Commitment",
    "Loan Balance ",
    "Maturity Date",
  ]

  const usd = loans.filter((l) => l.currency === "USD")
  const khr = loans.filter((l) => l.currency === "KHR")
  const sumBy = (arr: Loan[], k: "loanCommitment" | "loanBalance") =>
    arr.reduce((s, l) => s + l[k], 0)
  const fmtUsd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const fmtKhr = (n: number) => `R${n.toLocaleString()}`

  const khrTotalStr = `Total(KHR) ${khr.length} account(s) / Loan Commitment :  ${fmtKhr(sumBy(khr, "loanCommitment"))} , Loan Balance :  ${fmtKhr(sumBy(khr, "loanBalance"))}`
  const usdTotalStr = `Total(USD) ${usd.length} account(s) / Loan Commitment : ${fmtUsd(sumBy(usd, "loanCommitment"))} , Loan Balance : ${fmtUsd(sumBy(usd, "loanBalance"))}`

  const dataRows: (string | number)[][] = loans.map((l) => [
    l.bank,
    l.accountNo,
    l.accountNickname,
    l.loanTitle,
    l.currency,
    l.loanCommitment,
    l.loanBalance,
    l.maturityDate,
  ])

  const blank8: string[] = Array(8).fill("")
  const khrRow: string[] = Array(8).fill("")
  khrRow[0] = khrTotalStr
  const usdRow: string[] = Array(8).fill("")
  usdRow[0] = usdTotalStr

  const aoa: (string | number)[][] = [
    ["Loan", ...blank8.slice(1)],
    blank8,
    khrRow,
    usdRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 7 } },
  ]
  ws["!cols"] = [
    { wch: 14 },
    { wch: 22 },
    { wch: 22 },
    { wch: 18 },
    { wch: 10 },
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
  ]
  applyHeaderStyle(ws, 4, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportPayrollBookToExcel(
  entries: PayrollEntry[],
  fileName: string,
  taxYear: string,
  typeFilter: string
) {
  if (entries.length === 0) {
    toast.error("No payroll entries to export")
    return
  }

  const headers = [
    "Date",
    "Month/Year",
    "Type",
    "Subject",
    "No. of Employees",
    "Currency",
    "Net Salary",
    "Total Earnings",
    "Deductions",
    "Remarks",
  ]

  const usd = entries.filter((e) => e.currency === "USD")
  const khr = entries.filter((e) => e.currency === "KHR")
  // Summary figure is the per-currency Total Earnings (matches the legacy export).
  const usdEarn = usd.reduce((s, e) => s + e.totalEarnings, 0)
  const khrEarn = khr.reduce((s, e) => s + e.totalEarnings, 0)
  const fmtUsd = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const fmtKhr = (n: number) => n.toLocaleString()
  // Amounts render as currency-formatted strings (USD 2 decimals, KHR whole).
  const money = (e: PayrollEntry, v: number) => (e.currency === "USD" ? fmtUsd(v) : fmtKhr(v))
  // Month/Year exports as YYYY-MM (the data model stores MM-YYYY).
  const toYearMonth = (my: string) => {
    const m = my.match(/^(\d{1,2})-(\d{4})$/)
    return m ? `${m[2]}-${m[1].padStart(2, "0")}` : my
  }

  const filterLabel = `Tax Year (${taxYear}) Type (${typeFilter})`
  const totalStr = `Total (KHR) ${khr.length} payroll(s) / ${fmtKhr(khrEarn)}, Total (USD) ${usd.length} payroll(s) / ${fmtUsd(usdEarn)}`

  const dataRows: (string | number)[][] = entries.map((e) => [
    e.date,
    toYearMonth(e.monthYear),
    e.type,
    e.subject,
    `${e.noOfEmployees} person`,
    e.currency,
    money(e, e.netSalary),
    money(e, e.totalEarnings),
    money(e, e.totalDeductions),
    e.remarks || "",
  ])

  const blank10: string[] = Array(10).fill("")
  const summaryRow: string[] = Array(10).fill("")
  summaryRow[0] = filterLabel
  summaryRow[5] = totalStr

  const aoa: (string | number)[][] = [
    ["Payroll Book", ...blank10.slice(1)],
    blank10,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 4 } },
    { s: { r: 2, c: 5 }, e: { r: 2, c: 9 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 12 },
    { wch: 38 },
    { wch: 30 },
    { wch: 16 },
    { wch: 10 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

function lookupNickname(accountNo: string): string {
  const all = [...mockUSDAccounts, ...mockKHRAccounts]
  const space = accountNo.indexOf(" ")
  if (space > 0) {
    const bank = accountNo.slice(0, space)
    const num = accountNo.slice(space + 1)
    const hit = all.find((a) => a.bank === bank && a.accountNo === num)
    if (hit) return hit.accountNickname
  }
  const exact = all.find((a) => a.accountNo === accountNo)
  return exact ? exact.accountNickname : accountNo
}

export function exportConfirmationToExcel(
  rows: (CreditConfirmation | DebitConfirmation)[],
  fileName: string,
  kind: "credit" | "debit",
  currency: "USD" | "KHR",
  period: { from: Date; to: Date }
) {
  if (rows.length === 0) {
    toast.error("No transactions to export")
    return
  }

  if (kind === "debit") {
    exportDebitConfirmationToExcel(rows as DebitConfirmation[], fileName, currency, period)
    return
  }

  const title = "Credit Confirmation"
  const amountLabel = "Credit"
  const counterpartyLabel = "From"

  const headers = [
    "Date",
    "Time",
    "Account No.",
    amountLabel,
    "Remarks",
    "Purpose",
    "Description",
    counterpartyLabel,
    "Reference",
  ]

  const sumAmount = rows.reduce((s, r) => {
    const amt = kind === "credit" ? (r as CreditConfirmation).credit : (r as DebitConfirmation).debit
    return s + amt
  }, 0)
  const fmtNum = (n: number) =>
    currency === "USD"
      ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : n.toLocaleString()

  const periodStr = `${title} (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const totalStr = `Total (${currency}) ${rows.length} transaction(s) / ${fmtNum(sumAmount)}`

  const dataRows: (string | number)[][] = rows.map((r) => {
    const amt = kind === "credit" ? (r as CreditConfirmation).credit : (r as DebitConfirmation).debit
    const counterparty = kind === "credit" ? (r as CreditConfirmation).from : (r as DebitConfirmation).to
    return [
      r.date,
      r.time || "",
      r.accountNo,
      amt,
      r.remarks || "",
      r.purpose || "",
      r.description || "",
      counterparty || "",
      r.reference || "",
    ]
  })

  const blank9: string[] = Array(9).fill("")
  const summaryRow: string[] = Array(9).fill("")
  summaryRow[0] = periodStr
  summaryRow[4] = totalStr

  const aoa: (string | number)[][] = [
    [title, ...blank9.slice(1)],
    blank9,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 8 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
    { s: { r: 2, c: 4 }, e: { r: 2, c: 8 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 25 },
    { wch: 22 },
    { wch: 18 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

function exportDebitConfirmationToExcel(
  rows: DebitConfirmation[],
  fileName: string,
  currency: "USD" | "KHR",
  period: { from: Date; to: Date }
) {
  const title = `Debit Confirmation (${currency})`

  const headers = [
    "Date",
    "Account Nickname",
    "Debit",
    "Remarks",
    "Purpose ",
    "Description",
    "To",
    "Reference",
  ]

  const sumDebit = rows.reduce((s, r) => s + r.debit, 0)
  const fmtNum = (n: number) =>
    currency === "USD"
      ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : n.toLocaleString()

  const periodStr = `Inquiry Period (${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)})`
  const totalStr = `Total ${rows.length} transaction(s), ${currency} ${fmtNum(sumDebit)}`

  const dataRows: (string | number)[][] = rows.map((r) => [
    r.date,
    lookupNickname(r.accountNo),
    r.debit,
    r.remarks || "",
    r.purpose || "",
    r.description || "",
    r.to || "",
    r.reference || "",
  ])

  const blank8: string[] = Array(8).fill("")
  const summaryRow: string[] = Array(8).fill("")
  summaryRow[0] = periodStr
  summaryRow[4] = totalStr

  const aoa: (string | number)[][] = [
    [title, ...blank8.slice(1)],
    blank8,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
    { s: { r: 2, c: 4 }, e: { r: 2, c: 7 } },
  ]
  ws["!cols"] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 14 },
    { wch: 30 },
    { wch: 22 },
    { wch: 25 },
    { wch: 22 },
    { wch: 22 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}

export function exportApprovalsToExcel(
  approvals: Approval[],
  fileName: string,
  period: { from: Date; to: Date }
) {
  if (approvals.length === 0) {
    toast.error("No approvals to export")
    return
  }

  const headers = [
    "Document",
    "Document No.",
    "Subject",
    "Expenses(KHR)",
    "Expenses(USD)",
    "Status",
    "Date",
    "Scheduled Date",
    "Requestor",
    "Memo",
  ]

  const khrDocs = approvals.filter((a) => a.expensesKHR > 0)
  const usdDocs = approvals.filter((a) => a.expensesUSD > 0)
  const khrSum = khrDocs.reduce((s, a) => s + a.expensesKHR, 0)
  const usdSum = usdDocs.reduce((s, a) => s + a.expensesUSD, 0)

  const periodStr = `Inquiry Period ( ${formatDateDMYFromDate(period.from)} ~ ${formatDateDMYFromDate(period.to)} )`
  const totalStr = `Total (KHR) ${khrDocs.length} document(s) / R${khrSum.toLocaleString()}, Total (USD) ${usdDocs.length} document(s) / $${usdSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const dataRows: (string | number)[][] = approvals.map((a) => [
    a.documentType,
    a.documentNo,
    a.subject,
    a.expensesKHR,
    a.expensesUSD,
    a.status,
    a.date,
    a.scheduledDate,
    a.requestor,
    "",
  ])

  const blank10: string[] = Array(10).fill("")
  const summaryRow: string[] = Array(10).fill("")
  summaryRow[0] = periodStr
  summaryRow[5] = totalStr

  const aoa: (string | number)[][] = [
    ["Approvals", ...blank10.slice(1)],
    blank10,
    summaryRow,
    headers,
    ...dataRows,
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 4 } },
    { s: { r: 2, c: 5 }, e: { r: 2, c: 9 } },
  ]
  ws["!cols"] = [
    { wch: 18 },
    { wch: 18 },
    { wch: 30 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 14 },
    { wch: 22 },
    { wch: 16 },
  ]
  applyHeaderStyle(ws, 3, headers.length)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "sheet1")
  XLSX.writeFile(wb, fileName)
}
