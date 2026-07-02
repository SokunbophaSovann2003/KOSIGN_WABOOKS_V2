"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, FileSpreadsheet, Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import * as XLSX from "xlsx"
import { createReceipt } from "@/lib/api/receipts"
import { downloadReceiptForm, whtRate, RECEIPT_SHEET_NAME } from "@/lib/receipt-upload-template"

type UploadStatus = "complete" | "error"

/** One receipt = one flat row (no line items). */
interface UploadRow {
  id: string
  status: UploadStatus
  /** Field IDs that failed validation — rendered with red borders */
  errorFields: string[]
  errorMsg?: string
  issueDate: string
  receiptNo: string
  name: string
  taxId: string
  currency: string
  amount: string
  withholdingTax: string
  purposeAccount: string
  projectSite: string
  paymentMethod: string
  note: string
}

/** Editable fields shown as table columns (one row per receipt). */
const COLUMNS: { id: keyof UploadRow; label: string; required?: boolean; width?: string }[] = [
  { id: "receiptNo", label: "Receipt No.", required: true, width: "140px" },
  { id: "issueDate", label: "Issue Date", required: true, width: "120px" },
  { id: "name", label: "Contacts", required: true, width: "200px" },
  { id: "taxId", label: "Tax ID", width: "150px" },
  { id: "currency", label: "Currency", required: true, width: "100px" },
  { id: "amount", label: "Amount", required: true, width: "120px" },
  { id: "withholdingTax", label: "Withholding Tax", width: "200px" },
  { id: "purposeAccount", label: "Purpose/Account", width: "140px" },
  { id: "projectSite", label: "Project/Site", width: "120px" },
  { id: "paymentMethod", label: "Payment Method", width: "150px" },
  { id: "note", label: "Note", width: "200px" },
]

/** Column order in the legacy registration sheet (positional). */
const SHEET_COLS = [
  "issueDate", "receiptNo", "name", "taxId", "currency",
  "amount", "withholdingTax", "purposeAccount", "projectSite",
  "paymentMethod", "note", "remarks",
] as const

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

  const required: (keyof UploadRow)[] = ["receiptNo", "issueDate", "name", "currency", "amount"]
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
  if (row.amount && (isNaN(Number(row.amount)) || Number(row.amount) <= 0)) {
    if (!errorFields.includes("amount")) errorFields.push("amount")
    messages.push(`Invalid amount "${row.amount}"`)
  }

  if (errorFields.length === 0) return { status: "complete", errorFields: [] }
  return { status: "error", errorFields, errorMsg: messages.join("; ") }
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
        <linearGradient id="upload-cloud-grad-receipt" x1="6" y1="52" x2="58" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0707A" />
          <stop offset="50%" stopColor="#3FB984" />
          <stop offset="100%" stopColor="#4C90D9" />
        </linearGradient>
      </defs>
      <path
        d="M19 47a11 11 0 0 1-1.4-21.9 14.5 14.5 0 0 1 28-4.2A10.5 10.5 0 0 1 46 47H19Z"
        fill="url(#upload-cloud-grad-receipt)"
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

