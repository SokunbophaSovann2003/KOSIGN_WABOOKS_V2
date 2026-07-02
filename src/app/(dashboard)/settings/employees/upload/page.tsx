"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, FileSpreadsheet, Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import * as XLSX from "xlsx"
import { useEmployeesStore } from "@/stores/employeesStore"
import { downloadEmployeesForm } from "@/lib/employees-upload-template"
import type { Employee } from "@/lib/mockData/employees.mock"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"

type UploadStatus = "complete" | "error"

interface UploadRow {
  id: string
  status: UploadStatus
  /** Field IDs that failed validation — rendered as editable inputs in the table */
  errorFields: string[]
  errorMsg?: string
  familyNameKh: string
  givenNameKh: string
  familyNameEn: string
  givenNameEn: string
  employeeNo: string
  nationalId: string
  passport: string
  gender: string
  birthOfDate: string
  nationality: string
  position: string
  officeNo: string
  mobileNo: string
  emergencyNo: string
  email: string
  entryDate: string
  leaveDate: string
  address1: string
  address2: string
  cityState: string
  country: string
}

const REQUIRED_FIELDS: (keyof UploadRow)[] = [
  "familyNameKh",
  "familyNameEn",
  "gender",
  "birthOfDate",
  "nationality",
  "mobileNo",
  "email",
]

// Column order matches the legacy "WABOOKS_Sample_Employee_upload_EN.xls" EMPLOYEE
// sheet (21 columns, read positionally from row 5 / index 4).
const COLUMNS: { id: keyof UploadRow; label: string; required?: boolean; width?: string }[] = [
  { id: "familyNameKh", label: "Family Name (KH)", required: true, width: "140px" },
  { id: "givenNameKh", label: "Given Name (KH)", width: "140px" },
  { id: "familyNameEn", label: "Family Name (EN)", required: true, width: "140px" },
  { id: "givenNameEn", label: "Given Name (EN)", width: "140px" },
  { id: "employeeNo", label: "Employee No.", width: "120px" },
  // National ID / Passport together form the required "Legal ID" group — one of
  // the two must be present (enforced in validateRow), so neither is flagged as
  // individually required here.
  { id: "nationalId", label: "National ID", width: "150px" },
  { id: "passport", label: "Passport", width: "130px" },
  { id: "gender", label: "Gender", required: true, width: "100px" },
  { id: "birthOfDate", label: "Birth of Date", required: true, width: "130px" },
  { id: "nationality", label: "Nationality", required: true, width: "120px" },
  { id: "position", label: "Position (Internal)", width: "150px" },
  { id: "officeNo", label: "Office No.", width: "150px" },
  { id: "mobileNo", label: "Mobile No.", required: true, width: "150px" },
  { id: "emergencyNo", label: "Emergency No.", width: "150px" },
  { id: "email", label: "Email", required: true, width: "200px" },
  { id: "entryDate", label: "Entry Date", width: "120px" },
  { id: "leaveDate", label: "Leave Date", width: "120px" },
  { id: "address1", label: "Address 1", width: "150px" },
  { id: "address2", label: "Address 2", width: "140px" },
  { id: "cityState", label: "City/State", width: "120px" },
  { id: "country", label: "Country", width: "110px" },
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
  if (row.gender && !/^(male|female)$/i.test(row.gender.trim())) {
    if (!errorFields.includes("gender")) errorFields.push("gender")
    messages.push(`Invalid gender "${row.gender}"`)
  }
  // Legal ID is a group ("Legal ID *") — National ID OR Passport satisfies it.
  if (row.nationalId.trim() === "" && row.passport.trim() === "") {
    errorFields.push("nationalId", "passport")
    messages.push("Legal ID required (National ID or Passport)")
  }
  if (errorFields.length === 0) return { status: "complete", errorFields: [] }
  return { status: "error", errorFields, errorMsg: messages.join("; ") }
}

/** Normalize gender input → "Male" | "Female" */
function normalizeGender(raw: string): "Male" | "Female" {
  return /^female$/i.test(raw.trim()) ? "Female" : "Male"
}

