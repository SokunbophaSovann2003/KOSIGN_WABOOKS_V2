"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useTranslation } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { ApprovalDrawer } from "@/components/expenses/ApprovalDrawer"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Download, ArrowUpDown, FileText, Paperclip, CheckCircle, X } from "lucide-react"
import { useConfirmStore } from "@/stores/confirmStore"
import { KpiCard } from "@/components/shared/KpiCard"
import { formatKHR, formatUSD } from "@/lib/utils/currency"
import { BulkActionBar } from "@/components/shared/BulkActionBar"
import { mockApprovals, saveApprovals, type Approval } from "@/lib/mockData/approvals.mock"
import { mockBills, saveBills } from "@/lib/mockData/bills.mock"
import { mockReceipts, saveReceipts } from "@/lib/mockData/receipts.mock"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { RowMemoButton } from "@/components/shared/RowMemoButton"
import { cn } from "@/lib/utils"
import { exportApprovalsToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { CashAdvanceRequestDialog } from "@/components/cash-advances/CashAdvanceRequestDialog"
import type { CashAdvanceLedger, CashAdvanceRequest } from "@/types/cashAdvances.types"

const DEFAULT_APPROVAL_VIEW_COLUMNS: ViewColumn[] = [
  { id: "documentType", label: "Document", visible: true },
  { id: "documentNo", label: "Document No.", visible: true },
  { id: "subject", label: "Subject", visible: true },
  { id: "expensesKHR", label: "Expenses(KHR)", visible: true },
  { id: "expensesUSD", label: "Expenses(USD)", visible: true },
  { id: "date", label: "Date", visible: true },
  { id: "scheduledDate", label: "Scheduled Date", visible: true },
  { id: "requestor", label: "Requestor", visible: true },
]

export default function ApprovalsPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const showConfirm = useConfirmStore((s) => s.show)
  const [approvals, setApprovalsRaw] = useState<Approval[]>([])
  useEffect(() => {
    setApprovalsRaw([...mockApprovals])
  }, [])
  const setApprovals = useCallback((updater: React.SetStateAction<Approval[]>) => {
    setApprovalsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Approval[]) => Approval[])(prev) : updater
      mockApprovals.length = 0
      mockApprovals.push(...next)
      saveApprovals()
      return next
    })
  }, [])
  const [search, setSearch] = usePersistedState<string>("wabooks_approvals_filter_search", "")
  const [page, setPage] = usePersistedState<number>("wabooks_approvals_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_approvals_filter_page_size", 15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [memoApproval, setMemoApproval] = useState<Approval | null>(null)
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null)
  const [caRequestDialog, setCaRequestDialog] = useState<{ ledger: CashAdvanceLedger; request: CashAdvanceRequest } | null>(null)
  const [activeKpi, setActiveKpi] = usePersistedState<string>("wabooks_approvals_filter_kpi", "all")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_approvals_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_approvals_filter_date_to", null)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const inDateRange = useCallback((dateStr: string) => {
    if (!dateFrom && !dateTo) return true
    const m = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/)
    if (!m) return true
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
    if (dateFrom) { const f = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate()); if (d < f) return false }
    if (dateTo) { const t = new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate()); if (d > t) return false }
    return true
  }, [dateFrom, dateTo])
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_approvals_filter_sorting", [])
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_approvals_view_setting", DEFAULT_APPROVAL_VIEW_COLUMNS)
  )

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  const allLedgers = useCashAdvancesStore((s) => s.ledgers)

  const caRows = useMemo((): Approval[] => {
    return allLedgers.flatMap((ledger) =>
      (ledger.requests ?? []).map((req): Approval => ({
        id: `ca_req__${ledger.id}__${req.id}`,
        documentType: "Cash Advance",
        documentNo: req.documentNo,
        title: req.subject,
        subject: req.subject,
        expensesKHR: ledger.currency === "KHR" ? req.requestingAmount : 0,
        expensesUSD: ledger.currency === "USD" ? req.requestingAmount : 0,
        date: req.date,
        scheduledDate: req.scheduledDate ?? "",
        requestor: req.requestedBy,
        requestType: "Cash Advance Request",
        requestedDate: req.requestedOn,
        approver: req.approvalHistory?.find((a) => a.action === "Approved")?.by ?? "",
        totalAmountKHR: ledger.currency === "KHR" ? req.requestingAmount : 0,
        totalAmountUSD: ledger.currency === "USD" ? req.requestingAmount : 0,
        status: req.status === "Approved" ? "Completed" : req.status === "Rejected" ? "Rejected" : "Pending",
        description: req.description ?? "",
        lineItems: [],
        attachments: [],
      }))
    )
  }, [allLedgers])

  const dateScoped = useMemo(() => approvals.filter((a) => inDateRange(a.date)), [approvals, inDateRange])

  const kpiTotals = useMemo(() => {
    const acc: Record<string, { count: number; khr: number; usd: number }> = {
      all: { count: 0, khr: 0, usd: 0 },
      Pending: { count: 0, khr: 0, usd: 0 },
      Completed: { count: 0, khr: 0, usd: 0 },
      Rejected: { count: 0, khr: 0, usd: 0 },
    }
    for (const a of dateScoped) {
      const bucket = acc[a.status]
      acc.all.count++
      acc.all.khr += a.expensesKHR
      acc.all.usd += a.expensesUSD
      if (bucket) {
        bucket.count++
        bucket.khr += a.expensesKHR
        bucket.usd += a.expensesUSD
      }
    }
    return acc
  }, [dateScoped])

  const filtered = useMemo(() => {
    const result = activeKpi === "all" ? dateScoped : dateScoped.filter(a => a.status === activeKpi)
    if (!search) return result
    const q = search.toLowerCase()
    return result.filter(a => a.documentNo.toLowerCase().includes(q) || a.subject.toLowerCase().includes(q) || a.requestor.toLowerCase().includes(q))
  }, [dateScoped, activeKpi, search])

  const allFiltered = useMemo(() => {
    const caFiltered = caRows.filter((r) => {
      if (!inDateRange(r.date)) return false
      if (activeKpi !== "all" && r.status !== activeKpi) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.documentNo.toLowerCase().includes(q) && !r.subject.toLowerCase().includes(q) && !r.requestor.toLowerCase().includes(q)) return false
      }
      return true
    })
    return [...filtered, ...caFiltered]
  }, [filtered, caRows, inDateRange, activeKpi, search])

  const totalKHR = allFiltered.reduce((s, a) => s + a.expensesKHR, 0)
  const totalUSD = allFiltered.reduce((s, a) => s + a.expensesUSD, 0)
  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length

  const handleSearch = useCallback((v: string) => { setSearch(v); setPage(1) }, [])
  const handleSave = useCallback((a: Approval) => { setApprovals(prev => [a, ...prev]) }, [])

  const handleExport = useCallback(() => {
    if (filtered.length === 0) {
      toast.error("No approvals to export")
      return
    }
    const to = dateTo ?? new Date()
    const from = dateFrom ?? (() => {
      const d = new Date(to)
      d.setFullYear(d.getFullYear() - 1)
      return d
    })()
    exportApprovalsToExcel(
      filtered,
      `Approvals_${format(new Date(), "ddMMyyyy")}.xlsx`,
      { from, to }
    )
  }, [filtered, dateFrom, dateTo])

  const handleApprove = useCallback(async () => {
    if (selectedCount === 0) return
    const confirmed = await showConfirm(`Would you like to approve ${selectedCount} request(s)?`)
    if (!confirmed) return
    const selectedApprovals = filtered.filter((_, idx) => rowSelection[String(idx)]).filter((a) => !a.id.startsWith("ca_req__"))
    const selectedIds = selectedApprovals.map((a) => a.id)
    setApprovals((prev) =>
      prev.map((a) =>
        selectedIds.includes(a.id) ? { ...a, status: "Completed" } : a
      )
    )
    setRowSelection({})
    toast.success(`${selectedCount} request(s) approved`)
  }, [selectedCount, showConfirm, filtered, rowSelection, setApprovals])

  const handleReject = useCallback(async () => {
    if (selectedCount === 0) return
    const confirmed = await showConfirm(`Would you like to reject ${selectedCount} request(s)?`)
    if (!confirmed) return
    const selectedIds = filtered
      .filter((_, idx) => rowSelection[String(idx)])
      .filter((a) => !a.id.startsWith("ca_req__"))
      .map((a) => a.id)
    setApprovals((prev) =>
      prev.map((a) =>
        selectedIds.includes(a.id) ? { ...a, status: "Rejected" } : a
      )
    )
    setRowSelection({})
    toast.success(`${selectedCount} request(s) rejected`)
  }, [selectedCount, showConfirm, filtered, rowSelection, setApprovals])

  /** Roll back approvalRef on source bills/receipts referenced by these approvals,
   * so the rows return to "yellow / not yet requested for approval". */
  const rollbackSourceDocs = useCallback((approvalsToRollback: Approval[]) => {
    const billIds = new Set<string>()
    const receiptIds = new Set<string>()
    approvalsToRollback.forEach((a) => {
      a.lineItems.forEach((li) => {
        if (li.id.startsWith("bill-")) billIds.add(li.id.slice("bill-".length))
        else if (li.id.startsWith("receipt-")) receiptIds.add(li.id.slice("receipt-".length))
      })
    })
    if (billIds.size > 0) {
      mockBills.forEach((b, i) => {
        if (billIds.has(b.id)) mockBills[i] = { ...b, approvalRef: "" }
      })
      saveBills()
    }
    if (receiptIds.size > 0) {
      mockReceipts.forEach((r, i) => {
        if (receiptIds.has(r.id)) mockReceipts[i] = { ...r, approvalRef: "" }
      })
      saveReceipts()
    }
  }, [])

  const handleDelete = useCallback(async () => {
    if (selectedCount === 0) return
    const confirmed = await showConfirm(`Would you like to delete ${selectedCount} approval(s)?`)
    if (!confirmed) return
    const selectedApprovals = filtered.filter((_, idx) => rowSelection[String(idx)]).filter((a) => !a.id.startsWith("ca_req__"))
    const selectedIds = new Set(selectedApprovals.map((a) => a.id))
    rollbackSourceDocs(selectedApprovals)
    setApprovals((prev) => prev.filter((a) => !selectedIds.has(a.id)))
    setRowSelection({})
    toast.success(`${selectedApprovals.length} approval(s) deleted · source documents rolled back`)
  }, [selectedCount, showConfirm, filtered, rowSelection, rollbackSourceDocs, setApprovals])

  function openNew() {
    setSelectedApproval(null)
    setDrawerOpen(true)
  }

  function openDetail(a: Approval) {
    if (a.id.startsWith("ca_req__")) {
      const [, ledgerId, requestId] = a.id.split("__")
      const ledger = allLedgers.find((l) => l.id === ledgerId)
      const request = ledger?.requests?.find((r) => r.id === requestId)
      if (ledger && request) setCaRequestDialog({ ledger, request })
      return
    }
    router.push(`/board/approval/${encodeURIComponent(a.documentNo)}`)
  }

  const columns: ColumnDef<Approval>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={v => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => {
        if (row.original.id.startsWith("ca_req__")) return null
        return <Checkbox checked={row.getIsSelected()} onCheckedChange={v => row.toggleSelected(!!v)} onClick={e => e.stopPropagation()} />
      },
      enableSorting: false, enableHiding: false, size: 40,
      meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
    },
    { accessorKey: "documentType", header: t("approvals.columns.documentType"), cell: ({ row }) => <span className="text-sm">{row.original.documentType}</span>, meta: { minWidth: "120px" } },
    {
      accessorKey: "documentNo",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("approvals.columns.documentNo")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-mono text-[#0069B9]">{row.original.documentNo}</span>,
      meta: { minWidth: "150px", sticky: "left", stickyOffset: "40px" },
    },
    {
      accessorKey: "subject",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("approvals.columns.subject")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.subject}</span>,
      meta: { minWidth: "150px" },
    },
    {
      accessorKey: "expensesKHR", header: t("approvals.columns.expensesKHR"),
      cell: ({ row }) => <span className={cn("text-sm", row.original.expensesKHR > 0 ? "text-green-600 font-medium" : "text-gray-400")}>{row.original.expensesKHR > 0 ? `R${row.original.expensesKHR.toLocaleString()}` : "0"}</span>,
      meta: { minWidth: "130px" },
    },
    {
      accessorKey: "expensesUSD", header: t("approvals.columns.expensesUSD"),
      cell: ({ row }) => <span className={cn("text-sm", row.original.expensesUSD > 0 ? "text-green-600 font-medium" : "text-gray-400")}>{row.original.expensesUSD > 0 ? `$${row.original.expensesUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "0.00"}</span>,
      meta: { minWidth: "130px" },
    },
    { accessorKey: "date", header: t("approvals.columns.date"), cell: ({ row }) => <span className="text-sm">{row.original.date}</span>, meta: { minWidth: "110px" } },
    { accessorKey: "scheduledDate", header: t("approvals.columns.scheduledDate"), cell: ({ row }) => <span className="text-sm">{row.original.scheduledDate}</span>, meta: { minWidth: "120px" } },
    { accessorKey: "requestor", header: t("approvals.columns.requestor"), cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.requestor}</span>, meta: { minWidth: "150px" } },
    {
      id: "icons",
      cell: ({ row }) => (
        <div className="flex gap-1">
          {row.original.description && <FileText className="h-3.5 w-3.5 text-gray-400" />}
          {row.original.attachments.length > 0 && <Paperclip className="h-3.5 w-3.5 text-gray-400" />}
        </div>
      ),
      enableSorting: false,
      meta: { minWidth: "48px" },
    },
    {
      id: "memo",
      header: "",
      cell: ({ row }) => <RowMemoButton memoKey={`apr-${row.original.id}`} onOpen={() => setMemoApproval(row.original)} />,
      enableSorting: false,
      enableHiding: false,
      meta: { minWidth: "48px" },
    },
    {
      id: "approvedStatus",
      header: "",
      cell: ({ row }) =>
        row.original.status === "Completed" ? (
          <CheckCircle className="h-4 w-4 text-green-500" aria-label="Completed" />
        ) : null,
      enableSorting: false,
      enableHiding: false,
      meta: { minWidth: "32px" },
    },
  ], [t])

  return (
    <div>
      <PageHeader title={t("approvals.title")} description={t("approvals.subtitle")} />

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-4">
        <KpiCard
          label="ALL APPROVALS"
          count={kpiTotals.all.count}
          khr={kpiTotals.all.khr > 0 ? formatKHR(kpiTotals.all.khr) : undefined}
          usd={formatUSD(kpiTotals.all.usd)}
          active={activeKpi === "all"}
          onClick={() => { setActiveKpi("all"); setPage(1) }}
        />
        <KpiCard
          label="PENDING"
          count={kpiTotals.Pending.count}
          variant="warning"
          khr={kpiTotals.Pending.khr > 0 ? formatKHR(kpiTotals.Pending.khr) : undefined}
          usd={formatUSD(kpiTotals.Pending.usd)}
          active={activeKpi === "Pending"}
          onClick={() => { setActiveKpi("Pending"); setPage(1) }}
        />
        <KpiCard
          label="COMPLETED"
          count={kpiTotals.Completed.count}
          variant="success"
          khr={kpiTotals.Completed.khr > 0 ? formatKHR(kpiTotals.Completed.khr) : undefined}
          usd={formatUSD(kpiTotals.Completed.usd)}
          active={activeKpi === "Completed"}
          onClick={() => { setActiveKpi("Completed"); setPage(1) }}
        />
        <KpiCard
          label="REJECTED"
          count={kpiTotals.Rejected.count}
          variant="danger"
          khr={kpiTotals.Rejected.khr > 0 ? formatKHR(kpiTotals.Rejected.khr) : undefined}
          usd={formatUSD(kpiTotals.Rejected.usd)}
          active={activeKpi === "Rejected"}
          onClick={() => { setActiveKpi("Rejected"); setPage(1) }}
        />
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder={t("approvals.search")} onSearch={handleSearch} className="w-56" initialValue={search} />
          <ViewSetting columns={viewColumns} storageKey="wabooks_approvals_view_setting" defaultColumns={DEFAULT_APPROVAL_VIEW_COLUMNS} onApply={setViewColumns} />
          <Button variant="outline" size="sm" onClick={handleExport}><Download className="h-4 w-4 mr-1" /> {t("approvals.excel")}</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> {t("approvals.add")}</Button>
        </div>
      </div>
      <BulkActionBar
        selectedCount={selectedCount}
        setCategorySlot={
          <>
            <Button variant="ghost" size="sm" onClick={handleApprove} className="text-blue-700 hover:text-blue-800">
              <CheckCircle className="h-4 w-4 mr-1" /> {t("approvals.approve")}
            </Button>
            <Button variant="ghost" size="sm" onClick={handleReject} className="text-red-600 hover:text-red-700">
              <X className="h-4 w-4 mr-1" /> {t("approvals.reject")}
            </Button>
          </>
        }
        onDelete={handleDelete}
      />
      <DataTable columns={columns} data={allFiltered} rowSelection={rowSelection} onRowSelectionChange={setRowSelection} onRowClick={openDetail} pageSize={pageSize} columnVisibility={columnVisibility} sorting={sorting} onSortingChange={setSorting} />

      <div className="bg-gray-50 border-t rounded-b-lg px-4 py-3 space-y-1">
        <div className="flex items-center justify-between text-sm"><span className="text-gray-500">{t("common.totalKhr")} {allFiltered.length} {t("approvals.documents")}</span><span className="font-semibold">R{totalKHR.toLocaleString()}</span></div>
        <div className="flex items-center justify-between text-sm"><span className="text-gray-500">{t("common.totalUsd")} {allFiltered.length} {t("approvals.documents")}</span><span className="font-semibold">${totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
      </div>

      <PaginationBar page={page} pageSize={pageSize} totalItems={allFiltered.length} onPageChange={setPage} onPageSizeChange={s => { setPageSize(s); setPage(1) }} />

      <ApprovalDrawer open={drawerOpen} onClose={() => { setDrawerOpen(false); setSelectedApproval(null) }} approval={selectedApproval} onSave={handleSave} />

      <MemoPanel
        open={!!memoApproval}
        onOpenChange={(o) => !o && setMemoApproval(null)}
        contactId={memoApproval ? `apr-${memoApproval.id}` : ""}
      />

      {caRequestDialog && (
        <CashAdvanceRequestDialog
          open={!!caRequestDialog}
          onOpenChange={(o) => !o && setCaRequestDialog(null)}
          ledger={caRequestDialog.ledger}
          existingRequest={caRequestDialog.request}
        />
      )}
    </div>
  )
}
