"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, FileSpreadsheet, Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import * as XLSX from "xlsx"
import { createInvoice } from "@/lib/api/invoices"
import { downloadInvoiceForm, taxTypeToRate } from "@/lib/invoice-upload-template"
import type { InvoiceType } from "@/types/invoice.types"

type UploadStatus = "complete" | "error"

/** One raw line item parsed from a spreadsheet row. */
interface ItemRow {
  item: string
  specification: string
  quantity: string
  unit: string
  unitPrice: string
  discount: string
  amount: string
  taxType: string
  remarks: string
}

/** One invoice = a header + its line items (grouped from consecutive rows). */
interface UploadRow {
  id: string
  status: UploadStatus
  /** Header field IDs that failed validation — rendered with red borders */
  errorFields: string[]
  errorMsg?: string
  issueDate: string
  invoiceNo: string
  invoiceType: string
  contacts: string
  taxId: string
  currency: string
  dueDate: string
  purposeAccount: string
  projectSite: string
  note: string
  items: ItemRow[]
}

/** Editable header fields shown as table columns (one row per invoice). */
const COLUMNS: { id: keyof UploadRow; label: string; required?: boolean; width?: string }[] = [
  { id: "invoiceNo", label: "Invoice No.", required: true, width: "130px" },
  { id: "issueDate", label: "Issue Date", required: true, width: "120px" },
  { id: "invoiceType", label: "Type", required: true, width: "90px" },
  { id: "contacts", label: "Contacts", required: true, width: "180px" },
  { id: "taxId", label: "Tax ID", width: "150px" },
  { id: "currency", label: "Currency", required: true, width: "100px" },
  { id: "dueDate", label: "Due Date", width: "120px" },
  { id: "purposeAccount", label: "Purpose/Account", width: "140px" },
  { id: "projectSite", label: "Project/Site", width: "120px" },
  { id: "note", label: "Note", width: "200px" },
]

/** Column order in the legacy "Invoice" sheet (positional). */
const SHEET_COLS = [
  "issueDate", "invoiceNo", "invoiceType", "contacts", "taxId",
  "currency", "dueDate", "purposeAccount", "projectSite", "note",
  "item", "specification", "quantity", "unit", "unitPrice",
  "discount", "amount", "taxType", "remarks",
] as const

/** Normalize Invoice Type input → "T" or "C" (accepts T/C/tax/commercial). */
function normalizeType(raw: string): string {
  const t = raw.trim().toLowerCase()
  if (t === "t" || t === "tax" || t.includes("tax")) return "T"
  if (t === "c" || t === "commercial" || t.includes("comm")) return "C"
  return raw.trim()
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

  const required: (keyof UploadRow)[] = ["invoiceNo", "issueDate", "invoiceType", "contacts", "currency"]
  for (const f of required) {
    const v = (row as Record<string, unknown>)[f]
    if (!v || String(v).trim() === "") {
      errorFields.push(f as string)
      messages.push(`Missing ${f}`)
    }
  }
  if (row.invoiceType && row.invoiceType !== "T" && row.invoiceType !== "C") {
    if (!errorFields.includes("invoiceType")) errorFields.push("invoiceType")
    messages.push(`Invalid type "${row.invoiceType}" (use T or C)`)
  }
  if (row.currency && row.currency !== "KHR" && row.currency !== "USD") {
    if (!errorFields.includes("currency")) errorFields.push("currency")
    messages.push(`Invalid currency "${row.currency}"`)
  }

  // Line items: ≥1, each with item name + valid quantity + valid unit price.
  if (row.items.length === 0) {
    errorFields.push("items")
    messages.push("No line items")
  } else {
    const bad = row.items.some(
      (it) =>
        !it.item.trim() ||
        isNaN(Number(it.quantity)) ||
        Number(it.quantity) <= 0 ||
        isNaN(Number(it.unitPrice)) ||
        Number(it.unitPrice) < 0
    )
    if (bad) {
      errorFields.push("items")
      messages.push("One or more line items are invalid")
    }
  }

  if (errorFields.length === 0) return { status: "complete", errorFields: [] }
  return { status: "error", errorFields, errorMsg: messages.join("; ") }
}