export default function ReceiptUploadPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState("")
  const [rows, setRows] = useState<UploadRow[]>([])
  const [saving, setSaving] = useState(false)

  const hasData = rows.length > 0
  const completeCount = rows.filter((r) => r.status === "complete").length
  const errorCount = rows.filter((r) => r.status === "error").length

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
      // Prefer the registration sheet; fall back to the first sheet.
      const ws = wb.Sheets[RECEIPT_SHEET_NAME] ?? wb.Sheets[wb.SheetNames[0]]
      // Clamp to the 12 template columns (and a sane row cap).
      const declared = XLSX.utils.decode_range(ws["!ref"] || "A1")
      const range = {
        s: { r: 0, c: 0 },
        e: { r: Math.min(declared.e.r, 10000), c: SHEET_COLS.length - 1 },
      }
      // Single header row → data from row 2 (index 1) onward, columns positional.
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "", range })
      const dataRows = matrix
        .slice(1)
        .filter((r) => r.some((cell) => String(cell ?? "").trim() !== ""))
      if (dataRows.length === 0) {
        toast.error("The Excel file has no receipt rows.")
        return
      }
      if (dataRows.length > 500) {
        toast.error("Maximum 500 receipts per upload.")
        return
      }

      const cellAt = (r: unknown[], key: string) =>
        String(r[(SHEET_COLS as readonly string[]).indexOf(key)] ?? "").trim()

      const parsed: UploadRow[] = dataRows.map((r, i) => {
        const currencyRaw = cellAt(r, "currency")
        const obj = {
          issueDate: cellAt(r, "issueDate"),
          receiptNo: cellAt(r, "receiptNo"),
          name: cellAt(r, "name"),
          taxId: cellAt(r, "taxId"),
          currency: currencyRaw ? (normalizeCurrency(currencyRaw) || currencyRaw) : "USD",
          amount: cellAt(r, "amount"),
          withholdingTax: cellAt(r, "withholdingTax"),
          purposeAccount: cellAt(r, "purposeAccount"),
          projectSite: cellAt(r, "projectSite"),
          paymentMethod: cellAt(r, "paymentMethod"),
          note: cellAt(r, "note"),
        }
        const { status, errorFields, errorMsg } = validateRow(obj)
        return { ...obj, id: `rcpt-${i}`, status, errorFields, errorMsg }
      })
      setRows(parsed)
      toast.success(`Loaded ${parsed.length} receipts. Review and save.`)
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
        await createReceipt({
          receiptNo: r.receiptNo,
          issueDate: r.issueDate,
          name: r.name,
          taxId: r.taxId,
          currency: (normalizeCurrency(r.currency) || "USD") as "USD" | "KHR",
          amount: Number(r.amount),
          withholdingTax: r.withholdingTax,
          purposeAccount: r.purposeAccount,
          projectSite: r.projectSite,
          paymentMethod: r.paymentMethod,
          note: r.note,
        })
      }
      toast.success(`${validRows.length} receipt(s) saved successfully.`)
      router.push("/expenses/receipts")
    } catch (err) {
      console.error("Bulk upload save failed", err)
      toast.error("Failed to save receipts.")
    } finally {
      setSaving(false)
    }
  }, [rows, router])

  const removeRow = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id))

  /** Edit one cell → re-validate that receipt, update status */
  const updateCell = (id: string, field: keyof UploadRow, value: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        const updated = {
          ...r,
          [field]: field === "currency" ? value.toUpperCase() : value,
        } as UploadRow
        const { status, errorFields, errorMsg } = validateRow(updated)
        return { ...updated, status, errorFields, errorMsg }
      })
    )
  }

  return (
    <div>
      {/* Title row + Back */}
      <div className="flex items-start justify-between gap-3 flex-wrap pb-3 mb-3 border-b border-gray-200">
        <h1 className="text-[20px] font-bold text-gray-800 leading-tight">
          {hasData ? "Receipt Upload" : "Receipt Upload > Upload with Excel"}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={() => router.push("/expenses/receipts")}>
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
          </Button>
          {hasData && (
            <Button
              size="sm"
              className="h-[30px] px-6 bg-[#0069B9] hover:bg-[#0057A0] text-sm font-bold !text-white hover:!text-white"
              onClick={handleSave}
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
                <li>* Maximum number of Receipts that can be uploaded with excel file is 500 items.</li>
              </ul>
              <Button
                size="sm"
                className="h-[30px] px-4 bg-[#107C41] hover:bg-[#0d6635] !text-white hover:!text-white text-sm font-bold shrink-0 [&_svg]:text-white"
                onClick={downloadReceiptForm}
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

      {/* Preview state — read-only status counters + table (one row per receipt) */}
      {hasData && (
        <>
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
          </div>

          <div className="bg-white border border-gray-200 rounded-md overflow-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
            <table className="w-full text-sm" style={{ minWidth: "max-content" }}>
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-2 py-2 text-left text-sm font-semibold text-gray-800" style={{ minWidth: "50px" }}>No.</th>
                  {COLUMNS.map((c) => (
                    <th
                      key={c.id}
                      className="px-2 py-2 text-left text-sm font-semibold text-gray-800"
                      style={{ minWidth: c.width }}
                    >
                      {c.label}
                      {c.required && <span className="ml-1 !text-[#CB0D0D]">●</span>}
                    </th>
                  ))}
                  <th className="px-2 py-2 text-right text-sm font-semibold text-gray-800" style={{ minWidth: "100px" }}>WHT</th>
                  <th className="px-2 py-2 text-right text-sm font-semibold text-gray-800" style={{ minWidth: "120px" }}>Amount (KHR)</th>
                  <th className="px-2 py-2" style={{ minWidth: "40px" }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const amt = Number(r.amount) || 0
                  const wht = amt * whtRate(r.withholdingTax)
                  const khr = r.currency === "KHR" ? amt : amt * 4026
                  return (
                    <tr
                      key={r.id}
                      className={cn("border-b border-gray-100", r.status === "error" && "bg-red-50")}
                      title={r.status === "error" ? r.errorMsg : undefined}
                    >
                      <td className="px-2 py-2 text-sm text-gray-600">{i + 1}</td>
                      {COLUMNS.map((c) => {
                        const value = (r as unknown as Record<string, unknown>)[c.id] as string
                        const isErrorCell = r.errorFields.includes(c.id)
                        return (
                          <td key={c.id} className="px-2 py-1 whitespace-nowrap">
                            <Input
                              value={value || ""}
                              onChange={(e) => updateCell(r.id, c.id, e.target.value)}
                              className={cn(
                                "h-[30px] bg-white",
                                isErrorCell && "border-[#CB0D0D] focus-visible:ring-[#CB0D0D]"
                              )}
                              placeholder={c.required ? "Required" : ""}
                            />
                          </td>
                        )
                      })}
                      <td className="px-2 py-2 text-sm text-gray-700 text-right whitespace-nowrap">
                        {wht > 0 ? formatMoney(wht, r.currency) : "—"}
                      </td>
                      <td className="px-2 py-2 text-sm text-gray-800 text-right whitespace-nowrap">
                        {formatMoney(khr, "KHR")}
                      </td>
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(r.id)}
                          className="h-5 w-5 inline-flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-red-500"
                          aria-label="Remove receipt"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
