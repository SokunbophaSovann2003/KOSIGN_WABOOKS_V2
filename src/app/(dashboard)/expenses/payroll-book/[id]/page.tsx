"use client"

import { use, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ColumnDef } from "@tanstack/react-table"
import { useTranslation } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, FileSpreadsheet, Printer, Download, Mail, Paperclip } from "lucide-react"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { mockPayrolls, type PayrollEntry, type PayrollEmployeeLine } from "@/lib/mockData/payrolls.mock"
import { SendPayslipModal } from "@/components/payroll/SendPayslipModal"
import { PayslipPreviewModal } from "@/components/payroll/PayslipPreviewModal"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { exportPayrollDetailToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import { toast } from "@/lib/ui/app-toast"

function fmt(amount: number, currency: "USD" | "KHR") {
  const prefix = currency === "USD" ? "$" : "R"
  return prefix + amount.toLocaleString(undefined, { minimumFractionDigits: currency === "USD" ? 2 : 0 })
}

const DEFAULT_DETAIL_VIEW_COLUMNS: ViewColumn[] = [
  { id: "employeeNo", label: "Employee No.", visible: true },
  { id: "name", label: "Name", visible: true },
  { id: "position", label: "Position", visible: true },
  { id: "department", label: "Department", visible: true },
  { id: "payrollAccount", label: "Payroll Account", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "netSalary", label: "Net Salary", visible: true },
  { id: "earnings", label: "Total Earnings", visible: true },
  { id: "deductions", label: "Deductions", visible: true },
]

export default function PayrollDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { t } = useTranslation()

  // Load after mount to mirror the list page (avoids SSR/client hydration drift on the persisted store).
  const [entry, setEntry] = useState<PayrollEntry | null | undefined>(undefined)
  useEffect(() => {
    setEntry(mockPayrolls.find((p) => p.id === id) ?? null)
  }, [id])

  const companyName = useCompanyProfileStore((s) => s.form.nameEn)
  const [search, setSearch] = useState("")
  const [page, setPage] = usePersistedState<number>("wabooks_payroll_detail_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_payroll_detail_page_size", 15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [sendOpen, setSendOpen] = useState(false)
  const [previewEmployee, setPreviewEmployee] = useState<PayrollEmployeeLine | null>(null)
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_payroll_detail_view_setting", DEFAULT_DETAIL_VIEW_COLUMNS)
  )
  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach((c) => { vis[c.id] = c.visible })
    return vis
  }, [viewColumns])

  const employees = entry?.employees ?? []
  const currency = entry?.currency ?? "USD"

  const filtered = useMemo(() => {
    if (!search) return employees
    const q = search.toLowerCase()
    return employees.filter((e) =>
      e.name.toLowerCase().includes(q) ||
      (e.employeeNo ?? "").toLowerCase().includes(q) ||
      (e.position ?? "").toLowerCase().includes(q),
    )
  }, [employees, search])

  // Footer totals, split by currency. Within one payroll run every line shares the entry currency,
  // so exactly one of the two rows carries figures — mirrors the V1 detail footer.
  const sumBy = (cur: "USD" | "KHR", key: "netSalary" | "earnings" | "deductions") =>
    cur === currency ? filtered.reduce((s, e) => s + e[key], 0) : 0
  const countBy = (cur: "USD" | "KHR") => (cur === currency ? filtered.length : 0)

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length
  // Selected employees → recipient names for the Send Payslip form (rowSelection is keyed by row index).
  const selectedNames = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]).map((e) => e.name),
    [filtered, rowSelection],
  )

  const columns: ColumnDef<PayrollEmployeeLine>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
      meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
    },
    { accessorKey: "employeeNo", header: "Employee No.", cell: ({ row }) => <span>{row.original.employeeNo || "—"}</span>, meta: { minWidth: "120px" } },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="font-medium">{row.original.name}</span>, meta: { minWidth: "150px" } },
    { accessorKey: "position", header: "Position", cell: ({ row }) => <span>{row.original.position || "—"}</span>, meta: { minWidth: "115px" } },
    { accessorKey: "department", header: "Department", cell: ({ row }) => <span className="text-gray-400">{row.original.department || "—"}</span>, meta: { minWidth: "105px" } },
    { accessorKey: "payrollAccount", header: "Payroll Account", cell: ({ row }) => <span className="text-gray-400">{row.original.payrollAccount || "—"}</span>, meta: { minWidth: "125px" } },
    { accessorKey: "currency", header: "Currency", cell: () => <span>{currency}</span>, meta: { minWidth: "80px" } },
    {
      accessorKey: "netSalary",
      header: () => <div className="text-right">Net Salary</div>,
      cell: ({ row }) => <div className="text-right font-medium">{fmt(row.original.netSalary, currency)}</div>,
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "earnings",
      header: () => <div className="text-right">Total Earnings</div>,
      cell: ({ row }) => <div className="text-right">{fmt(row.original.earnings, currency)}</div>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "deductions",
      header: () => <div className="text-right">Deductions</div>,
      cell: ({ row }) => <div className="text-right text-red-600">{fmt(row.original.deductions, currency)}</div>,
      meta: { minWidth: "110px" },
    },
    {
      id: "attachment",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400 hover:text-[#0069B9]" title="Preview payslip" onClick={(e) => { e.stopPropagation(); setPreviewEmployee(row.original) }}>
            <Paperclip className="h-4 w-4" />
          </Button>
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
      meta: { minWidth: "48px", sticky: "right", stickyOffset: "0px" },
    },
  ], [currency])

  if (entry === undefined) {
    // Loading
    return (
      <div className="space-y-4">
        <div className="h-7 w-48 animate-pulse rounded bg-gray-200" />
        <div className="h-64 w-full animate-pulse rounded bg-gray-100" />
      </div>
    )
  }

  if (entry === null) {
    // Error / not found
    return (
      <div>
        <PageHeader title="Payroll · Details" className="border-b border-gray-200 pb-4 mb-4" />
        <div className="mt-8 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
          <p className="text-sm text-gray-700">Payroll entry not found.</p>
          <p className="mt-1 text-xs text-gray-500">
            It may have been deleted. Go back to the{" "}
            <Link href="/expenses/payroll-book" className="text-[#0069B9] hover:underline">Payroll Book</Link>.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title="Payroll > Details"
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <ViewSetting
              columns={viewColumns}
              storageKey="wabooks_payroll_detail_view_setting"
              defaultColumns={DEFAULT_DETAIL_VIEW_COLUMNS}
              onApply={setViewColumns}
            />
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => exportPayrollDetailToExcel(
                filtered,
                currency,
                `Search (${search || "All"})`,
                `Payroll Details_${format(new Date(), "ddMMyyyy")}.xlsx`,
              )}
              title="Excel"
              className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10"
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button variant="ghost" size="icon" onClick={() => window.print()} title="Print" className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button variant="outline" size="sm" onClick={() => router.push("/expenses/payroll-book")} className="border-gray-300 text-gray-700 hover:bg-gray-50">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
          </>
        }
      />

      {/* Toolbar row: bulk actions (left) + search (right) — mirrors Quotation */}
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap py-1.5 px-1">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
            disabled={selectedCount === 0}
            onClick={() => toast.success(`Downloading ${selectedCount} payslip(s)…`)}
          >
            <Download className="h-3.5 w-3.5" /> Download
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
            disabled={selectedCount === 0}
            onClick={() => setSendOpen(true)}
          >
            <Mail className="h-3.5 w-3.5" /> Send
          </Button>
          {selectedCount > 0 && (
            <span className="ml-2 text-sm font-bold text-gray-800">{selectedCount} {t("common.selected")}</span>
          )}
        </div>
        <SearchInput placeholder="Search employee" onSearch={(v) => { setSearch(v); setPage(1) }} className="w-64" initialValue={search} />
      </div>

      {/* V1: table + totals + pagination share a single bordered, full-height container */}
      <div className="rounded-md border bg-white overflow-hidden flex-1 min-h-0 flex flex-col">
        <ContactsDataTable
          columns={columns}
          data={filtered}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          columnVisibility={columnVisibility}
          pageSize={pageSize}
          borderless
          emptyState={
            <div className="leading-relaxed">
              {employees.length === 0
                ? "No employees recorded for this payroll run."
                : "No employees match your search."}
            </div>
          }
          footerData={{
            firstAmountColId: "netSalary",
            labelColId: "employeeNo",
            countColId: "name",
            labelSticky: false,
            amountAlign: "right",
            countUnit: "payroll",
            stickyBottom: true,
            khr: {
              count: countBy("KHR"),
              cells: [
                { colId: "netSalary", value: fmt(sumBy("KHR", "netSalary"), "KHR") },
                { colId: "earnings", value: fmt(sumBy("KHR", "earnings"), "KHR") },
                { colId: "deductions", value: fmt(sumBy("KHR", "deductions"), "KHR") },
              ],
            },
            usd: {
              count: countBy("USD"),
              cells: [
                { colId: "netSalary", value: fmt(sumBy("USD", "netSalary"), "USD") },
                { colId: "earnings", value: fmt(sumBy("USD", "earnings"), "USD") },
                { colId: "deductions", value: fmt(sumBy("USD", "deductions"), "USD") },
              ],
            },
          }}
        />
      </div>

      <V1Pagination
        page={page}
        pageSize={pageSize}
        totalItems={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(s) => { setPageSize(s); setPage(1) }}
      />

      <SendPayslipModal
        open={sendOpen}
        onOpenChange={setSendOpen}
        companyName={companyName}
        monthYear={entry.monthYear}
        recipients={selectedNames}
        roster={employees.map((e) => e.name)}
      />

      <PayslipPreviewModal
        open={!!previewEmployee}
        onOpenChange={(o) => { if (!o) setPreviewEmployee(null) }}
        employee={previewEmployee}
        monthYear={entry.monthYear}
        type={entry.type}
        currency={currency}
      />
    </div>
  )
}