/** Per-invoice total (subtotal + tax) for the preview summary. */
function computeTotal(row: UploadRow): number {
  return row.items.reduce((sum, it) => {
    const qty = Number(it.quantity) || 0
    const price = Number(it.unitPrice) || 0
    const disc = Number(it.discount) || 0
    const amt = it.amount && !isNaN(Number(it.amount)) ? Number(it.amount) : qty * price - disc
    return sum + amt + amt * taxTypeToRate(it.taxType)
  }, 0)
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
        <linearGradient id="upload-cloud-grad-invoice" x1="6" y1="52" x2="58" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0707A" />
          <stop offset="50%" stopColor="#3FB984" />
          <stop offset="100%" stopColor="#4C90D9" />
        </linearGradient>
      </defs>
      <path
        d="M19 47a11 11 0 0 1-1.4-21.9 14.5 14.5 0 0 1 28-4.2A10.5 10.5 0 0 1 46 47H19Z"
        fill="url(#upload-cloud-grad-invoice)"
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

export default function InvoiceUploadPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState("")
  const [rows, setRows] = useState<UploadRow[]>([])
  const [saving, setSaving] = useState(false)

  const hasData = rows.length > 0
  const completeCount = rows.filter((r) => r.status === "complete").length
  const errorCount = rows.filter((r) => r.status === "error").length
  const lineItemCount = rows.reduce((n, r) => n + r.items.length, 0)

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
      // Prefer the "Invoice" sheet; fall back to the first sheet.
      const ws = wb.Sheets["Invoice"] ?? wb.Sheets[wb.SheetNames[0]]
      // Excel files often declare a hugely inflated sheet range from stray
      // formatting; clamp to the 19 template columns (and a sane row cap).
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
        toast.error("The Excel file has no invoice rows.")
        return
      }

      // Group consecutive rows into invoices: a row with an Invoice No. starts a
      // new invoice; rows without one add line items to the current invoice.
      const groups: UploadRow[] = []
      let current: UploadRow | null = null
      const cellAt = (r: unknown[], key: string) =>
        String(r[(SHEET_COLS as readonly string[]).indexOf(key)] ?? "").trim()
      const buildItem = (r: unknown[]): ItemRow => ({
        item: cellAt(r, "item"),
        specification: cellAt(r, "specification"),
        quantity: cellAt(r, "quantity"),
        unit: cellAt(r, "unit"),
        unitPrice: cellAt(r, "unitPrice"),
        discount: cellAt(r, "discount"),
        amount: cellAt(r, "amount"),
        taxType: cellAt(r, "taxType") || "1",
        remarks: cellAt(r, "remarks"),
      })

      dataRows.forEach((r) => {
        const invoiceNo = cellAt(r, "invoiceNo")
        if (invoiceNo || !current) {
          // Start a new invoice group (also covers an orphan first item row).
          const currencyRaw = cellAt(r, "currency")
          current = {
            id: `inv-${groups.length}`,
            status: "complete",
            errorFields: [],
            issueDate: cellAt(r, "issueDate"),
            invoiceNo,
            invoiceType: normalizeType(cellAt(r, "invoiceType")) || "T",
            contacts: cellAt(r, "contacts"),
            taxId: cellAt(r, "taxId"),
            currency: currencyRaw ? (normalizeCurrency(currencyRaw) || currencyRaw) : "USD",
            dueDate: cellAt(r, "dueDate"),
            purposeAccount: cellAt(r, "purposeAccount"),
            projectSite: cellAt(r, "projectSite"),
            note: cellAt(r, "note"),
            items: [buildItem(r)],
          }
          groups.push(current)
        } else {
          // Continuation row → append a line item to the current invoice.
          current.items.push(buildItem(r))
        }
      })

      if (groups.length > 500) {
        toast.error("Maximum 500 invoices per upload.")
        return
      }

      const parsed = groups.map((g) => {
        const { status, errorFields, errorMsg } = validateRow(g)
        return { ...g, status, errorFields, errorMsg }
      })
      setRows(parsed)
      toast.success(`Loaded ${parsed.length} invoices (${lineItemCountOf(parsed)} line items). Review and save.`)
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
        await createInvoice({
          invoiceNo: r.invoiceNo,
          type: (normalizeType(r.invoiceType) === "C" ? "commercial" : "tax") as InvoiceType,
          issueDate: r.issueDate,
          dueDate: r.dueDate,
          contactName: r.contacts,
          taxId: r.taxId,
          currency: (normalizeCurrency(r.currency) || "USD") as "USD" | "KHR",
          purposeAccount: r.purposeAccount,
          projectSite: r.projectSite,
          note: r.note,
          items: r.items.map((it) => ({
            item: it.item,
            specification: it.specification,
            quantity: Number(it.quantity),
            unit: it.unit,
            unitPrice: Number(it.unitPrice),
            discount: Number(it.discount) || 0,
            amount: it.amount && !isNaN(Number(it.amount)) ? Number(it.amount) : undefined,
            taxType: it.taxType,
            remarks: it.remarks,
          })),
        })
      }
      toast.success(`${validRows.length} invoice(s) saved successfully.`)
      router.push("/sales/invoice")
    } catch (err) {
      console.error("Bulk upload save failed", err)
      toast.error("Failed to save invoices.")
    } finally {
      setSaving(false)
    }
  }, [rows, router])

  const removeRow = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id))

  /** Edit one header cell → re-validate that invoice, update status */
  const updateCell = (id: string, field: keyof UploadRow, value: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        const updated = {
          ...r,
          [field]:
            field === "currency"
              ? value.toUpperCase()
              : field === "invoiceType"
                ? normalizeType(value)
                : value,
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
          {hasData ? "Invoice Upload" : "Invoice Upload > Upload with Excel"}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={() => router.push("/sales/invoice")}>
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
                <li>* Maximum number of Invoices that can be uploaded with excel file is 500 items.</li>
              </ul>
              <Button
                size="sm"
                className="h-[30px] px-4 bg-[#107C41] hover:bg-[#0d6635] !text-white hover:!text-white text-sm font-bold shrink-0 [&_svg]:text-white"
                onClick={downloadInvoiceForm}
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

      {/* Preview state — read-only status counters + table (one row per invoice) */}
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
            <span className="text-gray-400 font-normal">
              {lineItemCount} line item{lineItemCount === 1 ? "" : "s"}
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
                  <th className="px-2 py-2 text-left text-sm font-semibold text-gray-800" style={{ minWidth: "160px" }}>Items</th>
                  <th className="px-2 py-2 text-right text-sm font-semibold text-gray-800" style={{ minWidth: "120px" }}>Total</th>
                  <th className="px-2 py-2" style={{ minWidth: "40px" }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const firstItem = r.items[0]?.item || ""
                  const more = r.items.length - 1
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
                      <td
                        className={cn(
                          "px-2 py-2 text-sm text-gray-700",
                          r.errorFields.includes("items") && "text-[#CB0D0D] font-medium"
                        )}
                      >
                        <span className="truncate inline-block max-w-[180px] align-bottom">{firstItem || "—"}</span>
                        {more > 0 && <span className="ml-1 text-gray-400">+{more} more</span>}
                      </td>
                      <td className="px-2 py-2 text-sm text-gray-800 text-right whitespace-nowrap">
                        {formatMoney(computeTotal(r), r.currency)}
                      </td>
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(r.id)}
                          className="h-5 w-5 inline-flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-red-500"
                          aria-label="Remove invoice"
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

/** Helper used inside the import toast (rows aren't in state yet). */
function lineItemCountOf(rows: UploadRow[]): number {
  return rows.reduce((n, r) => n + r.items.length, 0)
}
