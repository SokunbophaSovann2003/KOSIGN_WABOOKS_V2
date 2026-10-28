"use client"

import { useState, useMemo, useCallback } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SearchInput } from "@/components/shared/SearchInput"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { useConfirmStore } from "@/stores/confirmStore"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { UploadModal } from "@/components/ui/upload-modal"
import { AddPayrollDialog } from "@/components/shared/AddPayrollDialog"
import { Download, Upload, Plus } from "lucide-react"
import { type Employee } from "@/lib/mockData/employees.mock"
import { useEmployeesStore } from "@/stores/employeesStore"
import { usePersistedState } from "@/hooks/usePersistedState"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { exportToExcel } from "@/lib/export-excel"
import * as XLSX from "xlsx"
import { format } from "date-fns"
import { useTranslation } from "@/hooks/useTranslation"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import Link from "next/link"

const DEFAULT_PAYROLL_VIEW_COLUMNS: ViewColumn[] = [
  { id: "nameEn", label: "Full Name EN", visible: true },
  { id: "nameKh", label: "Full Name KH", visible: true },
  { id: "employeeNo", label: "Employee No.", visible: true },
  { id: "gender", label: "Gender", visible: true },
  { id: "department", label: "Department", visible: true },
  { id: "position", label: "Position", visible: true },
  { id: "entryDate", label: "Entry Date", visible: true },
  { id: "status", label: "Status", visible: true },
  { id: "mobileNo", label: "Mobile No.", visible: true },
  { id: "email", label: "Email", visible: true },
]

