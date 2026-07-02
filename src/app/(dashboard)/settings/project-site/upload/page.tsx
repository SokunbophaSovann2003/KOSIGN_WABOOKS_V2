"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, FileSpreadsheet, Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import * as XLSX from "xlsx"
import { mockProjects, saveProjects, type Project, type Phone } from "@/lib/mockData/projects.mock"
import { downloadProjectsForm } from "@/lib/projects-upload-template"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"

type UploadStatus = "complete" | "error"

interface UploadRow {
  id: string
  /** Validation status of the row — distinct from the project's own Active/Inactive status. */
  status: UploadStatus
  /** Field IDs that failed validation — rendered as editable inputs in the table */
  errorFields: string[]
  errorMsg?: string
  code: string
  name: string
  personInCharge: string
  currency: string
  contractAmount: string
  startDate: string
  endDate: string
  tel: string
  fax: string
  address1: string
  address2: string
  cityState: string
  country: string
  /** Project status from the sheet (legacy "Y"/"N"). Named distinctly to avoid clashing with `status`. */
  projectStatus: string
  remarks: string
}

// Mirrors the legacy template's asterisked columns (Code, Project/Site,
// Contract(Order) Amount, Address 1, City/State, Country). Currency is NOT
// required in the legacy form.
const REQUIRED_FIELDS: (keyof UploadRow)[] = [
  "code",
  "name",
  "contractAmount",
  "address1",
  "cityState",
  "country",
]

// Column order matches the "Project & Site" sheet built in projects-upload-template.ts
// (15 columns, read positionally from row 5 / index 4).
const COLUMNS: { id: keyof UploadRow; label: string; required?: boolean; width?: string }[] = [
  { id: "code", label: "Code", required: true, width: "150px" },
  { id: "name", label: "Project/Site", required: true, width: "180px" },
  { id: "personInCharge", label: "Person in Charge", width: "150px" },
  { id: "currency", label: "Currency", width: "100px" },
  { id: "contractAmount", label: "Contract(Order) Amount", required: true, width: "180px" },
  { id: "startDate", label: "Start Date", width: "120px" },
  { id: "endDate", label: "End Date", width: "120px" },
  { id: "tel", label: "TEL", width: "150px" },
  { id: "fax", label: "FAX", width: "150px" },
  { id: "address1", label: "Address 1", required: true, width: "160px" },
  { id: "address2", label: "Address 2", width: "160px" },
  { id: "cityState", label: "City/State", required: true, width: "120px" },
  { id: "country", label: "Country", required: true, width: "120px" },
  { id: "projectStatus", label: "Status", width: "110px" },
  { id: "remarks", label: "Remarks", width: "180px" },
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
  if (row.currency && !/^(usd|khr)$/i.test(row.currency.trim())) {
    if (!errorFields.includes("currency")) errorFields.push("currency")
    messages.push(`Invalid currency "${row.currency}" (use USD or KHR)`)
  }
  if (row.contractAmount.trim() !== "" && !Number.isFinite(parseAmount(row.contractAmount))) {
    if (!errorFields.includes("contractAmount")) errorFields.push("contractAmount")
    messages.push(`Invalid amount "${row.contractAmount}"`)
  }
  // Legacy Status is Y/N; accept the friendly Active/Inactive too.
  if (row.projectStatus && !/^(y|n|active|inactive)$/i.test(row.projectStatus.trim())) {
    if (!errorFields.includes("projectStatus")) errorFields.push("projectStatus")
    messages.push(`Invalid status "${row.projectStatus}" (use Y or N)`)
  }
  if (errorFields.length === 0) return { status: "complete", errorFields: [] }
  return { status: "error", errorFields, errorMsg: messages.join("; ") }
}

/**
 * Strip thousands separators, currency symbols ($, R) and spaces → number.
 * Returns NaN for non-numeric input (e.g. "12abc") so validateRow flags it —
 * we deliberately do NOT strip letters, which would silently coerce garbage.
 */
function parseAmount(raw: string): number {
  return Number(String(raw).replace(/[,\s$]/g, "").replace(/^R/i, ""))
}

/** Normalize currency input → "USD" | "KHR" */
function normalizeCurrency(raw: string): "USD" | "KHR" {
  return /^khr$/i.test(raw.trim()) ? "KHR" : "USD"
}

/** Normalize status input → "Active" | "Inactive". Legacy uses Y/N; defaults Active. */
function normalizeStatus(raw: string): "Active" | "Inactive" {
  return /^(n|inactive)$/i.test(raw.trim()) ? "Inactive" : "Active"
}

