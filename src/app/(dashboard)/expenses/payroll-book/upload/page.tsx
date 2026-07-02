"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, FileSpreadsheet, Upload } from "lucide-react"
import { ColumnDef } from "@tanstack/react-table"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { ConfirmDeleteModal } from "@/components/shared/ConfirmDeleteModal"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import * as XLSX from "xlsx"
import { createPayrollEntry } from "@/lib/api/payroll-book"
import { downloadPayrollBookForm, normalizePayrollType, parsePayrollPeriod, PAYROLL_BOOK_SHEET_NAME } from "@/lib/payroll-book-upload-template"

type UploadStatus = "complete" | "error"

/** One employee, parsed from a two-row block and folded into the data model. */
interface EmployeeRow {
  employeeId: string
  name: string
  basicSalary: string
  positionAllowance: string
  /** OverTime + Annual Allowance + Seniority allowance + Bonus, folded. */
  otherAllowance: string
  withholdingTax: string
  advancedPayment: string
  /** Loan + NSSFPENSION + Others, folded. */
  otherDeduction: string
}

/** One payroll run (the whole file = one period) + its employee blocks. */
interface UploadRow {
  id: string
  status: UploadStatus
  errorFields: string[]
  errorMsg?: string
  date: string
  monthYear: string
  type: string
  subject: string
  currency: string
  remarks: string
  employees: EmployeeRow[]
}

/** Column indices in the legacy "Payroll" sheet. */
const COL = {
  empNo: 0, name: 1, net: 2, totalEarnOrDed: 3,
  basic: 4, position: 5, overtime: 6, annual: 7, seniority: 8, bonus: 9,
  // bottom row reuses the same columns for the deduction side:
  wht: 4, advanced: 5, loan: 6, nssf: 7, others: 8,
}

/** Normalize currency input → "KHR" or "USD" */
function normalizeCurrency(raw: string): "KHR" | "USD" | "" {
  const c = raw.trim().toUpperCase()
  if (c === "KHR" || c === "USD") return c
  return ""
}

function validateRow(row: Omit<UploadRow, "id" | "status" | "errorMsg" | "errorFields">): {
  status: UploadStatus
  errorFields: string[]
  errorMsg?: string
} {
  const errorFields: string[] = []
  const messages: string[] = []

  const required: (keyof UploadRow)[] = ["subject", "monthYear", "date", "type", "currency"]
  for (const f of required) {
    const v = (row as Record<string, unknown>)[f]
    if (!v || String(v).trim() === "") {
      errorFields.push(f as string)
      messages.push(`Missing ${f}`)
    }
  }
  if (row.currency && row.currency !== "KHR" && row.currency !== "USD") {
    if (!errorFields.includes("currency")) errorFields.push("currency")
    messages.push(`Invalid currency "${row.currency}"`)
  }

  if (row.employees.length === 0) {
    errorFields.push("employees")
    messages.push("No employee lines")
  } else {
    const bad = row.employees.some(
      (e) => !e.name.trim() || isNaN(Number(e.basicSalary)) || Number(e.basicSalary) < 0
    )
    if (bad) {
      errorFields.push("employees")
      messages.push("One or more employee lines are invalid")
    }
  }

  if (errorFields.length === 0) return { status: "complete", errorFields: [] }
  return { status: "error", errorFields, errorMsg: messages.join("; ") }
}

const num = (s: string) => Number(s) || 0

/** Per-run earnings / deductions / net for the preview summary. */
function computeTotals(row: UploadRow): { earnings: number; deductions: number; net: number } {
  let earnings = 0
  let deductions = 0
  for (const e of row.employees) {
    earnings += num(e.basicSalary) + num(e.positionAllowance) + num(e.otherAllowance)
    deductions += num(e.withholdingTax) + num(e.advancedPayment) + num(e.otherDeduction)
  }
  return { earnings, deductions, net: earnings - deductions }
}

