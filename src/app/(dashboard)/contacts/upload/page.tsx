"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, FileSpreadsheet, Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import * as XLSX from "xlsx"
import { useQueryClient } from "@tanstack/react-query"
import { createContact } from "@/lib/api/contacts"
import { downloadContactsForm } from "@/lib/contacts-upload-template"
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

const COLUMNS: { id: keyof UploadRow; labelKey: string; required?: boolean; width?: string }[] = [
  { id: "companyName", labelKey: "contactsUpload.colCompanyName", required: true, width: "160px" },
  { id: "companyNameEn", labelKey: "contactsUpload.colCompanyNameEn", required: true, width: "180px" },
  { id: "displayName", labelKey: "contactsUpload.colDisplayName", required: true, width: "140px" },
  { id: "typeOfSupplier", labelKey: "contactsUpload.colTypeOfSupplier", required: true, width: "140px" },
  { id: "taxId", labelKey: "contactsUpload.colTaxId", required: true, width: "140px" },
  { id: "representative", labelKey: "contactsUpload.colRepresentative", width: "140px" },
  { id: "representativeEn", labelKey: "contactsUpload.colRepresentativeEn", width: "160px" },
  { id: "tel", labelKey: "contactsUpload.colTel", width: "130px" },
  { id: "email", labelKey: "contactsUpload.colEmail", width: "180px" },
  { id: "address1", labelKey: "contactsUpload.colAddress1", required: true, width: "160px" },
  { id: "address2", labelKey: "contactsUpload.colAddress2", width: "140px" },
  { id: "cityState", labelKey: "contactsUpload.colCityState", required: true, width: "120px" },
  { id: "country", labelKey: "contactsUpload.colCountry", required: true, width: "110px" },
  { id: "category", labelKey: "contactsUpload.colCategory", width: "140px" },
  { id: "currency", labelKey: "contactsUpload.colCurrency", required: true, width: "100px" },
  { id: "memo", labelKey: "contactsUpload.colMemo", width: "120px" },
  { id: "picName", labelKey: "contactsUpload.colName", width: "120px" },
  { id: "picPhone", labelKey: "contactsUpload.colPhone", width: "130px" },
  { id: "picEmail", labelKey: "contactsUpload.colEmail", width: "160px" },
  { id: "picRemarks", labelKey: "contactsUpload.colRemarks", width: "120px" },
  { id: "picOfBilling", labelKey: "contactsUpload.colPicOfBilling", width: "100px" },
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

/**
 * Normalize Type of Supplier to a Contact code.
 * Accepts the legacy numeric codes (1/2/3) or free text ("Taxable Person", …).
 */
function normalizeType(raw: string): Contact["typeOfSupplier"] {
  const t = raw.trim().toLowerCase()
  if (t === "2" || t.includes("non")) return "non_taxable"
  if (t === "3" || t.includes("oversea")) return "overseas_company"
  return "taxable_person"
}

/** Normalize currency input → "KHR" or "USD" */
function normalizeCurrency(raw: string): "KHR" | "USD" | "" {
  const c = raw.trim().toUpperCase()
  if (c === "KHR" || c === "USD") return c
  return ""
}

/** Decorative multi-color gradient upload-cloud (matches legacy "Upload with Excel" art). */
function GradientUploadCloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="upload-cloud-grad" x1="6" y1="52" x2="58" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0707A" />
          <stop offset="50%" stopColor="#3FB984" />
          <stop offset="100%" stopColor="#4C90D9" />
        </linearGradient>
      </defs>
      <path
        d="M19 47a11 11 0 0 1-1.4-21.9 14.5 14.5 0 0 1 28-4.2A10.5 10.5 0 0 1 46 47H19Z"
        fill="url(#upload-cloud-grad)"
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

export default function ContactsUploadPage() {
  const { t } = useTranslation()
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
      toast.error(t("contactsUpload.toastChooseFile"))
      return
    }
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: "array" })
      // Prefer the "Contacts" sheet; fall back to the first sheet.
      const ws = wb.Sheets["Contacts"] ?? wb.Sheets[wb.SheetNames[0]]
      // Excel files (incl. the legacy template) often declare a hugely inflated
      // sheet range — e.g. A1:XFB2003 (~16k columns) — from stray formatting.
      // Parsing that whole grid takes ~20s; clamp to the 21 template columns
      // (and a sane row cap) so we only read the cells that matter.
      const declared = XLSX.utils.decode_range(ws["!ref"] || "A1")
      const range = {
        s: { r: 0, c: 0 },
        e: { r: Math.min(declared.e.r, 10000), c: COLUMNS.length - 1 },
      }
      // The template uses a two-row merged header; read as a matrix and take
      // data from row 3 (index 2) onward, mapping columns by fixed position.
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "", range })
      const dataRows = matrix
        .slice(2)
        .filter((r) => r.some((cell) => String(cell ?? "").trim() !== ""))
      if (dataRows.length === 0) {
        toast.error(t("contactsUpload.toastNoRows"))
        return
      }
      if (dataRows.length > 500) {
        toast.error(t("contactsUpload.toastMaxRows"))
        return
      }

      // (no tab to reset — All/Complete/Error are read-only counters now)
      const parsed: UploadRow[] = dataRows.map((r, i) => {
        const obj = {} as Omit<UploadRow, "id" | "status" | "errorMsg">
        COLUMNS.forEach((c, ci) => {
          (obj as Record<string, unknown>)[c.id] = String(r[ci] ?? "").trim()
        })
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
        return { ...obj, id: `row-${i}`, status, errorFields, errorMsg } as UploadRow
      })
      setRows(parsed)
      toast.success(t("contactsUpload.toastLoaded", { n: parsed.length }))
    } catch (e) {
      console.error(e)
      toast.error(t("contactsUpload.toastReadFailed"))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t])

  const handleSave = useCallback(async () => {
    const validRows = rows.filter((r) => r.status === "complete")
    if (validRows.length === 0) {
      toast.error(t("contactsUpload.toastNoValidRows"))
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
      toast.success(t("contactsUpload.toastSaved", { n: validRows.length }))
      router.push("/contacts")
    } catch (err) {
      console.error("Bulk upload save failed", err)
      toast.error(t("contactsUpload.toastSaveFailed"))
    } finally {
      setSaving(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, queryClient, router, t])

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
          {hasData ? t("contactsUpload.title") : t("contactsUpload.titleWithExcel")}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={() => router.push("/contacts")}>
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> {t("common.back")}
          </Button>
          {hasData && (
            <Button
              size="sm"
              className="h-[30px] px-6 bg-[#0069B9] hover:bg-[#0057A0] text-sm font-bold !text-white hover:!text-white"
              onClick={handleSave}
              disabled={saving || errorCount > 0 || completeCount === 0}
            >
              {t("common.save")}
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
                <li>{t("contactsUpload.instruction1")}</li>
                <li>{t("contactsUpload.instruction2")}</li>
                <li>{t("contactsUpload.instruction3")}</li>
              </ul>
              <Button
                size="sm"
                className="h-[30px] px-4 bg-[#107C41] hover:bg-[#0d6635] !text-white hover:!text-white text-sm font-bold shrink-0 [&_svg]:text-white"
                onClick={downloadContactsForm}
              >
                <FileSpreadsheet className="h-4 w-4 mr-1" /> {t("contactsUpload.downloadForm")}
              </Button>
            </div>
          </div>

          {/* File picker — sits below / outside the instruction panel */}
          <div className="mt-4 flex items-center gap-2">
            <Input
              value={fileName}
              readOnly
              placeholder={t("contactsUpload.noFileChosen")}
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
              {t("contactsUpload.browse")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-[30px] px-5"
              onClick={handleImport}
            >
              <Upload className="h-4 w-4 mr-1" /> {t("contactsUpload.import")}
            </Button>
          </div>
        </>
      )}

      {/* Preview state — read-only status counters + table */}
      {hasData && (
        <>
          <div className="flex items-center gap-6 mb-3 px-1 text-sm font-bold select-none">
            <span className="text-[#0069B9]">
              {t("contactsUpload.statusAll")} <span className="ml-1 font-normal text-gray-500">{rows.length}</span>
            </span>
            <span className="text-[#107C41]">
              {t("contactsUpload.statusComplete")} <span className="ml-1 font-normal text-gray-500">{completeCount}</span>
            </span>
            <span className="text-[#CB0D0D]">
              {t("contactsUpload.statusError")} <span className="ml-1 font-normal text-gray-500">{errorCount}</span>
            </span>
          </div>

          <div className="bg-white border border-gray-200 rounded-md overflow-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
            <table className="w-full text-sm" style={{ minWidth: "max-content" }}>
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-2 py-2 text-left text-sm font-semibold text-gray-800" style={{ minWidth: "50px" }}>{t("contactsUpload.colNo")}</th>
                  {COLUMNS.map((c) => (
                    <th
                      key={c.id}
                      className="px-2 py-2 text-left text-sm font-semibold text-gray-800"
                      style={{ minWidth: c.width }}
                    >
                      {t(c.labelKey as TranslationKey)}
                      {c.required && <span className="inline-block rounded-full align-middle ml-1" style={{ width: "5px", height: "5px", backgroundColor: "#CB0D0D" }} aria-hidden="true" />}
                    </th>
                  ))}
                  <th className="px-2 py-2" style={{ minWidth: "40px" }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={COLUMNS.length + 2} className="text-center text-gray-400 text-sm">
                      <div className="flex items-center justify-center h-[200px]">{t("contactsUpload.noRowsInTab")}</div>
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
                      </td>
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
                              placeholder={c.required ? t("contactsUpload.required") : ""}
                            />
                          </td>
                        )
                      })}
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(r.id)}
                          className="h-5 w-5 inline-flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-red-500"
                          aria-label={t("contactsUpload.removeRow")}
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