/** XLSX cell → trimmed string; Date cells (from serials) become DD-MM-YYYY. */
function cellToString(v: unknown): string {
  if (v == null) return ""
  if (v instanceof Date) {
    const d = String(v.getUTCDate()).padStart(2, "0")
    const m = String(v.getUTCMonth() + 1).padStart(2, "0")
    return `${d}-${m}-${v.getUTCFullYear()}`
  }
  return String(v).trim()
}

/** Parse a "+855 12345678" style cell into the Project phone shape. */
function parsePhone(raw: string): Phone | undefined {
  const v = raw.trim()
  if (!v) return undefined
  const m = v.match(/^(\+\d{1,4})\s*(.*)$/)
  if (m) return { code: m[1], number: m[2].trim() }
  return { code: "+855", number: v }
}

/** Decorative multi-color gradient upload-cloud (matches the Employees upload art). */
function GradientUploadCloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="proj-upload-cloud-grad" x1="6" y1="52" x2="58" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0707A" />
          <stop offset="50%" stopColor="#3FB984" />
          <stop offset="100%" stopColor="#4C90D9" />
        </linearGradient>
      </defs>
      <path
        d="M19 47a11 11 0 0 1-1.4-21.9 14.5 14.5 0 0 1 28-4.2A10.5 10.5 0 0 1 46 47H19Z"
        fill="url(#proj-upload-cloud-grad)"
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