function formatMoney(value: number, currency: string): string {
  if (currency === "KHR") return `R${Math.round(value).toLocaleString()}`
  return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** Decorative multi-color gradient upload-cloud (matches legacy "Upload with Excel" art). */
function GradientUploadCloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="upload-cloud-grad-payroll" x1="6" y1="52" x2="58" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0707A" />
          <stop offset="50%" stopColor="#3FB984" />
          <stop offset="100%" stopColor="#4C90D9" />
        </linearGradient>
      </defs>
      <path
        d="M19 47a11 11 0 0 1-1.4-21.9 14.5 14.5 0 0 1 28-4.2A10.5 10.5 0 0 1 46 47H19Z"
        fill="url(#upload-cloud-grad-payroll)"
      />
      <path
        d="M32 41V28m0 0-5.5 5.5M32 28l5.5 5.5"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function PayrollBookUploadPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState("")
  const [rows, setRows] = useState<UploadRow[]>([])
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const hasData = rows.length > 0
  const completeCount = rows.filter((r) => r.status === "complete").length
  const errorCount = rows.filter((r) => r.status === "error").length
  const employeeCount = rows.reduce((n, r) => n + r.employees.length, 0)

  const handleBrowse = () => fileInputRef.current?.click()

  const handleImport = useCallback(async () => {
    const file = fileInputRef.current?.files?.[0]
    if (!file) {
      toast.error("Please choose a file first.")
      return
    }
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: "array" })
      // Prefer the "Payroll" sheet; fall back to the first sheet.
      const ws = wb.Sheets[PAYROLL_BOOK_SHEET_NAME] ?? wb.Sheets[wb.SheetNames[0]]
      const declared = XLSX.utils.decode_range(ws["!ref"] || "A1")
      const range = { s: { r: 0, c: 0 }, e: { r: Math.min(declared.e.r, 10000), c: 9 } }
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "", range })
      if (matrix.length < 4) {
        toast.error("The Excel file has no payroll rows.")
        return
      }

      const cell = (r: unknown[] | undefined, c: number) => String(r?.[c] ?? "").trim()

      // Row 0 = title banner → the single payroll period.
      const title = cell(matrix[0], 0)
      const period = parsePayrollPeriod(title)

      // Employees: two-row blocks from row 4 (index 3). A row with an Employee
      // Name starts a block; the next (name-less) row holds its deductions.
      const employees: EmployeeRow[] = []
      let i = 3
      while (i < matrix.length) {
        const top = matrix[i]
        // Trailing "Total / count" summary row marks the end of the roster.
        if (cell(top, COL.empNo).toLowerCase() === "total") break
        if (!cell(top, COL.name)) { i++; continue }
        const next = matrix[i + 1]
        const bottom = next && !cell(next, COL.name) ? next : undefined
        // Fold the extra columns into the model's catch-all buckets.
        const otherAllowance =
          num(cell(top, COL.overtime)) + num(cell(top, COL.annual)) +
          num(cell(top, COL.seniority)) + num(cell(top, COL.bonus))
        const otherDeduction =
          num(cell(bottom, COL.loan)) + num(cell(bottom, COL.nssf)) + num(cell(bottom, COL.others))
        employees.push({
          employeeId: cell(top, COL.empNo),
          name: cell(top, COL.name),
          basicSalary: cell(top, COL.basic),
          positionAllowance: cell(top, COL.position),
          otherAllowance: String(otherAllowance),
          withholdingTax: cell(bottom, COL.wht),
          advancedPayment: cell(bottom, COL.advanced),
          otherDeduction: String(otherDeduction),
        })
        i += bottom ? 2 : 1
      }

      if (employees.length === 0) {
        toast.error("No employee rows found in the file.")
        return
      }

      const monthYear = period?.monthYear ?? ""
      const run: Omit<UploadRow, "id" | "status" | "errorMsg" | "errorFields"> = {
        date: period ? `01-${period.month}-${period.year}` : "",
        monthYear,
        type: "Salary",
        subject: title || (monthYear ? `${monthYear} Payroll` : "Payroll"),
        currency: "USD",
        remarks: "",
        employees,
      }
      const { status, errorFields, errorMsg } = validateRow(run)
      setRows([{ ...run, id: "run-0", status, errorFields, errorMsg }])
      toast.success(`Loaded 1 payroll run (${employees.length} employees). Review and save.`)
    } catch (e) {
      console.error(e)
      toast.error("Failed to read Excel file.")
    }
  }, [])

  const handleSave = useCallback(async () => {
    const validRows = rows.filter((r) => r.status === "complete")
    if (validRows.length === 0) {
      toast.error("No valid rows to save.")
      return
    }
    setSaving(true)
    try {
      for (const r of validRows) {
        await createPayrollEntry({
          date: r.date,
          monthYear: r.monthYear,
          type: normalizePayrollType(r.type),
          subject: r.subject,
          currency: (normalizeCurrency(r.currency) || "USD") as "USD" | "KHR",
          remarks: r.remarks,
          employees: r.employees.map((e) => ({
            employeeId: e.employeeId,
            name: e.name,
            position: "",
            basicSalary: num(e.basicSalary),
            positionAllowance: num(e.positionAllowance),
            otherAllowance: num(e.otherAllowance),
            advancedPayment: num(e.advancedPayment),
            withholdingTax: num(e.withholdingTax),
            otherDeduction: num(e.otherDeduction),
          })),
        })
      }
      toast.success(`${validRows.length} payroll run(s) saved successfully.`)
      router.push("/expenses/payroll-book")
    } catch (err) {
      console.error("Bulk upload save failed", err)
      toast.error("Failed to save payroll runs.")
    } finally {
      setSaving(false)
    }
  }, [rows, router])

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      {/* Title row + Back */}
      <div className="flex items-start justify-between gap-3 flex-wrap pb-3 mb-3 border-b border-gray-200">
        <h1 className="text-[20px] font-bold text-gray-800 leading-tight">
          {hasData ? "Payroll Upload" : "Payroll Upload > Upload with Excel"}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={() => router.push("/expenses/payroll-book")}>
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
          </Button>
          {hasData && (
            <Button
              size="sm"
              className="h-[30px] px-6 bg-[#0069B9] hover:bg-[#0057A0] text-sm font-bold !text-white hover:!text-white"
              onClick={() => setConfirmOpen(true)}
              disabled={saving || errorCount > 0 || completeCount === 0}
            >
              Save
            </Button>
          )}
        </div>
      </div>

      {/* Empty state — instructions panel + file picker */}
      {!hasData && (
        <>
          {/* Instruction panel — light gray */}
          <div className="bg-[#f7f7f7] border border-gray-200 rounded-md px-6 py-5">
            <div className="flex items-start gap-5">
              <GradientUploadCloud className="h-16 w-16 shrink-0" />
              <ul className="flex-1 space-y-1.5 text-sm text-gray-700 leading-relaxed">
                <li>* Please download excel format by clicking &quot;Download Form&quot;, and complete the form.</li>
                <li>* An error could be occur if you edit or delete Items in the provided form.</li>
                <li>* Each file covers one payroll period; the title row sets the Month/Year.</li>
              </ul>
              <Button
                size="sm"
                className="h-[30px] px-4 bg-[#107C41] hover:bg-[#0d6635] !text-white hover:!text-white text-sm font-bold shrink-0 [&_svg]:text-white"
                onClick={downloadPayrollBookForm}
              >
                <FileSpreadsheet className="h-4 w-4 mr-1" /> Download Form
              </Button>
            </div>
          </div>

          {/* File picker — sits below / outside the instruction panel */}
          <div className="mt-4 flex items-center gap-2">
            <Input
              value={fileName}
              readOnly
              placeholder="No File chosen"
              className="flex-1 max-w-md bg-gray-50"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
            />
            <Button
              variant="outline"
              size="sm"
              className="h-[30px] px-4 border-gray-300 !text-gray-600 hover:bg-gray-50 hover:!text-gray-700"
              onClick={handleBrowse}
            >
              Browse
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-[30px] px-5"
              onClick={handleImport}
            >
              <Upload className="h-4 w-4 mr-1" /> Import
            </Button>
          </div>
        </>
      )}

      {/* Preview state — read-only status counters + table (the payroll run) */}
      {hasData && (
        <div className="flex flex-1 min-h-0 flex-col">
          <div className="flex items-center gap-6 mb-3 px-1 text-sm font-bold select-none">
            <span className="text-[#0069B9]">
              All <span className="ml-1 font-normal text-gray-500">{rows.length}</span>
            </span>
            <span className="text-[#107C41]">
              Complete <span className="ml-1 font-normal text-gray-500">{completeCount}</span>
            </span>
            <span className="text-[#CB0D0D]">
              Error <span className="ml-1 font-normal text-gray-500">{errorCount}</span>
            </span>
            <span className="text-gray-400 font-normal">
              {employeeCount} employee{employeeCount === 1 ? "" : "s"}
            </span>
          </div>

          <div className="flex flex-1 min-h-0 flex-col gap-6">
            {rows.map((r) => {
              const { earnings, deductions, net } = computeTotals(r)
              const cur = r.currency
              const earnOf = (e: EmployeeRow) => num(e.basicSalary) + num(e.positionAllowance) + num(e.otherAllowance)
              const dedOf = (e: EmployeeRow) => num(e.withholdingTax) + num(e.advancedPayment) + num(e.otherDeduction)
              const columns: ColumnDef<EmployeeRow>[] = [
                { accessorKey: "employeeId", header: "Employee No.", cell: ({ row }) => <span>{row.original.employeeId || "—"}</span>, meta: { minWidth: "140px" } },
                { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="font-medium text-gray-800">{row.original.name || "—"}</span>, meta: { minWidth: "180px" } },
                { id: "net", header: () => <div className="text-right">Net Salary</div>, cell: ({ row }) => <div className="text-right font-medium text-gray-900">{formatMoney(earnOf(row.original) - dedOf(row.original), cur)}</div>, meta: { minWidth: "120px" } },
                { id: "earnings", header: () => <div className="text-right">Total Earnings</div>, cell: ({ row }) => <div className="text-right">{formatMoney(earnOf(row.original), cur)}</div>, meta: { minWidth: "120px" } },
                { id: "deductions", header: () => <div className="text-right">Total Deductions</div>, cell: ({ row }) => <div className="text-right text-red-600">{formatMoney(dedOf(row.original), cur)}</div>, meta: { minWidth: "130px" } },
              ]
              const totalCells = {
                count: r.employees.length,
                cells: [
                  { colId: "net", value: formatMoney(net, cur) },
                  { colId: "earnings", value: formatMoney(earnings, cur) },
                  { colId: "deductions", value: formatMoney(deductions, cur) },
                ],
              }
              return (
                <div
                  key={r.id}
                  className={cn(
                    "flex flex-1 min-h-0 flex-col rounded-md border bg-white overflow-hidden",
                    r.status === "error" ? "border-red-200" : "border-gray-200"
                  )}
                >
                  {/* Employee table — Employee No., Name, Net Salary, Total Earnings, Total Deductions */}
                  <ContactsDataTable
                    columns={columns}
                    data={r.employees}
                    borderless
                    pageSize={100000}
                    emptyState={<div className="text-gray-400">No employees in this file.</div>}
                    footerData={{
                      firstAmountColId: "net",
                      labelColId: "employeeId",
                      countColId: "name",
                      labelSticky: false,
                      amountAlign: "right",
                      countUnit: "employee",
                      label: "Total",
                      stickyBottom: true,
                      ...(r.currency === "KHR" ? { khr: totalCells } : { usd: totalCells }),
                    }}
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleSave}
        title="Confirmation"
        description="Would you like to save the uploaded Payroll Excel file?"
        confirmLabel="Save"
        cancelLabel="Cancel"
      />
    </div>
  )
}
