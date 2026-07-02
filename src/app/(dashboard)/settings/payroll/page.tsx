"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { SearchInput } from "@/components/shared/SearchInput"
import { Checkbox } from "@/components/ui/checkbox"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { AddPayrollDialog } from "@/components/shared/AddPayrollDialog"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { Download, FileSpreadsheet, ArrowUpDown } from "lucide-react"
import { type Employee } from "@/lib/mockData/employees.mock"
import { useEmployeesStore } from "@/stores/employeesStore"
import { usePersistedState } from "@/hooks/usePersistedState"
import { cn } from "@/lib/utils"
import { exportPayrollToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useRouter } from "next/navigation"
import Link from "next/link"

const DEFAULT_PAYROLL_VIEW_COLUMNS: ViewColumn[] = [
  { id: "nameEn", label: "Full Name (English)", visible: true },
  { id: "nameKh", label: "Full Name (Khmer)", visible: true },
  { id: "employeeNo", label: "Employee No.", visible: true },
  { id: "legalId", label: "National ID", visible: true },
  { id: "gender", label: "Gender", visible: true },
  { id: "dateOfBirth", label: "Date of Birth", visible: true },
  { id: "nationality", label: "Nationality", visible: true },
  { id: "department", label: "Department", visible: true },
  { id: "position", label: "Position", visible: true },
  { id: "entryDate", label: "Entry Date", visible: true },
  { id: "status", label: "Status", visible: true },
  { id: "citizen", label: "Citizen", visible: true },
  { id: "employeeType", label: "Employee Type", visible: true },
  { id: "married", label: "Married", visible: true },
  { id: "dependentChild", label: "Dependent Child", visible: true },
  { id: "efilingPosition", label: "E-Filing Position", visible: true },
  { id: "accountNo", label: "Account No.", visible: true },
  { id: "mobileNo", label: "Mobile No.", visible: true },
  { id: "email", label: "Email", visible: true },
]

// E-Filing fields are optional on the record; mirror AddPayrollDialog's fallbacks so columns are never blank.
function eFilingDisplay(e: Employee) {
  return {
    citizen: e.eFiling?.citizen ?? (e.nationality === "Cambodian" ? "Cambodian" : "Foreigner"),
    employeeType: e.eFiling?.employeeType ?? "Resident",
    married: e.eFiling?.married ?? "No",
    dependentChild: e.eFiling?.dependentChild ?? 0,
    position: e.eFiling?.position ?? "Others",
  }
}