export default function PayrollPage() {
  const { t } = useTranslation()
  const showConfirm = useConfirmStore((s) => s.show)
  const payrollEnabled = useInvoiceSettingsStore((s) => s.payrollEnabled)
  const employees = useEmployeesStore((s) => s.employees)
  const hydrated = useEmployeesStore((s) => s._hasHydrated)
  const removeEmployee = useEmployeesStore((s) => s.removeEmployee)
  const addEmployeeToStore = useEmployeesStore((s) => s.addEmployee)
  const [search, setSearch] = usePersistedState<string>("wabooks_settings_payroll_filter_search", "")
  const [filterTab, setFilterTab] = usePersistedState<"all" | "Active" | "Inactive">("wabooks_settings_payroll_filter_tab", "all")
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null)
  const [editEmpId, setEditEmpId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showUpload, setShowUpload] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_settings_payroll_view", DEFAULT_PAYROLL_VIEW_COLUMNS)
  )
  const visibleCols = useMemo(() => {
    const s = new Set<string>()
    viewColumns.forEach(c => { if (c.visible) s.add(c.id) })
    return s
  }, [viewColumns])

  const selectedEmp: Employee | null = useMemo(
    () => employees.find(e => e.id === selectedEmpId) ?? null,
    [employees, selectedEmpId]
  )

  const editEmp: Employee | null = useMemo(
    () => employees.find(e => e.id === editEmpId) ?? null,
    [employees, editEmpId]
  )

  const filtered = useMemo(() => {
    let result = [...employees]
    if (filterTab !== "all") result = result.filter(e => e.status === filterTab)
    if (search) { const q = search.toLowerCase(); result = result.filter(e => `${e.nameEn.given} ${e.nameEn.family}`.toLowerCase().includes(q) || e.employeeNo.toLowerCase().includes(q) || (e.department || "").toLowerCase().includes(q)) }
    return result
  }, [employees, filterTab, search])

  const activeCount = employees.filter(e => e.status === "Active").length
  const inactiveCount = employees.filter(e => e.status === "Inactive").length

  const buildExportRows = useCallback((list: Employee[]) =>
    list.map((e, idx) => ({
      "No.": idx + 1,
      "Full Name EN": `${e.nameEn.given} ${e.nameEn.family}`,
      "Full Name KH": `${e.nameKh.given} ${e.nameKh.family}`,
      "Employee No.": e.employeeNo,
      "Gender": e.gender,
      "Department": e.department,
      "Position": e.position,
      "Entry Date": e.entryDate,
      "Status": e.status,
      "Mobile No.": e.mobileNo,
      "Email": e.email,
    })), [])

  const handleDownloadSelected = useCallback(() => {
    const rows = filtered.filter(e => selectedIds.has(e.id))
    if (rows.length === 0) return
    exportToExcel(buildExportRows(rows), `payroll_selected_${format(new Date(), "dd-MM-yyyy")}.xlsx`, "Payroll")
  }, [filtered, selectedIds, buildExportRows])

  const toggleRow = useCallback((id: string, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (checked) next.add(id); else next.delete(id)
      return next
    })
  }, [])

  const toggleAll = useCallback((checked: boolean) => {
    setSelectedIds(prev => {
      if (!checked) {
        const next = new Set(prev)
        filtered.forEach(e => next.delete(e.id))
        return next
      }
      const next = new Set(prev)
      filtered.forEach(e => next.add(e.id))
      return next
    })
  }, [filtered])

  const allFilteredSelected = filtered.length > 0 && filtered.every(e => selectedIds.has(e.id))
  const someFilteredSelected = filtered.some(e => selectedIds.has(e.id))
  const selectedFilteredCount = filtered.filter(e => selectedIds.has(e.id)).length

  const handleUpload = useCallback(async (file: File) => {
    const buf = await file.arrayBuffer()
    const wb = XLSX.read(buf, { type: "array" })
    const sheet = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" })

    const toIso = (raw: string): string => {
      const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      return m ? `${m[3]}-${m[2]}-${m[1]}` : raw
    }
    const str = (v: unknown) => (v == null ? "" : String(v).trim())

    let added = 0
    let skipped = 0
    rows.forEach((row, idx) => {
      const familyKh = str(row["Family Name (KH)"])
      const givenKh = str(row["Given Name (KH)"])
      const familyEn = str(row["Family Name (EN)"])
      const givenEn = str(row["Given Name (EN)"])
      const employeeNo = str(row["Employee No."])
      const email = str(row["Email"])
      if (!familyKh || !givenKh || !familyEn || !givenEn || !employeeNo || !email) {
        skipped++
        return
      }
      const genderRaw = str(row["Gender"])
      const gender: "Male" | "Female" = genderRaw === "Female" ? "Female" : "Male"
      const statusRaw = str(row["Status"])
      const status: "Active" | "Inactive" = statusRaw === "Inactive" ? "Inactive" : "Active"
      const mobileCode = str(row["Mobile Code"]) || "+855"
      const mobileNo = str(row["Mobile No."])

      addEmployeeToStore({
        id: `e${Date.now()}_${idx}`,
        nameKh: { family: familyKh, given: givenKh },
        nameEn: { family: familyEn, given: givenEn },
        employeeNo,
        legalIdType: str(row["Legal ID Type"]) || "National ID",
        legalIdNumber: str(row["Legal ID Number"]),
        gender,
        dateOfBirth: toIso(str(row["Date of Birth"])),
        nationality: str(row["Nationality"]) || "Cambodian",
        position: str(row["Position (Internal)"]),
        department: str(row["Department"]),
        officeNo: "",
        mobileNo: mobileNo ? `${mobileCode} ${mobileNo}` : "",
        emergencyNo: "",
        email,
        entryDate: toIso(str(row["Entry Date"])),
        leaveDate: "",
        address: { line1: "", line2: "", city: "Phnom Penh", country: "Cambodia" },
        status,
        subscribed: false,
        bankName: str(row["Bank"]) || undefined,
        bankAccount: str(row["Account No."]) || undefined,
        eFiling: {
          citizen: str(row["Citizen"]) || "Cambodian",
          employeeType: str(row["Employee Type"]) === "Non-Resident" ? "Non-Resident" : "Resident",
          married: str(row["Married"]) === "Yes" ? "Yes" : "No",
          dependentChild: Number(row["Dependent Child"]) || 0,
          position: str(row["Position"]) || "Others",
        },
      })
      added++
    })

    if (added === 0) {
      toast.error(skipped > 0 ? `No valid rows found (${skipped} skipped).` : "No rows found.")
    } else if (skipped > 0) {
      toast.success(`Imported ${added} row(s); skipped ${skipped}.`)
    } else {
      toast.success(`Imported ${added} row(s) from ${file.name}.`)
    }
  }, [addEmployeeToStore])

  const handleDownloadTemplate = useCallback(() => {
    const sampleRow = {
      "Family Name (KH)": "សុខ",
      "Given Name (KH)": "ដារ៉ា",
      "Family Name (EN)": "Sok",
      "Given Name (EN)": "Dara",
      "Employee No.": "20260101_001",
      "Legal ID Type": "National ID",
      "Legal ID Number": "012345678",
      "Gender": "Male",
      "Date of Birth": "1995-01-15",
      "Nationality": "Cambodian",
      "Department": "Engineering",
      "Position (Internal)": "Software Engineer",
      "Entry Date": "2026-01-01",
      "Status": "Active",
      "Citizen": "Cambodian",
      "Employee Type": "Resident",
      "Married": "No",
      "Dependent Child": 0,
      "Position": "Others",
      "Bank": "ABA Bank",
      "Account No.": "001234567",
      "Mobile Code": "+855",
      "Mobile No.": "12345678",
      "Email": "sok.dara@example.com",
    }
    exportToExcel([sampleRow], "WABOOKS_Sample_Payroll_upload_EN.xlsx", "Payroll Template")
  }, [])

  if (!payrollEnabled) {
    return (
      <div>
        <PageHeader title={t("settings.payroll.title")} description={t("settings.payroll.subtitle")} />
        <div className="mt-8 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
          <p className="text-sm text-gray-700">Payroll is currently disabled.</p>
          <p className="mt-1 text-xs text-gray-500">
            Enable it in <Link href="/settings/environment" className="text-[#0069B9] hover:underline">Environment Settings → Payments</Link> to manage payroll employees.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title={t("settings.payroll.title")} description={t("settings.payroll.subtitle")} />

      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {([["all", t("settings.payroll.tabs.all"), employees.length], ["Active", t("settings.payroll.tabs.active"), activeCount], ["Inactive", t("settings.payroll.tabs.inactive"), inactiveCount]] as const).map(([key, label, count]) => (
            <button key={key} onClick={() => setFilterTab(key as typeof filterTab)} className={cn("px-3 py-1 text-sm rounded-md", filterTab === key ? "bg-white shadow-sm font-medium" : "text-gray-500")}>{label} ({hydrated ? count : "—"})</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder={t("settings.payroll.search")} initialValue={search} onSearch={setSearch} className="w-64" />
          <ViewSetting columns={viewColumns} storageKey="wabooks_settings_payroll_view" defaultColumns={DEFAULT_PAYROLL_VIEW_COLUMNS} onApply={setViewColumns} />
          {selectedFilteredCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleDownloadSelected}>
              <Download className="h-4 w-4 mr-1" /> {t("settings.payroll.download")} ({selectedFilteredCount})
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setShowUpload(true)}><Upload className="h-4 w-4 mr-1" /> {t("settings.actions.upload")}</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4 mr-1" /> {t("settings.actions.add")}</Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allFilteredSelected ? true : someFilteredSelected ? "indeterminate" : false}
                  onCheckedChange={(v) => toggleAll(v === true)}
                  aria-label="Select all"
                />
              </TableHead>
              {visibleCols.has("nameEn") && <TableHead>{t("settings.payroll.columns.nameEn")}</TableHead>}
              {visibleCols.has("nameKh") && <TableHead>{t("settings.payroll.columns.nameKh")}</TableHead>}
              {visibleCols.has("employeeNo") && <TableHead>{t("settings.payroll.columns.employeeNo")}</TableHead>}
              {visibleCols.has("gender") && <TableHead>{t("settings.payroll.columns.gender")}</TableHead>}
              {visibleCols.has("department") && <TableHead>{t("settings.payroll.columns.department")}</TableHead>}
              {visibleCols.has("position") && <TableHead>{t("settings.payroll.columns.position")}</TableHead>}
              {visibleCols.has("entryDate") && <TableHead>{t("settings.payroll.columns.entryDate")}</TableHead>}
              {visibleCols.has("status") && <TableHead>{t("settings.payroll.columns.status")}</TableHead>}
              {visibleCols.has("mobileNo") && <TableHead>{t("settings.payroll.columns.mobileNo")}</TableHead>}
              {visibleCols.has("email") && <TableHead>{t("settings.payroll.columns.email")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {!hydrated
              ? Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={`skeleton-${i}`}>
                    <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                    {Array.from({ length: visibleCols.size || 1 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>
                    ))}
                  </TableRow>
                ))
              : filtered.length === 0
              ? (
                <TableRow>
                  <TableCell colSpan={visibleCols.size + 1} className="text-center text-sm text-gray-400 py-10">
                    {t("settings.payroll.noResults")}
                  </TableCell>
                </TableRow>
              )
              : filtered.map(emp => (
              <TableRow key={emp.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelectedEmpId(emp.id)}>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.has(emp.id)}
                    onCheckedChange={(v) => toggleRow(emp.id, v === true)}
                    aria-label={`Select ${emp.nameEn.given} ${emp.nameEn.family}`}
                  />
                </TableCell>
                {visibleCols.has("nameEn") && <TableCell className="text-sm font-medium">{emp.nameEn.given} {emp.nameEn.family}</TableCell>}
                {visibleCols.has("nameKh") && <TableCell className="text-sm font-khmer">{emp.nameKh.given} {emp.nameKh.family}</TableCell>}
                {visibleCols.has("employeeNo") && <TableCell className="text-sm font-mono">{emp.employeeNo}</TableCell>}
                {visibleCols.has("gender") && <TableCell className="text-sm">{emp.gender}</TableCell>}
                {visibleCols.has("department") && <TableCell className="text-sm text-gray-500">{emp.department}</TableCell>}
                {visibleCols.has("position") && <TableCell className="text-sm text-gray-500">{emp.position}</TableCell>}
                {visibleCols.has("entryDate") && <TableCell className="text-sm">{emp.entryDate}</TableCell>}
                {visibleCols.has("status") && <TableCell><Badge variant="outline" className={emp.status === "Active" ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-500"}>{emp.status === "Active" ? t("settings.editEmployee.fields.active") : t("settings.editEmployee.fields.inactive")}</Badge></TableCell>}
                {visibleCols.has("mobileNo") && <TableCell className="text-sm text-gray-500">{emp.mobileNo}</TableCell>}
                {visibleCols.has("email") && <TableCell className="text-sm text-gray-500">{emp.email}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-sm text-gray-500 mt-2">{t("settings.payroll.totalPersons").replace("{count}", String(filtered.length))}</p>

      {/* Payroll Details Modal */}
      <Dialog open={!!selectedEmp} onOpenChange={open => !open && setSelectedEmpId(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("settings.payroll.modal.title")}</DialogTitle></DialogHeader>
          {selectedEmp && (
            <div className="space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-gray-400 uppercase">{t("settings.payroll.modal.employeeInfo")}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.fullNameEn")}</Label><p className="text-sm">{selectedEmp.nameEn.given} {selectedEmp.nameEn.family}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.fullNameKh")}</Label><p className="text-sm font-khmer">{selectedEmp.nameKh.given} {selectedEmp.nameKh.family}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.employeeNo")}</Label><p className="text-sm font-mono">{selectedEmp.employeeNo}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modalLegalId")}</Label><p className="text-sm">{selectedEmp.legalIdType} — {selectedEmp.legalIdNumber}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.gender")}</Label><p className="text-sm">{selectedEmp.gender}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.dateOfBirth")}</Label><p className="text-sm">{selectedEmp.dateOfBirth}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.nationality")}</Label><p className="text-sm">{selectedEmp.nationality}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.department")}</Label><p className="text-sm">{selectedEmp.department}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modalPositionInternal")}</Label><p className="text-sm">{selectedEmp.position}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.entryDate")}</Label><p className="text-sm">{selectedEmp.entryDate}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.status")}</Label><Badge variant="outline" className={selectedEmp.status === "Active" ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500"}>{selectedEmp.status === "Active" ? t("settings.editEmployee.fields.active") : t("settings.editEmployee.fields.inactive")}</Badge></div>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-gray-400 uppercase">{t("settings.payroll.modal.efilingRequirement")}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.citizen")}</Label><p className="text-sm">{selectedEmp.eFiling?.citizen || "—"}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.employeeType")}</Label><p className="text-sm">{selectedEmp.eFiling?.employeeType || "—"}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.married")}</Label><p className="text-sm">{selectedEmp.eFiling?.married || "—"}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.dependentChild")}</Label><p className="text-sm">{selectedEmp.eFiling?.dependentChild ?? "—"}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.position")}</Label><p className="text-sm">{selectedEmp.eFiling?.position || "—"}</p></div>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-gray-400 uppercase">{t("settings.payroll.modal.accountInformation")}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modalAccount")}</Label><p className="text-sm">{selectedEmp.bankName ? `${selectedEmp.bankName} — ${selectedEmp.bankAccount || ""}` : "—"}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.mobileNo")}</Label><p className="text-sm">{selectedEmp.mobileNo}</p></div>
                  <div><Label className="text-xs text-gray-400">{t("settings.payroll.modal.email")}</Label><p className="text-sm">{selectedEmp.email}</p></div>
                </div>
                <p className="text-xs text-gray-400 mt-1">{t("settings.payroll.modal.note")}</p>
              </div>
            </div>
          )}
          <DialogFooter className="sm:justify-between">
            <Button
              variant="outline"
              className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
              onClick={async () => {
                if (!selectedEmp) return
                const emp = selectedEmp
                setSelectedEmpId(null)
                const confirmed = await showConfirm("Would you like to delete this payroll employee?")
                if (!confirmed) return
                removeEmployee(emp.id)
                setSelectedIds(prev => { const next = new Set(prev); next.delete(emp.id); return next })
                toast.success("Payroll deleted.")
              }}
            >
              {t("settings.actions.delete")}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setSelectedEmpId(null)}>{t("settings.actions.cancel")}</Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (selectedEmp) {
                    const id = selectedEmp.id
                    setSelectedEmpId(null)
                    setEditEmpId(id)
                  }
                }}
              >
                <span className="mr-1">✏️</span> {t("settings.actions.edit")}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UploadModal
        open={showUpload}
        onOpenChange={setShowUpload}
        title={t("settings.payroll.uploadTitle")}
        acceptedTypes={[".xlsx", ".csv"]}
        onUpload={handleUpload}
        onDownloadTemplate={handleDownloadTemplate}
      />

      <AddPayrollDialog open={showAdd} onOpenChange={setShowAdd} />

      <AddPayrollDialog
        open={!!editEmp}
        onOpenChange={(o) => { if (!o) setEditEmpId(null) }}
        employee={editEmp}
      />

    </div>
  )
}
