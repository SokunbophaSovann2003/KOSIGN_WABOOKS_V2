"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Printer, Maximize2, Minimize2, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { PayrollEmployeeLine } from "@/lib/mockData/payrolls.mock"

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function fmt(amount: number, currency: "USD" | "KHR") {
  const prefix = currency === "USD" ? "$" : "R"
  return prefix + amount.toLocaleString(undefined, { minimumFractionDigits: currency === "USD" ? 2 : 0 })
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

/** Build the standalone payslip print document (mirrors the legacy printed payslip). */
function buildPayslipHtml(
  employee: PayrollEmployeeLine,
  headerTitle: string,
  currency: "USD" | "KHR",
): string {
  const row = (label: string, value: number, cls = "") =>
    `<div class="row ${cls}"><span>${esc(label)}</span><span>${fmt(value, currency)}</span></div>`
  const earnings = [
    row("Basic Salary", employee.basicSalary),
    row("Position Allowance", employee.positionAllowance),
    row("OverTime", employee.overtime ?? 0),
    row("Annual Allowance", employee.annualAllowance ?? 0),
    row("Seniority allowance", employee.seniorityAllowance ?? 0),
    row("Bonus", employee.bonus ?? 0),
    row("Total Earnings", employee.earnings, "total"),
  ].join("")
  const deductions = [
    row("Withholding TAX", employee.withholdingTax),
    row("Advanced Payment", employee.advancedPayment),
    row("Loan", employee.loan ?? 0),
    row("Other", employee.otherDeduction),
    row("Total Deductions", employee.deductions, "total"),
  ].join("")
  return `<!doctype html><html><head><meta charset="utf-8"><title>Payroll &gt; Details</title>
<style>
  @page { size: A4 portrait; margin: 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #1f2937; font-family: Inter, "Helvetica Neue", Arial, "Noto Sans Khmer", sans-serif; }
  .sheet { max-width: 460px; margin: 0 auto; padding: 4px; }
  h1 { text-align: center; font-size: 16px; font-weight: 700; margin: 0 0 22px; }
  .meta { font-size: 14px; font-weight: 500; color: #1f2937; margin: 3px 0; }
  .meta-gap { margin-bottom: 16px; }
  .sec { font-size: 14px; font-weight: 600; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; margin: 18px 0 2px; }
  .row { display: flex; justify-content: space-between; font-size: 14px; padding: 7px 2px; border-bottom: 1px solid #f3f4f6; }
  .row.total { font-weight: 700; color: #111827; border-bottom: none; }
  .net { display: flex; justify-content: space-between; font-size: 15px; font-weight: 700; color: #0069B9; padding: 12px 2px 0; margin-top: 14px; }
</style></head>
<body>
  <div class="sheet">
    <h1>${esc(headerTitle)}</h1>
    <div class="meta">Employee No. : ${esc(employee.employeeNo || "—")}</div>
    <div class="meta meta-gap">Name : ${esc(employee.name)}</div>
    <div class="sec">Earnings</div>
    ${earnings}
    <div class="sec">Deductions</div>
    ${deductions}
    <div class="net"><span>Net Salary</span><span>${fmt(employee.netSalary, currency)}</span></div>
  </div>
</body></html>`
}

/** Print the payslip via a hidden iframe (no popup, isolated from the app's print CSS). */
function printPayslip(html: string) {
  const iframe = document.createElement("iframe")
  iframe.setAttribute("aria-hidden", "true")
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;"
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow?.document
  if (!doc) { iframe.remove(); return }
  doc.open()
  doc.write(html)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => iframe.remove(), 500)
  }, 250)
}

interface PayslipPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: PayrollEmployeeLine | null
  monthYear: string          // "MM-YYYY"
  type: string               // payroll run type, e.g. "Salary"
  currency: "USD" | "KHR"
}