export default function PayrollPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const payrollEnabled = useInvoiceSettingsStore((s) => s.payrollEnabled)
  const employees = useEmployeesStore((s) => s.employees)
  const hydrated = useEmployeesStore((s) => s._hasHydrated)
  const [search, setSearch] = usePersistedState<string>("wabooks_settings_payroll_filter_search", "")
  const [filterTab, setFilterTab] = usePersistedState<"all" | "Active" | "Inactive">("wabooks_settings_payroll_filter_tab", "all")
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null)
  const [editEmpId, setEditEmpId] = useState<string | null>(null)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_settings_payroll_sorting", [])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [showAdd, setShowAdd] = useState(false)
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_settings_payroll_view", DEFAULT_PAYROLL_VIEW_COLUMNS)
  )
  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(c => { vis[c.id] = c.visible })
    return vis
  }, [viewColumns])

  // Localize the column labels shown in the ViewSetting dropdown; visibility/order come from state.
  const localizedViewColumns = useMemo(
    () => viewColumns.map(c => ({ ...c, label: t(`settings.payroll.columns.${c.id}` as TranslationKey) })),
    [viewColumns, t]
  )

  // First visible column after "nameKh" — the footer's count occupies nameKh, so the
  // amount/empty region must start at the next visible column.
  const firstColAfterNameKh = useMemo(() => {
    const start = viewColumns.findIndex(c => c.id === "nameKh")
    for (let i = start + 1; i < viewColumns.length; i++) {
      if (viewColumns[i].visible) return viewColumns[i].id
    }
    return "email"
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

  // Reset paging + selection whenever the filter/search narrows the result set (selection is index-based).
  useEffect(() => {
    setPage(1)
    setRowSelection({})
  }, [filterTab, search, pageSize])

  const activeCount = employees.filter(e => e.status === "Active").length
  const inactiveCount = employees.filter(e => e.status === "Inactive").length

  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length

  const handleExportExcel = useCallback(() => {
    if (filtered.length === 0) return
    exportPayrollToExcel(filtered, `Payroll_${format(new Date(), "ddMMyyyy")}.xls`)
  }, [filtered])

  const handleDownloadSelected = useCallback(() => {
    const rows = filtered.filter((_, idx) => rowSelection[String(idx)])
    if (rows.length === 0) return
    exportPayrollToExcel(rows, `Payroll_${format(new Date(), "ddMMyyyy")}.xls`)
  }, [filtered, rowSelection])

  const columns: ColumnDef<Employee>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          aria-label={t("settings.payroll.selectAll")}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
          aria-label={t("settings.payroll.selectRow")}
          onClick={(e) => e.stopPropagation()}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
      meta: { minWidth: "40px" },
    },
    {
      id: "nameEn",
      accessorFn: (e) => `${e.nameEn.given} ${e.nameEn.family}`,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.payroll.columns.nameEn")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="font-medium text-gray-800">{row.original.nameEn.given} {row.original.nameEn.family}</span>,
      meta: { minWidth: "160px" },
    },
    {
      id: "nameKh",
      header: t("settings.payroll.columns.nameKh"),
      enableSorting: false,
      cell: ({ row }) => <span className="font-khmer text-gray-600">{row.original.nameKh.given} {row.original.nameKh.family}</span>,
      meta: { minWidth: "150px" },
    },
    {
      id: "employeeNo",
      accessorFn: (e) => e.employeeNo,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.payroll.columns.employeeNo")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="font-mono text-gray-600">{row.original.employeeNo}</span>,
      meta: { minWidth: "130px" },
    },
    { id: "legalId", header: t("settings.payroll.columns.legalId"), enableSorting: false, cell: ({ row }) => <span className="font-mono text-gray-600">{row.original.legalIdNumber || "—"}</span>, meta: { minWidth: "120px" } },
    { id: "gender", header: t("settings.payroll.columns.gender"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.gender}</span>, meta: { minWidth: "80px" } },
    { id: "dateOfBirth", header: t("settings.payroll.columns.dateOfBirth"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.dateOfBirth || "—"}</span>, meta: { minWidth: "110px" } },
    { id: "nationality", header: t("settings.payroll.columns.nationality"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.nationality || "—"}</span>, meta: { minWidth: "100px" } },
    { id: "department", header: t("settings.payroll.columns.department"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.department}</span>, meta: { minWidth: "120px" } },
    { id: "position", header: t("settings.payroll.columns.position"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.position}</span>, meta: { minWidth: "180px" } },
    { id: "entryDate", header: t("settings.payroll.columns.entryDate"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.entryDate}</span>, meta: { minWidth: "110px" } },
    { id: "status", header: t("settings.payroll.columns.status"), enableSorting: false, cell: ({ row }) => <span className={cn("font-medium", row.original.status === "Active" ? "text-green-700" : "text-gray-500")}>{row.original.status === "Active" ? t("settings.editEmployee.fields.active") : t("settings.editEmployee.fields.inactive")}</span>, meta: { minWidth: "90px" } },
    { id: "citizen", header: t("settings.payroll.columns.citizen"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{eFilingDisplay(row.original).citizen}</span>, meta: { minWidth: "100px" } },
    { id: "employeeType", header: t("settings.payroll.columns.employeeType"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{eFilingDisplay(row.original).employeeType}</span>, meta: { minWidth: "120px" } },
    { id: "married", header: t("settings.payroll.columns.married"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{eFilingDisplay(row.original).married}</span>, meta: { minWidth: "90px" } },
    { id: "dependentChild", header: t("settings.payroll.columns.dependentChild"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{eFilingDisplay(row.original).dependentChild}</span>, meta: { minWidth: "120px" } },
    { id: "efilingPosition", header: t("settings.payroll.columns.efilingPosition"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{eFilingDisplay(row.original).position}</span>, meta: { minWidth: "130px" } },
    { id: "accountNo", header: t("settings.payroll.columns.accountNo"), enableSorting: false, cell: ({ row }) => <span className="font-mono text-gray-600">{row.original.bankAccount || "—"}</span>, meta: { minWidth: "120px" } },
    { id: "mobileNo", header: t("settings.payroll.columns.mobileNo"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.mobileNo}</span>, meta: { minWidth: "130px" } },
    { id: "email", header: t("settings.payroll.columns.email"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.email}</span>, meta: { minWidth: "180px" } },
  ], [t])

  if (!payrollEnabled) {
    return (
      <div>
        <PageHeader title={t("settings.payroll.title")} className="border-b border-gray-200 pb-4 mb-4" />
        <div className="mt-8 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
          <p className="text-sm text-gray-700">{t("settings.payroll.disabled.heading")}</p>
          <p className="mt-1 text-xs text-gray-500">
            {t("settings.payroll.disabled.enableIn")} <Link href="/settings/environment" className="text-[#0069B9] hover:underline">{t("settings.payroll.disabled.linkLabel")}</Link> {t("settings.payroll.disabled.toManage")}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("settings.payroll.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleExportExcel}
              title={t("settings.actions.excel")}
              aria-label={t("settings.actions.excel")}
              className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10"
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <ViewSetting columns={localizedViewColumns} storageKey="wabooks_settings_payroll_view" defaultColumns={DEFAULT_PAYROLL_VIEW_COLUMNS} onApply={setViewColumns} />
            <Button variant="outline" size="sm" onClick={() => router.push("/settings/payroll/upload")} className="w-24 border-[#0069B9] hover:bg-[#0069B9]/5">{t("settings.actions.upload")}</Button>
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => setShowAdd(true)}>{t("settings.actions.add")}</Button>
          </>
        }
      />

      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-3">
          {selectedCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadSelected}
              className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 mr-1" /> {t("settings.payroll.download")} ({selectedCount})
            </Button>
          )}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {([["all", t("settings.payroll.tabs.all"), employees.length], ["Active", t("settings.payroll.tabs.active"), activeCount], ["Inactive", t("settings.payroll.tabs.inactive"), inactiveCount]] as const).map(([key, label, count]) => (
              <button key={key} onClick={() => setFilterTab(key as typeof filterTab)} className={cn("px-3 py-1 text-sm rounded-md", filterTab === key ? "bg-white shadow-xs font-medium" : "text-gray-500")}>{label} ({hydrated ? count : "—"})</button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder={t("settings.payroll.search")} initialValue={search} onSearch={setSearch} className="w-64" />
        </div>
      </div>

      {/* V1: table fills the remaining height inside a single bordered container; total band + pagination sit below */}
      <div className="rounded-md border bg-white overflow-hidden flex-1 min-h-0 flex flex-col">
        <ContactsDataTable
          columns={columns}
          data={filtered}
          isLoading={!hydrated}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onRowClick={(emp) => setSelectedEmpId(emp.id)}
          columnVisibility={columnVisibility}
          pageSize={pageSize}
          sorting={sorting}
          onSortingChange={setSorting}
          borderless
          emptyState={<div className="leading-relaxed">{t("settings.payroll.noResults")}</div>}
          footerData={{
            firstAmountColId: firstColAfterNameKh,
            labelColId: "nameEn",
            countColId: "nameKh",
            labelSticky: false,
            amountAlign: "left",
            stickyBottom: true,
            label: t("settings.payroll.footerTotal"),
            countUnit: t("settings.payroll.footerUnit"),
            khr: { count: filtered.length, cells: [] },
          }}
        />
      </div>

      {hydrated && filtered.length > 0 && (
        <V1Pagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      {/* Payroll Details Modal — read-only mirror of the Add/Edit form */}
      <AddPayrollDialog
        open={!!selectedEmp}
        onOpenChange={(o) => { if (!o) setSelectedEmpId(null) }}
        employee={selectedEmp}
        readOnly
        onEdit={() => { if (selectedEmp) setEditEmpId(selectedEmp.id) }}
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
