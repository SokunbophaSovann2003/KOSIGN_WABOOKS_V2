"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { KpiCard } from "@/components/shared/KpiCard"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { FileSpreadsheet, Printer, ArrowUpDown, ClipboardCheck, ArrowLeft, ArrowRight, MinusCircle, Eye, EyeOff } from "lucide-react"
import { mockPayrolls, savePayrolls, type PayrollEntry } from "@/lib/mockData/payrolls.mock"
import { mockApprovals, saveApprovals, type Approval, type PayrollApprovalPayload } from "@/lib/mockData/approvals.mock"
import { ApprovalDrawer } from "@/components/expenses/ApprovalDrawer"
import { NewPayrollEntryModal } from "@/components/payroll/NewPayrollEntryModal"
import { SimpleDebitConfirmModal } from "@/components/payroll/SimpleDebitConfirmModal"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useAlertStore } from "@/stores/alertStore"
import { useConfirmStore } from "@/stores/confirmStore"
import { exportPayrollBookToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { toast } from "@/lib/ui/app-toast"

const DEFAULT_PAYROLL_VIEW_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "monthYear", label: "Month/Year", visible: true },
  { id: "type", label: "Type", visible: true },
  { id: "subject", label: "Subject", visible: true },
  { id: "noOfEmployees", label: "No. of Employees", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "netSalary", label: "Net Salary", visible: true },
  { id: "totalEarnings", label: "Total Earnings", visible: true },
  { id: "totalDeductions", label: "Deductions", visible: true },
  { id: "remarks", label: "Remarks", visible: true },
]

const viewColumnLabelKey: Record<string, string> = {
  date: "payrollBook.columns.date",
  monthYear: "payrollBook.columns.monthYear",
  type: "payrollBook.columns.type",
  subject: "payrollBook.columns.subject",
  noOfEmployees: "payrollBook.columns.noOfEmployees",
  currency: "payrollBook.columns.currency",
  netSalary: "payrollBook.columns.netSalary",
  totalEarnings: "payrollBook.columns.totalEarnings",
  totalDeductions: "payrollBook.columns.totalDeductions",
  remarks: "payrollBook.columns.remarks",
}

function buildPayrollPayload(entries: PayrollEntry[]): PayrollApprovalPayload {
  // Aggregate breakdown across all selected entries (assumes single currency — toast error if mixed).
  const currency = entries[0]?.currency ?? "USD"
  const totalEarnings = entries.reduce((s, e) => s + e.totalEarnings, 0)
  const totalDeductions = entries.reduce((s, e) => s + e.totalDeductions, 0)
  const netSalary = entries.reduce((s, e) => s + e.netSalary, 0)
  const employeeCount = entries.reduce((s, e) => s + e.noOfEmployees, 0)

  const earningsMap = new Map<string, number>()
  const deductionsMap = new Map<string, number>()
  entries.forEach(entry => {
    entry.employees.forEach(emp => {
      if (emp.basicSalary) earningsMap.set("Basic Salary", (earningsMap.get("Basic Salary") || 0) + emp.basicSalary)
      if (emp.positionAllowance) earningsMap.set("Position Allowance", (earningsMap.get("Position Allowance") || 0) + emp.positionAllowance)
      if (emp.otherAllowance) earningsMap.set("Other Allowance", (earningsMap.get("Other Allowance") || 0) + emp.otherAllowance)
      if (emp.advancedPayment) deductionsMap.set("Advanced Payment", (deductionsMap.get("Advanced Payment") || 0) + emp.advancedPayment)
      if (emp.withholdingTax) deductionsMap.set("Withholding TAX", (deductionsMap.get("Withholding TAX") || 0) + emp.withholdingTax)
      if (emp.otherDeduction) deductionsMap.set("Other Deduction", (deductionsMap.get("Other Deduction") || 0) + emp.otherDeduction)
    })
  })

  return {
    employeeCount,
    currency,
    totalEarnings,
    totalDeductions,
    netSalary,
    breakdown: {
      earnings: Array.from(earningsMap.entries()).map(([label, amount]) => ({ label, amount })),
      deductions: Array.from(deductionsMap.entries()).map(([label, amount]) => ({ label, amount })),
    },
  }
}

