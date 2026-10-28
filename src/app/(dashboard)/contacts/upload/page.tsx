"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, CloudUpload, FileSpreadsheet, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import * as XLSX from "xlsx"
import { useQueryClient } from "@tanstack/react-query"
import { createContact } from "@/lib/api/contacts"
import type { Contact } from "@/types/contact.types"

type UploadStatus = "complete" | "error"

interface UploadRow {
  id: string
  status: UploadStatus
  /** Field IDs that failed validation — rendered as editable inputs in the table */
  errorFields: string[]
  errorMsg?: string
  companyName: string
  companyNameEn: string
  displayName: string
  typeOfSupplier: string
  taxId: string
  representative: string
  representativeEn: string
  tel: string
  email: string
  address1: string
  address2: string
  cityState: string
  country: string
  category: string
  currency: "KHR" | "USD"
  memo: string
  picName: string
  picPhone: string
  picEmail: string
  picRemarks: string
  picOfBilling: string
}

const REQUIRED_FIELDS: (keyof UploadRow)[] = [
  "companyName",
  "companyNameEn",
  "displayName",
  "typeOfSupplier",
  "taxId",
  "address1",
  "cityState",
  "country",
  "currency",
]

const COLUMNS: { id: keyof UploadRow; label: string; required?: boolean; width?: string }[] = [
  { id: "companyName", label: "Company Name", required: true, width: "160px" },
  { id: "companyNameEn", label: "Company Name (ENG)", required: true, width: "180px" },
  { id: "displayName", label: "Display Name", required: true, width: "140px" },
  { id: "typeOfSupplier", label: "Type of Supplier", required: true, width: "140px" },
  { id: "taxId", label: "Tax ID", required: true, width: "140px" },
  { id: "representative", label: "Representative", width: "140px" },
  { id: "representativeEn", label: "Representative (ENG)", width: "160px" },
  { id: "tel", label: "TEL", width: "130px" },
  { id: "email", label: "Email", width: "180px" },
  { id: "address1", label: "Address 1", required: true, width: "160px" },
  { id: "address2", label: "Address 2", width: "140px" },
  { id: "cityState", label: "City/State", required: true, width: "120px" },
  { id: "country", label: "Country", required: true, width: "110px" },
  { id: "category", label: "Category", width: "140px" },
  { id: "currency", label: "Currency", required: true, width: "100px" },
  { id: "memo", label: "Memo", width: "120px" },
  { id: "picName", label: "Name", width: "120px" },
  { id: "picPhone", label: "Phone", width: "130px" },
  { id: "picEmail", label: "Email", width: "160px" },
  { id: "picRemarks", label: "Remarks", width: "120px" },
  { id: "picOfBilling", label: "PIC of Billing", width: "100px" },
]