export default function ProjectSiteUploadPage() {
  const router = useRouter()
  const { t } = useTranslation()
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
      toast.error(t("settings.projectUpload.toasts.chooseFile"))
      return
    }
    try {
      const buf = await file.arrayBuffer()
      // cellDates converts date-formatted cells (legacy stores dates as serials).
      // password covers .xls files saved with Excel's default workbook protection;
      // NOTE: the original legacy sample uses an encryption scheme SheetJS cannot
      // open even with the password — that case is reported clearly in catch below.
      const wb = XLSX.read(buf, { type: "array", cellDates: true, password: "VelvetSweatshop" })
      // Prefer the "Project & Site" sheet; fall back to the first sheet.
      const ws = wb.Sheets["Project & Site"] ?? wb.Sheets[wb.SheetNames[0]]
      // Clamp the (often inflated) declared range to the template columns + a sane row cap.
      const declared = XLSX.utils.decode_range(ws["!ref"] || "A1")
      const range = {
        s: { r: 0, c: 0 },
        e: { r: Math.min(declared.e.r, 10000), c: COLUMNS.length - 1 },
      }
      // Title banner (rows 1-2) + two-row grouped header (rows 3-4); data from row 5 (index 4).
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "", range })
      const dataRows = matrix
        .slice(4)
        .filter((r) => r.some((cell) => String(cell ?? "").trim() !== ""))
      if (dataRows.length === 0) {
        toast.error(t("settings.projectUpload.toasts.noRows"))
        return
      }
      if (dataRows.length > 500) {
        toast.error(t("settings.projectUpload.toasts.maxRows"))
        return
      }

      const parsed: UploadRow[] = dataRows.map((r, i) => {
        const obj = {} as Omit<UploadRow, "id" | "status" | "errorMsg" | "errorFields">
        COLUMNS.forEach((c, ci) => {
          (obj as Record<string, unknown>)[c.id] = cellToString(r[ci])
        })
        const { status, errorFields, errorMsg } = validateRow(obj)
        return { ...obj, id: `row-${i}`, status, errorFields, errorMsg } as UploadRow
      })
      setRows(parsed)
      toast.success(t("settings.projectUpload.toasts.loaded", { count: parsed.length }))
    } catch (e) {
      // Handled bad-file case (locked / unreadable workbook) — warn, don't
      // console.error: console.error trips the Next.js dev error overlay for an
      // error we've already surfaced to the user via toast.
      console.warn("Project/Site upload — could not read file:", e instanceof Error ? e.message : e)
      const msg = e instanceof Error && /password|encrypt/i.test(e.message)
        ? t("settings.projectUpload.toasts.passwordProtected")
        : t("settings.projectUpload.toasts.readFailed")
      toast.error(msg)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t])

  const handleSave = useCallback(async () => {
    const validRows = rows.filter((r) => r.status === "complete")
    if (validRows.length === 0) {
      toast.error(t("settings.projectUpload.toasts.noValidRows"))
      return
    }
    setSaving(true)
    try {
      validRows.forEach((r, i) => {
        const project: Project = {
          id: `p-upload-${Date.now()}-${i}`,
          code: r.code,
          name: r.name,
          personInCharge: r.personInCharge,
          currency: normalizeCurrency(r.currency),
          contractAmount: parseAmount(r.contractAmount) || 0,
          startDate: r.startDate,
          endDate: r.endDate,
          tel: parsePhone(r.tel),
          fax: parsePhone(r.fax),
          address: { line1: r.address1, line2: r.address2, city: r.cityState, country: r.country || "Cambodia" },
          status: normalizeStatus(r.projectStatus),
          remarks: r.remarks,
        }
        mockProjects.push(project)
      })
      saveProjects()
      toast.success(t("settings.projectUpload.toasts.saved", { count: validRows.length }))
      router.push("/settings/project-site")
    } catch (err) {
      console.error("Bulk upload save failed", err)
      toast.error(t("settings.projectUpload.toasts.saveFailed"))
    } finally {
      setSaving(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, router, t])

  const removeRow = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id))

  /** Edit one cell on an error row → re-validate that row, update status */
  const updateCell = (id: string, field: keyof UploadRow, value: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        const updated = { ...r, [field]: value } as UploadRow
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
          {hasData ? t("settings.projectUpload.title") : t("settings.projectUpload.titleWithExcel")}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={() => router.push("/settings/project-site")}>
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
                <li>{t("settings.projectUpload.instructions.download")}</li>
                <li>{t("settings.projectUpload.instructions.noEdit")}</li>
                <li>{t("settings.projectUpload.instructions.maxItems")}</li>
              </ul>
              <Button
                size="sm"
                className="h-[30px] px-4 bg-[#107C41] hover:bg-[#0d6635] !text-white hover:!text-white text-sm font-bold shrink-0 [&_svg]:text-white"
                onClick={downloadProjectsForm}
              >
                <FileSpreadsheet className="h-4 w-4 mr-1" /> {t("settings.projectUpload.downloadForm")}
              </Button>
            </div>
          </div>

          {/* File picker — sits below / outside the instruction panel */}
          <div className="mt-4 flex items-center gap-2">
            <Input
              value={fileName}
              readOnly
              placeholder={t("settings.projectUpload.noFileChosen")}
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
              {t("settings.projectUpload.browse")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-[30px] px-5"
              onClick={handleImport}
            >
              <Upload className="h-4 w-4 mr-1" /> {t("settings.projectUpload.import")}
            </Button>
          </div>
        </>
      )}

      {/* Preview state — read-only status counters + table */}
      {hasData && (
        <>
          <div className="flex items-center gap-6 mb-3 px-1 text-sm font-bold select-none">
            <span className="text-[#0069B9]">
              {t("settings.projectUpload.statusAll")} <span className="ml-1 font-normal text-gray-500">{rows.length}</span>
            </span>
            <span className="text-[#107C41]">
              {t("settings.projectUpload.statusComplete")} <span className="ml-1 font-normal text-gray-500">{completeCount}</span>
            </span>
            <span className="text-[#CB0D0D]">
              {t("settings.projectUpload.statusError")} <span className="ml-1 font-normal text-gray-500">{errorCount}</span>
            </span>
          </div>

          <div className="bg-white border border-gray-200 rounded-md overflow-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
            <table className="w-full text-sm" style={{ minWidth: "max-content" }}>
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-2 py-2 text-left text-sm font-semibold text-gray-800" style={{ minWidth: "50px" }}>{t("settings.projectUpload.colNo")}</th>
                  {COLUMNS.map((c) => (
                    <th
                      key={c.id}
                      className="px-2 py-2 text-left text-sm font-semibold text-gray-800"
                      style={{ minWidth: c.width }}
                    >
                      {t(`settings.projectUpload.columns.${c.id}` as TranslationKey)}
                      {c.required && <span className="ml-1 !text-[#CB0D0D]">●</span>}
                    </th>
                  ))}
                  <th className="px-2 py-2" style={{ minWidth: "40px" }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={COLUMNS.length + 2} className="text-center text-gray-400 text-sm">
                      <div className="flex items-center justify-center h-[200px]">{t("settings.projectUpload.noRowsInTab")}</div>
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
                              placeholder={c.required ? t("settings.projectUpload.required") : ""}
                            />
                          </td>
                        )
                      })}
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(r.id)}
                          className="h-5 w-5 inline-flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-red-500"
                          aria-label={t("settings.projectUpload.removeRow")}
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