function Row({ label, value, currency, total, net }: {
  label: string; value: number; currency: "USD" | "KHR"; total?: boolean; net?: boolean
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-3 py-2 text-sm",
        total && "bg-gray-50 font-semibold text-gray-900",
        net && "bg-gray-50 font-bold text-[#0069B9]",
        !total && !net && "text-gray-700",
      )}
    >
      <span>{label}</span>
      <span className={cn(!total && !net && "tabular-nums")}>{fmt(value, currency)}</span>
    </div>
  )
}

export function PayslipPreviewModal({
  open,
  onOpenChange,
  employee,
  monthYear,
  type,
  currency,
}: PayslipPreviewModalProps) {
  const [isMaximized, setIsMaximized] = useState(false)

  if (!employee) return null

  const m = monthYear.match(/^(\d{1,2})-(\d{4})$/)
  const monthName = m ? MONTHS[Number(m[1]) - 1] : monthYear
  const year = m ? m[2] : ""
  const headerTitle = m ? `Year ${year} Month ${m[1].padStart(2, "0")} ${type}` : type

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className={cn(
          "p-0 gap-0 overflow-hidden flex flex-col",
          isMaximized ? "w-[700px] max-w-[700px] h-[85vh]" : "w-[500px] max-w-[500px] h-[600px]",
        )}
      >
        <DialogDescription className="sr-only">
          Payslip preview for {employee.name}, {monthName} {year}.
        </DialogDescription>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5">
          <DialogTitle className="text-base font-semibold text-gray-800">Preview Attachments</DialogTitle>
          <div className="flex items-center gap-2 text-gray-500">
            <button type="button" onClick={() => setIsMaximized((v) => !v)} className="rounded-sm p-0.5 hover:text-gray-800" title={isMaximized ? "Restore" : "Maximize"}>
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => onOpenChange(false)} className="rounded-sm p-0.5 hover:text-gray-800" title="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable payslip */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {/* Title block */}
          <div className="pb-4 text-center">
            <h3 className="text-[15px] font-bold text-gray-900">{headerTitle}</h3>
          </div>
          <div className="space-y-1 pb-4 text-sm font-medium text-gray-800">
            <p>Employee No. : {employee.employeeNo || "—"}</p>
            <p>Name : {employee.name}</p>
          </div>

          {/* Earnings */}
          <p className="mt-2 border-b border-gray-200 pb-1 text-sm text-gray-400">Earnings</p>
          <div className="divide-y divide-gray-100">
            <Row label="Basic Salary" value={employee.basicSalary} currency={currency} />
            <Row label="Position Allowance" value={employee.positionAllowance} currency={currency} />
            <Row label="OverTime" value={employee.overtime ?? 0} currency={currency} />
            <Row label="Annual Allowance" value={employee.annualAllowance ?? 0} currency={currency} />
            <Row label="Seniority allowance" value={employee.seniorityAllowance ?? 0} currency={currency} />
            <Row label="Bonus" value={employee.bonus ?? 0} currency={currency} />
            <Row label="Total Earnings" value={employee.earnings} currency={currency} total />
          </div>

          {/* Deductions */}
          <p className="mt-5 border-b border-gray-200 pb-1 text-sm text-gray-400">Deductions</p>
          <div className="divide-y divide-gray-100">
            <Row label="Withholding TAX" value={employee.withholdingTax} currency={currency} />
            <Row label="Advanced Payment" value={employee.advancedPayment} currency={currency} />
            <Row label="Loan" value={employee.loan ?? 0} currency={currency} />
            <Row label="Other" value={employee.otherDeduction} currency={currency} />
            <Row label="Total Deductions" value={employee.deductions} currency={currency} total />
          </div>

          {/* Net */}
          <div className="mt-5">
            <Row label="Net Salary" value={employee.netSalary} currency={currency} net />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-center border-t border-gray-200 px-5 py-3">
          <Button variant="outline" onClick={() => printPayslip(buildPayslipHtml(employee, headerTitle, currency))} className="border-gray-300 text-gray-700 hover:bg-gray-50">
            <Printer className="h-4 w-4 mr-1.5" /> Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