/** Decorative multi-color gradient upload-cloud (matches the Contacts "Upload with Excel" art). */
function GradientUploadCloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="emp-upload-cloud-grad" x1="6" y1="52" x2="58" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0707A" />
          <stop offset="50%" stopColor="#3FB984" />
          <stop offset="100%" stopColor="#4C90D9" />
        </linearGradient>
      </defs>
      <path
        d="M19 47a11 11 0 0 1-1.4-21.9 14.5 14.5 0 0 1 28-4.2A10.5 10.5 0 0 1 46 47H19Z"
        fill="url(#emp-upload-cloud-grad)"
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

export default function EmployeesUploadPage() {
  const router = useRouter()
  const { t } = useTranslation()
  const addEmployee = useEmployeesStore((s) => s.addEmployee)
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
      toast.error(t("settings.employeeUpload.toasts.chooseFile"))
      return
    }
    try {
      const buf = await file.arrayBuffer()
      // The legacy template is workbook-protected with Excel's default password;
      // pass it so the encrypted sample form still opens.
      const wb = XLSX.read(buf, { type: "array", password: "VelvetSweatshop" })
      // Prefer the "EMPLOYEE" sheet; fall back to the first sheet.
      const ws = wb.Sheets["EMPLOYEE"] ?? wb.Sheets[wb.SheetNames[0]]
      // Excel files often declare a hugely inflated sheet range from stray
      // formatting; clamp to the template columns (and a sane row cap).
      const declared = XLSX.utils.decode_range(ws["!ref"] || "A1")
      const range = {
        s: { r: 0, c: 0 },
        e: { r: Math.min(declared.e.r, 10000), c: COLUMNS.length - 1 },
      }
      // The template has a title banner (rows 1-2) + a two-row grouped header
      // (rows 3-4); read as a matrix and take data from row 5 (index 4) onward,
      // mapping columns by fixed position.
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "", range })
      const dataRows = matrix
        .slice(4)
        .filter((r) => r.some((cell) => String(cell ?? "").trim() !== ""))
      if (dataRows.length === 0) {
        toast.error(t("settings.employeeUpload.toasts.noRows"))
        return
      }
      if (dataRows.length > 500) {
        toast.error(t("settings.employeeUpload.toasts.maxRows"))
        return
      }

      const parsed: UploadRow[] = dataRows.map((r, i) => {
        const obj = {} as Omit<UploadRow, "id" | "status" | "errorMsg" | "errorFields">
        COLUMNS.forEach((c, ci) => {
          (obj as Record<string, unknown>)[c.id] = String(r[ci] ?? "").trim()
        })
        if (!obj.country) obj.country = "Cambodia"
        if (!obj.nationality) obj.nationality = "Cambodian"
        const { status, errorFields, errorMsg } = validateRow(obj)
        return { ...obj, id: `row-${i}`, status, errorFields, errorMsg } as UploadRow
      })
      setRows(parsed)
      toast.success(t("settings.employeeUpload.toasts.loaded", { count: parsed.length }))
    } catch (e) {
      console.error(e)
      toast.error(t("settings.employeeUpload.toasts.readFailed"))
    }
  }, [t])

  const handleSave = useCallback(async () => {
    const validRows = rows.filter((r) => r.status === "complete")
    if (validRows.length === 0) {
      toast.error(t("settings.employeeUpload.toasts.noValidRows"))
      return
    }
    setSaving(true)
    try {
      validRows.forEach((r, i) => {
        const employee: Employee = {
          id: `e-upload-${Date.now()}-${i}`,
          nameKh: { family: r.familyNameKh, given: r.givenNameKh },
          nameEn: { family: r.familyNameEn, given: r.givenNameEn },
          employeeNo: r.employeeNo,
          legalIdType: r.nationalId.trim() ? "National ID" : r.passport.trim() ? "Passport" : "National ID",
          legalIdNumber: r.nationalId.trim() || r.passport.trim(),
          gender: normalizeGender(r.gender),
          dateOfBirth: r.birthOfDate,
          nationality: r.nationality || "Cambodian",
          position: r.position,
          department: "",
          officeNo: r.officeNo,
          mobileNo: r.mobileNo,
          emergencyNo: r.emergencyNo,
          email: r.email,
          entryDate: r.entryDate,
          leaveDate: r.leaveDate,
          address: { line1: r.address1, line2: r.address2, city: r.cityState, country: r.country || "Cambodia" },
          status: "Active",
          subscribed: false,
        }
        addEmployee(employee)
      })
      toast.success(t("settings.employeeUpload.toasts.saved", { count: validRows.length }))
      router.push("/settings/employees")
    } catch (err) {
      console.error("Bulk upload save failed", err)
      toast.error(t("settings.employeeUpload.toasts.saveFailed"))
    } finally {
      setSaving(false)
    }
  }, [rows, addEmployee, router, t])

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
          {hasData ? t("settings.employeeUpload.title") : t("settings.employeeUpload.titleWithExcel")}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-[30px] px-4" onClick={() => router.push("/settings/employees")}>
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
                <li>{t("settings.employeeUpload.instructions.download")}</li>
                <li>{t("settings.employeeUpload.instructions.noEdit")}</li>
                <li>{t("settings.employeeUpload.instructions.maxItems")}</li>
              </ul>
              <Button
                size="sm"
                className="h-[30px] px-4 bg-[#107C41] hover:bg-[#0d6635] !text-white hover:!text-white text-sm font-bold shrink-0 [&_svg]:text-white"
                onClick={downloadEmployeesForm}
              >
                <FileSpreadsheet className="h-4 w-4 mr-1" /> {t("settings.employeeUpload.downloadForm")}
              </Button>
            </div>
          </div>

          {/* File picker — sits below / outside the instruction panel */}
          <div className="mt-4 flex items-center gap-2">
            <Input
              value={fileName}
              readOnly
              placeholder={t("settings.employeeUpload.noFileChosen")}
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
              {t("settings.employeeUpload.browse")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-[30px] px-5"
              onClick={handleImport}
            >
              <Upload className="h-4 w-4 mr-1" /> {t("settings.employeeUpload.import")}
            </Button>
          </div>
        </>
      )}

      {/* Preview state — read-only status counters + table */}
      {hasData && (
        <>
          <div className="flex items-center gap-6 mb-3 px-1 text-sm font-bold select-none">
            <span className="text-[#0069B9]">
              {t("settings.employeeUpload.statusAll")} <span className="ml-1 font-normal text-gray-500">{rows.length}</span>
            </span>
            <span className="text-[#107C41]">
              {t("settings.employeeUpload.statusComplete")} <span className="ml-1 font-normal text-gray-500">{completeCount}</span>
            </span>
            <span className="text-[#CB0D0D]">
              {t("settings.employeeUpload.statusError")} <span className="ml-1 font-normal text-gray-500">{errorCount}</span>
            </span>
          </div>

          <div className="bg-white border border-gray-200 rounded-md overflow-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
            <table className="w-full text-sm" style={{ minWidth: "max-content" }}>
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-2 py-2 text-left text-sm font-semibold text-gray-800" style={{ minWidth: "50px" }}>{t("settings.employeeUpload.colNo")}</th>
                  {COLUMNS.map((c) => (
                    <th
                      key={c.id}
                      className="px-2 py-2 text-left text-sm font-semibold text-gray-800"
                      style={{ minWidth: c.width }}
                    >
                      {t(`settings.employeeUpload.columns.${c.id}` as TranslationKey)}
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
                      <div className="flex items-center justify-center h-[200px]">{t("settings.employeeUpload.noRowsInTab")}</div>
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
                              placeholder={c.required ? t("settings.employeeUpload.required") : ""}
                            />
                          </td>
                        )
                      })}
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(r.id)}
                          className="h-5 w-5 inline-flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-red-500"
                          aria-label={t("settings.employeeUpload.removeRow")}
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
