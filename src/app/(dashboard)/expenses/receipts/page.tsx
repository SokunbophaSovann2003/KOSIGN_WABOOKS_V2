"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { KpiCard, MergedKpiCard } from "@/components/shared/KpiCard"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { DEFAULT_FILTER_RANGE } from "@/lib/utils/dateRange"
import { NewReceiptModal } from "@/components/expenses/NewReceiptModal"
import { ReceiptDetailModal } from "@/components/expenses/ReceiptDetailModal"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { FileSpreadsheet, Printer, Eye, EyeOff, ArrowUpDown, ClipboardCheck, Copy, Download } from "lucide-react"
import { mockReceipts, saveReceipts, type Receipt } from "@/lib/mockData/receipts.mock"
import { ApprovalDrawer, type ApprovalSourceLineItem } from "@/components/expenses/ApprovalDrawer"
import { mockApprovals, saveApprovals, type Approval } from "@/lib/mockData/approvals.mock"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { RowMemoButton } from "@/components/shared/RowMemoButton"
import { toast } from "@/lib/ui/app-toast"
import { exportReceiptsToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { formatKHR, formatUSD } from "@/lib/utils/currency"

const DEFAULT_RECEIPT_VIEW_COLUMNS: ViewColumn[] = [
  { id: "receiptNo", label: "Receipt No.", visible: true },
  { id: "date", label: "Date", visible: true },
  { id: "name", label: "Name", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "amount", label: "Amount", visible: true },
  { id: "taxAmount", label: "VAT", visible: true },
  { id: "amountKHR", label: "Amount(KHR)", visible: true },
  { id: "paymentMethod", label: "Payment method", visible: true },
  { id: "purposeAccount", label: "Purpose/Account", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "requestedBy", label: "User", visible: true },
  { id: "approvalRef", label: "Approval Ref.", visible: true },
  { id: "status", label: "Status", visible: false },
]

const CASH_ADVANCE_PAYMENT_METHODS = new Set(["Cash (Advances)"])

function isCashAdvancePayment(paymentMethod?: string): boolean {
  if (!paymentMethod) return false
  return CASH_ADVANCE_PAYMENT_METHODS.has(paymentMethod)
}

export default function ReceiptsPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const [receipts, setReceiptsRaw] = useState<Receipt[]>([])
  useEffect(() => {
    setReceiptsRaw([...mockReceipts])
  }, [])
  const setReceipts = useCallback((updater: React.SetStateAction<Receipt[]>) => {
    setReceiptsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Receipt[]) => Receipt[])(prev) : updater
      mockReceipts.length = 0
      mockReceipts.push(...next)
      saveReceipts()
      return next
    })
  }, [])
  const [search, setSearch] = usePersistedState<string>("wabooks_receipts_filter_search", "")
  const [page, setPage] = usePersistedState<number>("wabooks_receipts_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_receipts_filter_page_size", 15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [activeKpi, setActiveKpi] = usePersistedState<string>("wabooks_receipts_filter_kpi", "all")
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Receipt | null>(null)
  const [formMode, setFormMode] = useState<"create" | "edit" | "copy">("create")
  const [showKpiCards, setShowKpiCards] = useState(true)
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null)
  const [memoReceipt, setMemoReceipt] = useState<Receipt | null>(null)
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_receipts_filter_date_from", DEFAULT_FILTER_RANGE.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_receipts_filter_date_to", DEFAULT_FILTER_RANGE.toIso)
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
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_receipts_filter_sorting", [])
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_receipts_view_setting", DEFAULT_RECEIPT_VIEW_COLUMNS)
  )
  const viewColumnLabelKey: Record<string, string> = {
    receiptNo: "receipts.columns.receiptNo",
    date: "receipts.columns.date",
    name: "receipts.columns.name",
    currency: "receipts.columns.currency",
    amount: "receipts.columns.amount",
    taxAmount: "receipts.columns.taxAmount",
    amountKHR: "receipts.columns.amountKHR",
    paymentMethod: "receipts.columns.paymentMethod",
    purposeAccount: "receipts.columns.purposeAccount",
    description: "receipts.columns.description",
    requestedBy: "receipts.columns.requestedBy",
    approvalRef: "receipts.columns.approvalRef",
    status: "receipts.columns.status",
  }
  const localizedViewColumns = useMemo(
    () => viewColumns.map((col) => ({ ...col, label: viewColumnLabelKey[col.id] ? t(viewColumnLabelKey[col.id] as TranslationKey) : col.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewColumns, t]
  )
  const [approvalDrawerOpen, setApprovalDrawerOpen] = useState(false)
  const [approvalDrawerSourceReceipts, setApprovalDrawerSourceReceipts] = useState<Receipt[]>([])
  const [previewReceipt, setPreviewReceipt] = useState<Receipt | null>(null)

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  const dateScoped = useMemo(() => receipts.filter((r) => inDateRange(r.date)), [receipts, inDateRange])
  const filtered = useMemo(() => {
    let result = [...dateScoped]
    if (activeKpi === "Approved") result = result.filter(r => r.status === "Approved")
    else if (activeKpi === "Not Yet Approved") result = result.filter(r => r.status === "Not Yet Approved")
    if (search) { const q = search.toLowerCase(); result = result.filter(r => r.receiptNo.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.purposeAccount.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)) }
    return result
  }, [dateScoped, activeKpi, search])

  const allCount = dateScoped.length
  const approvedCount = dateScoped.filter(r => r.status === "Approved").length
  const notApprovedCount = dateScoped.filter(r => r.status === "Not Yet Approved").length
  const totalUSD = dateScoped.filter(r => r.currency === "USD").reduce((s, r) => s + r.amount, 0)
  const totalKHR = dateScoped.reduce((s, r) => s + (r.amountKHR ?? 0), 0)
  const approvedUSD = dateScoped.filter(r => r.status === "Approved" && r.currency === "USD").reduce((s, r) => s + r.amount, 0)
  const approvedKHR = dateScoped.filter(r => r.status === "Approved").reduce((s, r) => s + (r.amountKHR ?? 0), 0)
  const notApprovedUSD = dateScoped.filter(r => r.status === "Not Yet Approved" && r.currency === "USD").reduce((s, r) => s + r.amount, 0)
  const notApprovedKHR = dateScoped.filter(r => r.status === "Not Yet Approved").reduce((s, r) => s + (r.amountKHR ?? 0), 0)

  const filteredUSD = filtered.filter(r => r.currency === "USD")
  const filteredKHR = filtered.filter(r => r.currency === "KHR")
  const sumUSD = filteredUSD.reduce((s, r) => s + r.amount, 0)
  const sumKHR = filteredKHR.reduce((s, r) => s + r.amount, 0)

  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length
  const selectedReceipts = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]),
    [filtered, rowSelection]
  )
  const handleSearch = useCallback((v: string) => { setSearch(v); setPage(1) }, [])
  const handleSave = useCallback((r: Receipt) => {
    setReceipts(prev => {
      const idx = prev.findIndex(x => x.id === r.id)
      if (idx >= 0) { const next = [...prev]; next[idx] = r; return next }
      return [r, ...prev]
    })
    setIsNewModalOpen(false)
    setEditTarget(null)
  }, [])
  const handleDelete = useCallback((id: string) => {
    setReceipts(prev => prev.filter(r => r.id !== id))
    setSelectedReceipt(null)
    toast.success(t("receipts.deletedToast"))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const handleEdit = useCallback((id: string) => {
    const r = receipts.find(x => x.id === id)
    if (!r) return
    setFormMode("edit")
    setEditTarget(r)
    setSelectedReceipt(null)
    setIsNewModalOpen(true)
  }, [receipts])

  const eligibleForApproval = useMemo(
    () => selectedReceipts.length > 0 && selectedReceipts.every((r) => !r.approvalRef),
    [selectedReceipts]
  )

  const handleRequestApproval = useCallback(() => {
    if (!eligibleForApproval) return
    setApprovalDrawerSourceReceipts(selectedReceipts)
    setApprovalDrawerOpen(true)
  }, [eligibleForApproval, selectedReceipts])

  const handleApprovalSave = useCallback((approval: Approval) => {
    mockApprovals.unshift(approval)
    saveApprovals()
    const keptIds = new Set(
      approval.lineItems
        .map((li) => (li.id.startsWith("receipt-") ? li.id.slice("receipt-".length) : null))
        .filter((id): id is string => !!id)
    )
    setReceipts((prev) => prev.map((r) =>
      keptIds.has(r.id) ? { ...r, approvalRef: approval.documentNo } : r
    ))
    setRowSelection({})
    setApprovalDrawerSourceReceipts([])
  }, [])

  const approvalSourceLineItems: ApprovalSourceLineItem[] = useMemo(
    () => approvalDrawerSourceReceipts.map((r) => ({
      id: `receipt-${r.id}`,
      sourceLabel: r.receiptNo,
      contact: r.name,
      currency: r.currency,
      amount: r.amount,
    })),
    [approvalDrawerSourceReceipts]
  )

  const exportPeriod = useMemo(() => {
    const to = dateTo ?? new Date()
    const from = dateFrom ?? (() => {
      const d = new Date(to)
      d.setFullYear(d.getFullYear() - 1)
      return d
    })()
    return { from, to }
  }, [dateFrom, dateTo])

  const handleDownloadSelected = useCallback(() => {
    if (selectedReceipts.length === 0) return
    const fileName = `Receipts_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportReceiptsToExcel(selectedReceipts, fileName, exportPeriod)
  }, [selectedReceipts, exportPeriod])

  const handleCopySelected = useCallback(() => {
    if (selectedReceipts.length === 0) return
    const original = selectedReceipts[0]
    setRowSelection({})
    setFormMode("copy")
    setEditTarget(original)
    setIsNewModalOpen(true)
  }, [selectedReceipts])

  const handleExport = useCallback(() => {
    if (filtered.length === 0) {
      toast.error(t("receipts.noReceiptsToExport"))
      return
    }
    const fileName = `Receipts_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportReceiptsToExcel(filtered, fileName, exportPeriod)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, exportPeriod])

  const handlePrint = useCallback(() => {
    printTable("Receipts")
  }, [])

  const columns: ColumnDef<Receipt>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={v => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={v => row.toggleSelected(!!v)} onClick={e => e.stopPropagation()} />,
      enableSorting: false, enableHiding: false, size: 40,
      meta: { minWidth: "40px" },
    },
    {
      accessorKey: "receiptNo",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("receipts.columns.receiptNo")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-mono text-[#0069B9]">{row.original.receiptNo}</span>,
      meta: { minWidth: "150px" },
    },
    { accessorKey: "date", header: t("receipts.columns.date"), cell: ({ row }) => <span className="text-sm">{row.original.date}</span>, meta: { minWidth: "110px" } },
    {
      accessorKey: "name",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("receipts.columns.name")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span>,
      meta: { minWidth: "160px" },
    },
    { accessorKey: "currency", header: t("receipts.columns.currency"), cell: ({ row }) => <span className="text-sm">{row.original.currency}</span>, meta: { minWidth: "90px" } },
    {
      accessorKey: "amount", header: t("receipts.columns.amount"),
      cell: ({ row }) => {
        const cur = row.original.currency === "USD" ? "$" : "R"
        const dec = row.original.currency === "USD" ? 2 : 0
        return <span className="text-sm font-medium">{cur}{row.original.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
      },
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "taxAmount", header: t("receipts.columns.taxAmount"),
      cell: ({ row }) => <span className="text-sm">${row.original.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>,
      meta: { minWidth: "90px" },
    },
    { accessorKey: "amountKHR", header: t("receipts.columns.amountKHR"), cell: ({ row }) => <span className="text-sm">R{row.original.amountKHR.toLocaleString()}</span>, meta: { minWidth: "130px" } },
    { accessorKey: "paymentMethod", header: t("receipts.columns.paymentMethod"), cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.paymentMethod}</span>, meta: { minWidth: "130px" } },
    { accessorKey: "purposeAccount", header: t("receipts.columns.purposeAccount"), cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.purposeAccount}</span>, meta: { minWidth: "150px" } },
    { accessorKey: "description", header: t("receipts.columns.description"), cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.description || "—"}</span>, meta: { minWidth: "200px" } },
    { accessorKey: "requestedBy", header: t("receipts.columns.requestedBy"), cell: ({ row }) => <span className="text-sm text-gray-700">{row.original.requestedBy || "—"}</span>, meta: { minWidth: "120px" } },
    {
      id: "approvalRef",
      header: t("receipts.columns.approvalRef"),
      cell: ({ row }) => <span className="text-sm font-mono text-gray-500">{row.original.approvalRef || "—"}</span>,
      enableSorting: false,
      meta: { minWidth: "140px" },
    },
    {
      accessorKey: "status",
      header: t("receipts.columns.status"),
      cell: ({ row }) => {
        const isApproved = row.original.status === "Approved"
        return (
          <span
            className={
              isApproved
                ? "text-green-600 text-xs font-medium"
                : "text-amber-600 text-xs font-medium"
            }
          >
            {isApproved ? t("receipts.approvedBadge") : t("receipts.notYetApprovedBadge")}
          </span>
        )
      },
      meta: { minWidth: "140px" },
    },
    {
      id: "memo",
      header: "",
      cell: ({ row }) => <RowMemoButton memoKey={`rcpt-${row.original.id}`} onOpen={() => setMemoReceipt(row.original)} />,
      enableSorting: false,
      enableHiding: false,
      meta: { minWidth: "48px" },
    },
  ], [t])

  return (
    <div>
      <PageHeader
        title={t("receipts.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowKpiCards(v => !v)} className="border-[#0069B9] hover:bg-[#0069B9]/5">
              {t("receipts.dashboard")} {showKpiCards ? <Eye className="h-4 w-4 ml-1" /> : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting columns={localizedViewColumns} storageKey="wabooks_receipts_view_setting" defaultColumns={DEFAULT_RECEIPT_VIEW_COLUMNS} onApply={setViewColumns} />
            <Button variant="ghost" size="icon" onClick={handleExport} title="Excel" className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title={t("receipts.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button variant="outline" size="sm" onClick={() => router.push("/expenses/receipts/upload")} className="w-24 border-[#0069B9] hover:bg-[#0069B9]/5">
              {t("receipts.upload")}
            </Button>
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => { setFormMode("create"); setEditTarget(null); setIsNewModalOpen(true) }}>
              {t("receipts.new")}
            </Button>
          </>
        }
      />

      {showKpiCards && <div className="flex flex-wrap gap-4 mb-4">
        <div className="w-[274px]">
          <KpiCard
            label={t("receipts.allReceipts")}
            count={allCount}
            variant="info"
            khr={`R${totalKHR.toLocaleString()}`}
            usd={`$${totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            active={activeKpi === "all"}
            onClick={() => { setActiveKpi("all"); setPage(1) }}
          />
        </div>
        <div className="w-[548px]">
          <MergedKpiCard
            left={{
              label: t("receipts.notYetApproved"),
              count: notApprovedCount,
              variant: "warning",
              khr: `R${notApprovedKHR.toLocaleString()}`,
              usd: `$${notApprovedUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
              active: activeKpi === "Not Yet Approved",
              onClick: () => { setActiveKpi("Not Yet Approved"); setPage(1) },
            }}
            right={{
              label: t("receipts.approved"),
              count: approvedCount,
              variant: "success",
              khr: `R${approvedKHR.toLocaleString()}`,
              usd: `$${approvedUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
              active: activeKpi === "Approved",
              onClick: () => { setActiveKpi("Approved"); setPage(1) },
            }}
          />
        </div>
      </div>}

      {/* Filter + Bulk Actions — single row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={selectedCount !== 1} onClick={handleCopySelected} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            <Copy className="h-3.5 w-3.5 mr-1.5" /> {t("receipts.copy")}
          </Button>
          <Button variant="outline" size="sm" disabled={!eligibleForApproval} onClick={handleRequestApproval} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            <ClipboardCheck className="h-3.5 w-3.5 mr-1.5" /> {t("receipts.requestApproval")}
          </Button>
          <Button variant="outline" size="sm" disabled={selectedCount === 0} onClick={handleDownloadSelected} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            <Download className="h-3.5 w-3.5 mr-1.5" /> {t("receipts.download")}
          </Button>
          {selectedCount > 0 && (
            <span className="text-[15px] font-bold text-gray-800">{selectedCount} {t("common.selected")}</span>
          )}
          <div className="h-5 w-px bg-gray-200" />
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <SearchInput placeholder={t("receipts.search")} onSearch={handleSearch} className="w-64" initialValue={search} />
      </div>
      <DataTable
        columns={columns} data={filtered} rowSelection={rowSelection} onRowSelectionChange={setRowSelection} onRowClick={row => setSelectedReceipt(row)} pageSize={pageSize} columnVisibility={columnVisibility} sorting={sorting} onSortingChange={setSorting} getRowClassName={(r) => !r.approvalRef ? "bg-amber-50/60" : undefined}
        emptyState={
          <div className="leading-relaxed">
            {t("receipts.emptyTitle")}
            <br />
            {t("receipts.emptyHintBefore")}<span className="text-[#0069B9]">{t("receipts.new")}</span>{t("receipts.emptyHintAfter")}
          </div>
        }
        footerData={{
          firstAmountColId: "amount",
          labelColId: "date",
          countColId: "name",
          amountAlign: "left",
            labelSticky: false,
            stickyBottom: true,
            bottomOffset: 56,
          khr: { count: filteredKHR.length, cells: [{ colId: "amount", value: formatKHR(sumKHR) }, { colId: "amountKHR", value: formatKHR(sumKHR) }] },
          usd: { count: filteredUSD.length, cells: [{ colId: "amount", value: formatUSD(sumUSD) }] },
        }}
      />

      <V1Pagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={s => { setPageSize(s); setPage(1) }} />

      <NewReceiptModal open={isNewModalOpen} onOpenChange={(o) => { setIsNewModalOpen(o); if (!o) { setEditTarget(null); setFormMode("create") } }} onSave={handleSave} editTarget={editTarget} mode={formMode} />
      {selectedReceipt && <ReceiptDetailModal open={!!selectedReceipt} onOpenChange={open => !open && setSelectedReceipt(null)} receipt={selectedReceipt} onDelete={handleDelete} onEdit={handleEdit} />}

      <MemoPanel
        open={!!memoReceipt}
        onOpenChange={(o) => !o && setMemoReceipt(null)}
        contactId={memoReceipt ? `rcpt-${memoReceipt.id}` : ""}
      />

      <ApprovalDrawer
        open={approvalDrawerOpen}
        onClose={() => { setApprovalDrawerOpen(false); setApprovalDrawerSourceReceipts([]) }}
        onSave={handleApprovalSave}
        defaults={{
          requestType: "Expense approval",
          lockRequestType: true,
          documentTypeOverride: "Expense Approval",
          sourceLineItems: approvalSourceLineItems,
          onSourceLinkClick: (lineItemId) => {
            const rid = lineItemId.startsWith("receipt-") ? lineItemId.slice("receipt-".length) : lineItemId
            const r = approvalDrawerSourceReceipts.find((x) => x.id === rid) ?? receipts.find((x) => x.id === rid)
            if (r) setPreviewReceipt(r)
          },
        }}
      />

      {previewReceipt && (
        <ReceiptDetailModal
          open={!!previewReceipt}
          onOpenChange={(o) => !o && setPreviewReceipt(null)}
          receipt={previewReceipt}
          previewOnly
        />
      )}
    </div>
  )
}