function validateRow(row: Omit<UploadRow, "id" | "status" | "errorMsg" | "errorFields">): {
  status: UploadStatus
  errorFields: string[]
  errorMsg?: string
} {
  const errorFields: string[] = []
  const messages: string[] = []
  for (const f of REQUIRED_FIELDS) {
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
  if (errorFields.length === 0) return { status: "complete", errorFields: [] }
  return { status: "error", errorFields, errorMsg: messages.join("; ") }
}

/** Normalize "taxable person" → "taxable_person", case-insensitive */
function normalizeType(raw: string): Contact["typeOfSupplier"] {
  const t = raw.trim().toLowerCase()
  if (t.includes("non") || t.includes("non-tax")) return "non_taxable"
  if (t.includes("oversea")) return "overseas_company"
  return "taxable_person"
}

/** Normalize currency input → "KHR" or "USD" */
function normalizeCurrency(raw: string): "KHR" | "USD" | "" {
  const c = raw.trim().toUpperCase()
  if (c === "KHR" || c === "USD") return c
  return ""
}

function downloadFormTemplate() {
  const headers = COLUMNS.map((c) => c.label)
  const ws = XLSX.utils.aoa_to_sheet([headers])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Contacts")
  XLSX.writeFile(wb, "WABOOKS_Contacts_Upload_Form.xlsx")
}

export default function ContactsUploadPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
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
      const ws = wb.Sheets[wb.SheetNames[0]]
      const raw = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" })
      if (raw.length === 0) {
        toast.error("The Excel file is empty.")
        return
      }
      if (raw.length > 500) {
        toast.error("Maximum 500 contacts per upload.")
        return
      }
      // Map columns by label (loose match)
      const colMap: Record<string, keyof UploadRow> = {}
      COLUMNS.forEach((c) => { colMap[c.label.toLowerCase()] = c.id })

      // (no tab to reset — All/Complete/Error are read-only counters now)
      const parsed: UploadRow[] = raw.map((r, i) => {
        const obj = {} as Omit<UploadRow, "id" | "status" | "errorMsg">
        for (const [k, v] of Object.entries(r)) {
          const mapped = colMap[k.toLowerCase()]
          if (mapped) (obj as Record<string, unknown>)[mapped] = String(v ?? "").trim()
        }
        // Normalize: uppercase known currencies; leave unknown values so validation flags them.
        // Only default to USD when the field is completely empty.
        if (!obj.currency || obj.currency.trim() === "") {
          obj.currency = "USD"
        } else {
          const normalized = normalizeCurrency(obj.currency)
          // If normalize returned "", keep raw so user sees the actual bad value in the row + error tooltip
          obj.currency = (normalized || obj.currency) as "KHR" | "USD"
        }
        if (!obj.country) obj.country = "Cambodia"
        if (!obj.typeOfSupplier) obj.typeOfSupplier = "Taxable Person"
        const { status, errorFields, errorMsg } = validateRow(obj)
        return { id: `row-${i}`, status, errorFields, errorMsg, ...obj } as UploadRow
      })
      setRows(parsed)
      toast.success(`Loaded ${parsed.length} contacts. Review and save.`)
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
        // Parse TEL — support "+855 12 345 678", "+85512345678", "012345678" etc.
        const telRaw = (r.tel || "").trim()
        const telMatch = telRaw.match(/^(\+\d{1,4})\s*(.*)$/)
        const telCode = telMatch ? telMatch[1] : "+855"
        const telNumber = telMatch ? telMatch[2].trim() : telRaw

        // Build employee info from the 5 PIC fields if any provided
        const employeeInfo = r.picName?.trim() || r.picPhone?.trim() || r.picEmail?.trim()
          ? [{
              name: r.picName?.trim() ?? "",
              phone: { code: "+855", number: (r.picPhone || "").replace(/^\+\d+\s*/, "").trim() },
              email: r.picEmail?.trim() ?? "",
              remarks: r.picRemarks?.trim() ?? "",
              inChargeOfBilling: /^(y|yes|true|1)$/i.test(r.picOfBilling?.trim() ?? ""),
            }]
          : []

        await createContact({
          companyNameEn: r.companyNameEn,
          companyNameKh: r.companyName,
          displayName: r.displayName,
          typeOfSupplier: normalizeType(r.typeOfSupplier),
          taxId: r.taxId,
          representative: { nameEn: r.representativeEn, nameKh: r.representative },
          tel: { code: telCode, number: telNumber },
          address: { line1: r.address1, line2: r.address2, city: r.cityState, country: r.country },
          categories: [],
          currency: r.currency,
          email: r.email,
          memo: r.memo,
          employeeInfo,
        })
      }
      await queryClient.invalidateQueries({ queryKey: ["contacts"] })
      toast.success(`${validRows.length} contact(s) saved successfully.`)
      router.push("/contacts")
    } catch (err) {
      console.error("Bulk upload save failed", err)
      toast.error("Failed to save contacts.")
    } finally {
      setSaving(false)
    }
  }, [rows, queryClient, router])

  const removeRow = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id))

  /** Edit one cell on an error row → re-validate that row, update status */
  const updateCell = (id: string, field: keyof UploadRow, value: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        const updated = { ...r, [field]: field === "currency" ? value.toUpperCase() : value } as UploadRow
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
          {hasData ? "Contacts Upload" : "Contacts Upload > Upload with Excel"}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={() => router.push("/contacts")}>
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
          </Button>
          {hasData && (
            <Button
              size="sm"
              className="h-[30px] px-6 bg-[#0069B9] hover:bg-[#0057A0] text-sm font-bold"
              onClick={handleSave}
              disabled={saving || errorCount > 0 || completeCount === 0}
            >
              Save
            </Button>
          )}
        </div>
      </div>

      {/* Empty state — instructions + file picker */}
      {!hasData && (
        <div className="bg-white border border-gray-200 rounded-md p-6">
          <div className="flex items-start gap-6">
            <CloudUpload className="h-16 w-16 text-[#0069B9] shrink-0" strokeWidth={1.5} />
            <ul className="flex-1 space-y-2 text-sm font-medium text-gray-800 list-disc pl-5 leading-relaxed">
              <li>Please download excel format by clicking &quot;Download Form&quot;, and complete the form.</li>
              <li>An error could be occur if you edit or delete items in the provided form.</li>
              <li>Maximum number of Contacts that can be uploaded with excel file is 500 items.</li>
            </ul>
            <Button
              size="sm"
              className="h-[30px] px-4 bg-[#107C41] hover:bg-[#0d6635] text-white text-sm font-bold"
              onClick={downloadFormTemplate}
            >
              <FileSpreadsheet className="h-4 w-4 mr-1" /> Download Form
            </Button>
          </div>

          <div className="mt-6 flex items-center gap-2">
            <Input
              value={fileName}
              readOnly
              placeholder="No file chosen"
              className="flex-1 max-w-md bg-gray-50"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
            />
            <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={handleBrowse}>
              Browse
            </Button>
            <Button
              size="sm"
              className="h-[30px] px-5 bg-[#0069B9] hover:bg-[#0057A0] text-sm font-bold"
              onClick={handleImport}
            >
              <CloudUpload className="h-4 w-4 mr-1" /> Import
            </Button>
          </div>
        </div>
      )}

      {/* Preview state — read-only status counters + table */}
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
                      {c.required && <span className="ml-1 text-red-500">●</span>}
                    </th>
                  ))}
                  <th className="px-2 py-2" style={{ minWidth: "40px" }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={COLUMNS.length + 2} className="text-center text-gray-400 py-10 text-sm">
                      No rows in this tab.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr
                      key={r.id}
                      className={cn("border-b border-gray-100", r.status === "error" && "bg-red-50")}
                      title={r.status === "error" ? r.errorMsg : undefined}
                    >
                      <td className="px-2 py-2 text-sm text-gray-600">
                        {i + 1}
                        {r.status === "error" && (
                          <span className="ml-1 text-[#CB0D0D]" title={r.errorMsg}>!</span>
                        )}
                      </td>
                      {COLUMNS.map((c) => {
                        const value = (r as Record<string, unknown>)[c.id] as string
                        const isErrorCell = r.errorFields.includes(c.id)
                        return (
                          <td key={c.id} className="px-2 py-1 text-sm text-gray-700 whitespace-nowrap">
                            {isErrorCell ? (
                              <Input
                                value={value || ""}
                                onChange={(e) => updateCell(r.id, c.id, e.target.value)}
                                className="h-[30px] bg-white"
                                placeholder={c.required ? "Required" : ""}
                              />
                            ) : (
                              value
                            )}
                          </td>
                        )
                      })}
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(r.id)}
                          className="h-5 w-5 inline-flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-red-500"
                          aria-label="Remove row"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
