"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import Link from "next/link"
import { useTranslation } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { KpiCard } from "@/components/shared/KpiCard"
import { SearchInput } from "@/components/shared/SearchInput"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { Plus, Download, Printer, Upload, ArrowUpDown, ClipboardCheck, Trash2, Banknote, Pencil } from "lucide-react"
import { BulkActionBar } from "@/components/shared/BulkActionBar"
import { mockPayrolls, savePayrolls, type PayrollEntry } from "@/lib/mockData/payrolls.mock"
import { mockApprovals, saveApprovals, type Approval, type PayrollApprovalPayload } from "@/lib/mockData/approvals.mock"
import { ApprovalDrawer } from "@/components/expenses/ApprovalDrawer"
import { NewPayrollEntryModal } from "@/components/payroll/NewPayrollEntryModal"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { exportPayrollBookToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { toast } from "sonner"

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
  const payrollEnabled = useInvoiceSettingsStore((s) => s.payrollEnabled)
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
  const [activeKpi, setActiveKpi] = usePersistedState<string>("wabooks_payroll_filter_kpi", "earnings")
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_payroll_filter_sorting", [])
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_payroll_view_setting", DEFAULT_PAYROLL_VIEW_COLUMNS)
  )

  const [editTarget, setEditTarget] = useState<PayrollEntry | null>(null)
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerDefaults, setDrawerDefaults] = useState<{ title: string; payload: PayrollApprovalPayload } | null>(null)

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

  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length
  const selectedEntries = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]),
    [filtered, rowSelection],
  )
  const hasMixedCurrencies = useMemo(
    () => selectedEntries.length > 0 && new Set(selectedEntries.map(e => e.currency)).size > 1,
    [selectedEntries],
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

  const handleDelete = useCallback((id: string) => {
    setPayrolls(prev => prev.filter(p => p.id !== id))
    toast.success("Payroll entry deleted")
  }, [setPayrolls])

  const handleMarkPaid = useCallback(() => {
    const approvedSelected = selectedEntries.filter(e => e.status === "Approved")
    if (approvedSelected.length === 0) return toast.error("Select at least one Approved entry to mark as Paid")
    const ids = new Set(approvedSelected.map(e => e.id))
    setPayrolls(prev => prev.map(p => ids.has(p.id) ? { ...p, status: "Paid" } : p))
    setRowSelection({})
    toast.success(`${approvedSelected.length} payroll entry(s) marked as Paid`)
  }, [selectedEntries, setPayrolls])

  const handleRequestApproval = useCallback(() => {
    if (selectedEntries.length === 0) return
    const currencies = new Set(selectedEntries.map(e => e.currency))
    if (currencies.size > 1) {
      toast.error("Cannot request approval for mixed currencies — select one currency at a time")
      return
    }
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
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={v => row.toggleSelected(!!v)} onClick={e => e.stopPropagation()} disabled={row.original.status === "Paid"} />,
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
      accessorKey: "netSalary", header: "Net Salary",
      cell: ({ row }) => <span className="text-sm font-medium text-right block">{row.original.netSalary.toLocaleString(undefined, { minimumFractionDigits: row.original.currency === "USD" ? 2 : 0 })}</span>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "totalEarnings", header: "Total Earnings",
      cell: ({ row }) => <span className="text-sm text-right block">{row.original.totalEarnings.toLocaleString(undefined, { minimumFractionDigits: row.original.currency === "USD" ? 2 : 0 })}</span>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "totalDeductions", header: "Deductions",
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
            className="h-[30px] w-7"
            onClick={(e) => { e.stopPropagation(); setEditTarget(row.original); setIsNewModalOpen(true) }}
            aria-label="Edit payroll entry"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-[30px] w-7 text-red-600 hover:bg-red-50"
            onClick={(e) => { e.stopPropagation(); handleDelete(row.original.id) }}
            aria-label="Delete payroll entry"
          >
            <Trash2 className="h-3.5 w-3.5" />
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
        <PageHeader title={t("payrollBook.title")} description={t("payrollBook.subtitle")} />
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
    <div>
      <PageHeader title={t("payrollBook.title")} description={t("payrollBook.subtitle")} />

      <div className="grid grid-cols-3 gap-4 mb-4">
        <KpiCard
          label="TOTAL EARNINGS"
          count={allCount}
          khr={`R${earningsKHR.toLocaleString()}`}
          usd={`$${earningsUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          active={activeKpi === "earnings"}
          onClick={() => { setActiveKpi("earnings"); setPage(1) }}
        />
        <KpiCard
          label="TOTAL NET SALARY"
          count={allCount}
          variant="success"
          khr={`R${netKHR.toLocaleString()}`}
          usd={`$${netUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          active={activeKpi === "net"}
          onClick={() => { setActiveKpi("net"); setPage(1) }}
        />
        <KpiCard
          label="TOTAL DEDUCTION"
          count={allCount}
          variant="danger"
          khr={`R${dedKHR.toLocaleString()}`}
          usd={`$${dedUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          active={activeKpi === "deduction"}
          onClick={() => { setActiveKpi("deduction"); setPage(1) }}
        />
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 ml-2">Tax Year</span>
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
        <div className="flex items-center gap-2">
          <SearchInput placeholder="Search payroll" onSearch={(v) => { setSearch(v); setPage(1) }} className="w-56" initialValue={search} />
          <ViewSetting columns={viewColumns} storageKey="wabooks_payroll_view_setting" defaultColumns={DEFAULT_PAYROLL_VIEW_COLUMNS} onApply={setViewColumns} />
          <Button variant="outline" size="sm" onClick={handleExport}><Download className="h-4 w-4 mr-1" /> Excel</Button>
          <Button variant="outline" size="sm" onClick={handlePrint}><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <Button variant="outline" size="sm" disabled title="Bulk Excel upload is not currently in scope"><Upload className="h-4 w-4 mr-1" /> Upload</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => { setEditTarget(null); setIsNewModalOpen(true) }}>
            <Plus className="h-4 w-4 mr-1" /> New
          </Button>
        </div>
      </div>
      <BulkActionBar
        selectedCount={selectedCount}
        setCategorySlot={
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRequestApproval}
              disabled={hasMixedCurrencies}
              className="text-blue-700 hover:text-blue-800 disabled:opacity-50"
            >
              <ClipboardCheck className="h-4 w-4 mr-1" /> Request Approval
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkPaid}
              disabled={selectedEntries.every(e => e.status !== "Approved")}
              className="text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
            >
              <Banknote className="h-4 w-4 mr-1" /> Mark as Paid
            </Button>
            {hasMixedCurrencies && (
              <span className="text-xs text-amber-600 font-medium">
                Mixed currencies — select one currency at a time
              </span>
            )}
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={filtered}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        onRowClick={undefined}
        pageSize={pageSize}
        columnVisibility={columnVisibility}
        sorting={sorting}
        onSortingChange={setSorting}
        getRowClassName={(p) =>
          p.status === "Not Yet Approved" ? "bg-amber-50/60" :
          p.status === "Paid" ? "bg-emerald-50/60" : undefined
        }
      />

      <div className="bg-gray-50 border-t rounded-b-lg px-4 py-3 space-y-1">
        {filteredKHR.length > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Total (KHR) · {filteredKHR.length} payroll(s)</span>
            <span className="font-semibold">R{sumNetKHR.toLocaleString()}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Total (USD) · {filteredUSD.length} payroll(s)</span>
          <span className="font-semibold">
            Net ${sumNetUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })} ·
            Earnings ${sumEarnUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })} ·
            Ded ${sumDedUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      <PaginationBar page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1) }} />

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
          payrollPayload: drawerDefaults.payload,
        } : undefined}
      />
    </div>
  )
}
