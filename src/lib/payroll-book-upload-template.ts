import * as XLSX from "xlsx"
import { useEmployeesStore } from "@/stores/employeesStore"

/**
 * Builds the "Download Form" workbook for Expenses > Payroll Book > Upload with Excel.
 *
 * Reproduces the legacy WABOOKS payroll template
 * (`WABOOKS_Payroll_Book_SAMPLE_EN.xlsx`):
 *  - A single "Payroll" sheet.
 *  - Row 1 — a title banner "<YYYY> Year <MM> Month Payroll" (merged across all
 *    10 columns) that encodes the ONE payroll period the file covers.
 *  - Rows 2-3 — a two-row grouped header. Each employee then occupies TWO rows:
 *    the TOP row carries earnings, the BOTTOM row carries deductions; Employee
 *    No. / Employee Name / Net Salary are merged across the pair.
 *
 * One file = one payroll run. The importer parses the title for the period,
 * then reads employees as two-row blocks from row 4 (index 3) onward.
 *
 * The prototype's PayrollEmployeeLine model is coarser than this form, so the
 * importer FOLDS the extra columns: OverTime + Annual Allowance + Seniority
 * allowance + Bonus → "Other Allowance"; Loan + NSSFPENSION + Others → "Other
 * Deduction". Net/totals stay exact; the per-component split isn't stored.
 */

/** Sheet name of the fill-in sheet — kept in sync with the importer. */
export const PAYROLL_BOOK_SHEET_NAME = "Payroll"

/** Payroll run types. */
export const PAYROLL_TYPES = [
  "Salary",
  "Bonus",
  "Salary & SIP(Seniority Indemnity Payment)",
]

/** Top header row — earnings side (10 columns A–J). */
const HEADER_TOP = [
  "Employee No.", "Employee Name", "Net Salary", "Total Earnings",
  "Basic Salary", "Position Allowance", "OverTime", "Annual Allowance",
  "Seniority allowance", "Bonus",
]
/** Bottom header row — deductions side. */
const HEADER_BOTTOM = [
  "", "", "", "Total Deductions",
  "Withholding TAX", "Advanced Payment", "Loan", "NSSFPENSION", "Others", "",
]

/** Marker placed in the Employee No. cell of the trailing summary row. */
const TOTAL_MARKER = "Total"

/**
 * Builds the "Payroll" sheet: title banner + two-row grouped header + one
 * EMPTY two-row block per active employee (Employee No. + Name pre-filled,
 * all amount cells blank for the user to complete) + a trailing "Total / count"
 * row. Mirrors the legacy `WABOOKS_Payroll_Book_SAMPLE_EN.xlsx` exactly.
 */
function buildPayrollSheet(
  roster: { no: string; name: string }[],
  title: string,
): XLSX.WorkSheet {
  const blankBottom = ["", "", "", "", "", "", "", "", "", ""]
  const rows: (string | number)[][] = [
    [title],
    HEADER_TOP,
    HEADER_BOTTOM,
  ]
  roster.forEach((e) => {
    // Top row = identity + earnings (blank); bottom row = deductions (blank).
    rows.push([e.no, e.name, "", "", "", "", "", "", "", ""])
    rows.push([...blankBottom])
  })
  // Trailing total row: "Total" + employee count (two-row block like the rest).
  rows.push([TOTAL_MARKER, String(roster.length), "", "", "", "", "", "", "", ""])
  rows.push([...blankBottom])

  const ws = XLSX.utils.aoa_to_sheet(rows)

  const merges: XLSX.Range[] = [
    { s: { c: 0, r: 0 }, e: { c: 9, r: 0 } },              // title banner across A:J
    { s: { c: 0, r: 1 }, e: { c: 0, r: 2 } },              // Employee No. (header)
    { s: { c: 1, r: 1 }, e: { c: 1, r: 2 } },              // Employee Name (header)
    { s: { c: 2, r: 1 }, e: { c: 2, r: 2 } },              // Net Salary (header)
  ]
  // Merge Employee No. / Name / Net across each 2-row block (employees + total).
  for (let i = 0; i <= roster.length; i++) {
    const top = 3 + i * 2
    merges.push({ s: { c: 0, r: top }, e: { c: 0, r: top + 1 } })
    merges.push({ s: { c: 1, r: top }, e: { c: 1, r: top + 1 } })
    merges.push({ s: { c: 2, r: top }, e: { c: 2, r: top + 1 } })
  }
  ws["!merges"] = merges

  ws["!cols"] = [
    { wch: 16 }, { wch: 20 }, { wch: 13 }, { wch: 14 }, { wch: 13 },
    { wch: 16 }, { wch: 11 }, { wch: 16 }, { wch: 17 }, { wch: 11 },
  ]
  return ws
}

/** Current period as the legacy title banner: "<YYYY> Year <MM> Month Payroll". */
function currentPeriodTitle(): string {
  const now = new Date()
  return `${now.getFullYear()} Year ${String(now.getMonth() + 1).padStart(2, "0")} Month Payroll`
}

/**
 * Generates and downloads the Payroll Book upload form, pre-filled with the
 * company's ACTIVE employees (Employee No. + Name) for the current month.
 */
export function downloadPayrollBookForm() {
  // Read the LIVE employee list (reflects edits/additions made in Settings),
  // not the static seed — and include only ACTIVE employees.
  const roster = useEmployeesStore.getState().employees
    .filter((e) => e.status === "Active")
    .map((e) => ({
      no: e.employeeNo,
      name: `${e.nameEn.family} ${e.nameEn.given}`.trim(),
    }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildPayrollSheet(roster, currentPeriodTitle()), PAYROLL_BOOK_SHEET_NAME)
  XLSX.writeFile(wb, "WABOOKS_Payroll_Book_SAMPLE_EN.xlsx")
}

/** Normalize a Type input to one of the canonical payroll types. */
export function normalizePayrollType(raw: string): string {
  const t = (raw || "").trim().toLowerCase()
  if (t.includes("bonus")) return "Bonus"
  if (t.includes("sip") || t.includes("seniority")) return "Salary & SIP(Seniority Indemnity Payment)"
  if (t.includes("salary")) return "Salary"
  return (raw || "").trim()
}

/**
 * Parses the title banner ("<YYYY> Year <MM> Month Payroll") into the payroll
 * period. Returns null if the title doesn't match the expected shape.
 */
export function parsePayrollPeriod(title: string): { monthYear: string; year: string; month: string } | null {
  const m = (title || "").match(/(\d{4})\s*Year\s*(\d{1,2})\s*Month/i)
  if (!m) return null
  const year = m[1]
  const month = m[2].padStart(2, "0")
  return { monthYear: `${month}-${year}`, year, month }
}