export default function PayrollBookPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const payrollEnabled = useInvoiceSettingsStore((s) => s.payrollEnabled)
  const showAlert = useAlertStore((s) => s.show)
  const showConfirm = useConfirmStore((s) => s.show)
  const [payrolls, setPayrollsRaw] = useState<PayrollEntry[]>([])
  useEffect(() => { setPayrollsRaw([...mockPayrolls]) }, [])
  const setPayrolls = useCallback((updater: React.SetStateAction<PayrollEntry[]>) => {
    setPayrollsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: PayrollEntry[]) => PayrollEntry[])(prev) : updater
      mockPayrolls.length = 0
      mockPayrolls.push(...next)
      savePayrolls()
      return next
    })
  }, [])

  const [search, setSearch] = usePersistedState<string>("wabooks_payroll_filter_search", "")
  const [page, setPage] = usePersistedState<number>("wabooks_payroll_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_payroll_filter_page_size", 15)
  const [taxYear, setTaxYear] = usePersistedState<string>("wabooks_payroll_filter_year", "All")
  const [typeFilter, setTypeFilter] = usePersistedState<string>("wabooks_payroll_filter_type", "All")
  const [showKpi, setShowKpi] = usePersistedState<boolean>("wabooks_payroll_show_kpi", true)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_payroll_filter_sorting", [])
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_payroll_view_setting", DEFAULT_PAYROLL_VIEW_COLUMNS)
  )

  const [editTarget, setEditTarget] = useState<PayrollEntry | null>(null)
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)
  const [debitTarget, setDebitTarget] = useState<PayrollEntry | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerDefaults, setDrawerDefaults] = useState<{ title: string; payload: PayrollApprovalPayload } | null>(null)

  const localizedViewColumns = useMemo(
    () => viewColumns.map((col) => ({ ...col, label: viewColumnLabelKey[col.id] ? t(viewColumnLabelKey[col.id] as TranslationKey) : col.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewColumns, t]
  )

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  const filtered = useMemo(() => {
    let result = [...payrolls]
    if (taxYear !== "All") result = result.filter(p => p.monthYear.endsWith(taxYear))
    if (typeFilter !== "All") result = result.filter(p => p.type === typeFilter)
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(p =>
        p.subject.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.remarks.toLowerCase().includes(q),
      )
    }
    return result
  }, [payrolls, taxYear, typeFilter, search])

  // KPI sums (across ALL payrolls, not filtered — V1 cards don't react to filters)
  const allCount = payrolls.length
  const sumBy = (currency: "USD" | "KHR", key: "totalEarnings" | "totalDeductions" | "netSalary") =>
    payrolls.filter(p => p.currency === currency).reduce((s, p) => s + p[key], 0)
  const earningsUSD = sumBy("USD", "totalEarnings")
  const earningsKHR = sumBy("KHR", "totalEarnings")
  const netUSD = sumBy("USD", "netSalary")
  const netKHR = sumBy("KHR", "netSalary")
  const dedUSD = sumBy("USD", "totalDeductions")
  const dedKHR = sumBy("KHR", "totalDeductions")

  // Footer per-currency totals (across filtered)
  const filteredUSD = filtered.filter(p => p.currency === "USD")
  const filteredKHR = filtered.filter(p => p.currency === "KHR")
  const sumNetUSD = filteredUSD.reduce((s, p) => s + p.netSalary, 0)
  const sumEarnUSD = filteredUSD.reduce((s, p) => s + p.totalEarnings, 0)
  const sumDedUSD = filteredUSD.reduce((s, p) => s + p.totalDeductions, 0)
  const sumNetKHR = filteredKHR.reduce((s, p) => s + p.netSalary, 0)
  const sumEarnKHR = filteredKHR.reduce((s, p) => s + p.totalEarnings, 0)
  const sumDedKHR = filteredKHR.reduce((s, p) => s + p.totalDeductions, 0)

  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length
  const selectedEntries = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]),
    [filtered, rowSelection],
  )
  const availableYears = useMemo(() => {
    const years = new Set<string>()
    payrolls.forEach(p => { const y = p.monthYear.slice(-4); if (y) years.add(y) })
    return Array.from(years).sort().reverse()
  }, [payrolls])

  const handleSave = useCallback((entry: PayrollEntry) => {
    setPayrolls(prev => {
      const idx = prev.findIndex(x => x.id === entry.id)
      if (idx >= 0) { const next = [...prev]; next[idx] = entry; return next }
      return [entry, ...prev]
    })
    setEditTarget(null)
  }, [setPayrolls])

  const handleDelete = useCallback(async (id: string) => {
    const entry = mockPayrolls.find(p => p.id === id)
    const year = entry?.monthYear.match(/(\d{4})$/)?.[1] ?? ""
    const ok = await showConfirm(
      `Would you like to delete the ${year} year's Payroll?`,
      "Confirmation",
    )
    if (!ok) return
    setPayrolls(prev => prev.filter(p => p.id !== id))
    toast.success("Payroll entry deleted")
  }, [setPayrolls, showConfirm])

  // Legacy parity (WBE6083): one approval request covers only a single payroll entry.
  // Warn the moment the selection grows past one, then keep the Request Approval
  // button disabled (below) until the user is back down to a single row.
  const handleRowSelectionChange = useCallback((next: Record<string, boolean>) => {
    const prevCount = Object.values(rowSelection).filter(Boolean).length
    const nextCount = Object.values(next).filter(Boolean).length
    setRowSelection(next)
    if (nextCount > 1 && nextCount > prevCount) {
      showAlert("You can issue only one Expense Approval.\n(Error Code : WBE6083)", { title: "Error", variant: "error" })
    }
  }, [rowSelection, showAlert])

  const handleRequestApproval = useCallback(() => {
    if (selectedEntries.length !== 1) return
    const payload = buildPayrollPayload(selectedEntries)
    const subjects = selectedEntries.map(e => e.subject).join(", ")
    setDrawerDefaults({ title: subjects.length > 60 ? subjects.slice(0, 57) + "..." : subjects, payload })
    setDrawerOpen(true)
  }, [selectedEntries])

  // When the drawer saves a new approval, push it into mockApprovals AND mark the source payroll entries with the approval doc no.
  const handleApprovalSave = useCallback((approval: Approval) => {
    mockApprovals.unshift(approval)
    saveApprovals()
    if (selectedEntries.length > 0) {
      const ids = new Set(selectedEntries.map(e => e.id))
      setPayrolls(prev => prev.map(p =>
        ids.has(p.id)
          ? { ...p, status: "Approved", approvalDocNo: approval.documentNo, remarks: approval.documentNo }
          : p
      ))
      setRowSelection({})
    }
    setDrawerDefaults(null)
  }, [selectedEntries, setPayrolls])

  const handleExport = useCallback(() => {
    if (filtered.length === 0) {
      toast.error("No payroll entries to export")
      return
    }
    exportPayrollBookToExcel(
      filtered,
      `Sales_Expenses_Payroll_Payroll Book_${format(new Date(), "ddMMyyyy")}.xlsx`,
      taxYear,
      typeFilter
    )
  }, [filtered, taxYear, typeFilter])

  const handlePrint = useCallback(() => {
    printTable("Payroll Book")
  }, [])

  const columns: ColumnDef<PayrollEntry>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={v => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => {
        // Once an entry has been requested for approval (status leaves "Not Yet Approved"),
        // its checkbox is disabled so it cannot be selected and requested again.
        // getCanSelect() reflects the table-level enableRowSelection gate below.
        const alreadyRequested = !row.getCanSelect()
        return (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={v => row.toggleSelected(!!v)}
            onClick={e => e.stopPropagation()}
            disabled={alreadyRequested}
            title={alreadyRequested ? `Already requested for approval${row.original.approvalDocNo ? ` (${row.original.approvalDocNo})` : ""}` : undefined}
          />
        )
      },
      enableSorting: false, enableHiding: false, size: 40,
      meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
    },
    {
      accessorKey: "date",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>Date <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm">{row.original.date}</span>,
      meta: { minWidth: "100px" },
    },
    { accessorKey: "monthYear", header: "Month/Year", cell: ({ row }) => <span className="text-sm">{row.original.monthYear}</span>, meta: { minWidth: "100px" } },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm">{row.original.type}</span>, meta: { minWidth: "180px" } },
    {
      accessorKey: "subject",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>Subject <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.subject}</span>,
      meta: { minWidth: "200px" },
    },
    { accessorKey: "noOfEmployees", header: "No. of Employees", cell: ({ row }) => <span className="text-sm">{row.original.noOfEmployees} person</span>, meta: { minWidth: "130px" } },
    { accessorKey: "currency", header: "Currency", cell: ({ row }) => <span className="text-sm">{row.original.currency}</span>, meta: { minWidth: "90px" } },
    {
      accessorKey: "netSalary", header: () => <div className="text-right">Net Salary</div>,
      cell: ({ row }) => <span className="text-sm font-medium text-right block">{row.original.netSalary.toLocaleString(undefined, { minimumFractionDigits: row.original.currency === "USD" ? 2 : 0 })}</span>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "totalEarnings", header: () => <div className="text-right">Total Earnings</div>,
      cell: ({ row }) => <span className="text-sm text-right block">{row.original.totalEarnings.toLocaleString(undefined, { minimumFractionDigits: row.original.currency === "USD" ? 2 : 0 })}</span>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "totalDeductions", header: () => <div className="text-right">Deductions</div>,
      cell: ({ row }) => <span className="text-sm text-red-600 text-right block">{row.original.totalDeductions.toLocaleString(undefined, { minimumFractionDigits: row.original.currency === "USD" ? 2 : 0 })}</span>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "remarks", header: "Remarks",
      cell: ({ row }) => <span className="text-sm font-mono text-blue-600">{row.original.remarks || "—"}</span>,
      meta: { minWidth: "140px" },
    },
    {
      id: "actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-[30px] w-7 hover:bg-transparent"
            onClick={(e) => { e.stopPropagation(); setDebitTarget(row.original) }}
            aria-label="Debit confirmation"
            title={row.original.debitConfirmed ? "Debit confirmed" : "Debit Confirmation"}
          >
            {/* Filled rounded square + white arrow: green/right = confirmed, dark/left = not yet. */}
            <span
              className={cn(
                "flex h-[18px] w-[18px] items-center justify-center rounded-[4px] text-white transition-opacity hover:opacity-90",
                row.original.debitConfirmed ? "bg-[#1D9E75]" : "bg-[#494949]",
              )}
            >
              {row.original.debitConfirmed ? <ArrowRight className="h-3 w-3" /> : <ArrowLeft className="h-3 w-3" />}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-[30px] w-7 text-red-500 hover:bg-red-50"
            onClick={(e) => { e.stopPropagation(); handleDelete(row.original.id) }}
            aria-label="Delete payroll entry"
            title="Delete"
          >
            <MinusCircle className="h-4 w-4" />
          </Button>
        </div>
      ),
      enableSorting: false, enableHiding: false,
      meta: { minWidth: "70px" },
    },
  ], [handleDelete])

  if (!payrollEnabled) {
    return (
      <div>
        <PageHeader title={t("payrollBook.title")} className="border-b border-gray-200 pb-4 mb-4" />
        <div className="mt-8 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
          <p className="text-sm text-gray-700">Payroll is currently disabled.</p>
          <p className="mt-1 text-xs text-gray-500">
            Enable it in <Link href="/settings/environment" className="text-[#0069B9] hover:underline">Environment Settings → Payments</Link> to manage payroll.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title={t("payrollBook.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowKpi((v) => !v)} className="border-[#0069B9] hover:bg-[#0069B9]/5">
              Dashboard {showKpi ? <Eye className="h-4 w-4 ml-1" /> : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting columns={localizedViewColumns} storageKey="wabooks_payroll_view_setting" defaultColumns={DEFAULT_PAYROLL_VIEW_COLUMNS} onApply={setViewColumns} />
            <Button variant="ghost" size="icon" onClick={handleExport} title="Excel" className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title="Print" className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button variant="outline" size="sm" onClick={() => router.push("/expenses/payroll-book/upload")} className="w-24 border-[#0069B9] hover:bg-[#0069B9]/5">
              Upload
            </Button>
          </>
        }
      />

      {showKpi && (
      <div className="flex flex-wrap gap-4 mb-4">
        <div className="w-[274px]">
          <KpiCard
            label="TOTAL EARNINGS"
            count={allCount}
            variant="info"
            khr={`R${earningsKHR.toLocaleString()}`}
            usd={`$${earningsUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          />
        </div>
        <div className="w-[274px]">
          <KpiCard
            label="TOTAL NET SALARY"
            count={allCount}
            variant="success"
            khr={`R${netKHR.toLocaleString()}`}
            usd={`$${netUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          />
        </div>
        <div className="w-[274px]">
          <KpiCard
            label="TOTAL DEDUCTION"
            count={allCount}
            variant="danger"
            khr={`R${dedKHR.toLocaleString()}`}
            usd={`$${dedUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          />
        </div>
      </div>
      )}

      {/* Filter + Bulk Actions — single row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRequestApproval}
            disabled={selectedEntries.length !== 1}
            className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
          >
            <ClipboardCheck className="h-3.5 w-3.5 mr-1.5" /> Request Approval
          </Button>
          {selectedCount > 0 && (
            <span className="text-[15px] font-bold text-gray-800">{selectedCount} {t("common.selected")}</span>
          )}
          <div className="h-5 w-px bg-gray-200" />
          <span className="text-xs text-gray-500">Tax Year</span>
          <Select value={taxYear} onValueChange={(v) => { setTaxYear(v); setPage(1) }}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All</SelectItem>
              {availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1) }}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All</SelectItem>
              <SelectItem value="Salary">Salary</SelectItem>
              <SelectItem value="Salary & SIP(Seniority Indemnity Payment)">Salary & SIP</SelectItem>
              <SelectItem value="Bonus">Bonus</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <SearchInput placeholder="Search payroll" onSearch={(v) => { setSearch(v); setPage(1) }} className="w-56" initialValue={search} />
      </div>

      {/* V1: table + totals share a single bordered, full-height container; pagination sits below */}
      <div className="rounded-md border bg-white overflow-hidden flex-1 min-h-0 flex flex-col">
        <ContactsDataTable
          columns={columns}
          data={filtered}
          rowSelection={rowSelection}
          onRowSelectionChange={handleRowSelectionChange}
          enableRowSelection={(row) => row.original.status === "Not Yet Approved"}
          onRowClick={(row) => router.push(`/expenses/payroll-book/${row.id}`)}
          pageSize={pageSize}
          columnVisibility={columnVisibility}
          sorting={sorting}
          onSortingChange={setSorting}
          borderless
          emptyState={
            <div className="leading-relaxed">
              No payroll records found.
              <br />
              Click <span className="text-[#0069B9]">Upload</span> button in the upper right to import payroll.
            </div>
          }
          footerData={{
            firstAmountColId: "netSalary",
            labelColId: "date",
            countColId: "monthYear",
            labelSticky: false,
            amountAlign: "right",
            countUnit: "payroll",
            stickyBottom: true,
            khr: {
              count: filteredKHR.length,
              cells: [
                { colId: "netSalary", value: `R${sumNetKHR.toLocaleString()}` },
                { colId: "totalEarnings", value: `R${sumEarnKHR.toLocaleString()}` },
                { colId: "totalDeductions", value: `R${sumDedKHR.toLocaleString()}` },
              ],
            },
            usd: {
              count: filteredUSD.length,
              cells: [
                { colId: "netSalary", value: `$${sumNetUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` },
                { colId: "totalEarnings", value: `$${sumEarnUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` },
                { colId: "totalDeductions", value: `$${sumDedUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` },
              ],
            },
          }}
        />
      </div>

      <V1Pagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1) }} />

      <NewPayrollEntryModal
        open={isNewModalOpen}
        onOpenChange={(o) => { setIsNewModalOpen(o); if (!o) setEditTarget(null) }}
        onSave={handleSave}
        editTarget={editTarget}
        mode={editTarget ? "edit" : "create"}
      />

      <ApprovalDrawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setDrawerDefaults(null) }}
        approval={null}
        onSave={handleApprovalSave}
        defaults={drawerDefaults ? {
          title: drawerDefaults.title,
          requestType: "Payroll approval",
          lockRequestType: true,
          payrollPayload: drawerDefaults.payload,
        } : undefined}
      />

      <SimpleDebitConfirmModal
        open={!!debitTarget}
        onOpenChange={(o) => { if (!o) setDebitTarget(null) }}
        entry={debitTarget}
        onConfirm={(confirmed, payload) => {
          setPayrolls((prev) => prev.map((p) =>
            p.id === confirmed.id
              ? { ...p, debitConfirmed: true, debitConfirmation: payload }
              : p,
          ))
        }}
        onUndo={(confirmed) => {
          const reverted = { ...confirmed, debitConfirmed: false, debitConfirmation: undefined }
          setPayrolls((prev) => prev.map((p) => (p.id === confirmed.id ? reverted : p)))
          setDebitTarget(reverted)  // refresh the open modal back to the selectable state
        }}
      />
    </div>
  )
}
