"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useTranslation } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { KpiCard, MergedKpiCard } from "@/components/shared/KpiCard"
import { SearchInput } from "@/components/shared/SearchInput"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { NewBillModal } from "@/components/purchases/NewBillModal"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { ApprovalDrawer, type ApprovalSourceLineItem } from "@/components/expenses/ApprovalDrawer"
import { mockApprovals, saveApprovals, type Approval } from "@/lib/mockData/approvals.mock"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { UploadModal } from "@/components/ui/upload-modal"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { Plus, Printer, Eye, EyeOff, ArrowUpDown, Copy, MoreHorizontal, Pencil, Trash2, ClipboardCheck, FileSpreadsheet } from "lucide-react"
import { BulkActionBar } from "@/components/shared/BulkActionBar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { mockBills, saveBills, type Bill } from "@/lib/mockData/bills.mock"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { RowMemoButton } from "@/components/shared/RowMemoButton"
import { cn } from "@/lib/utils"

const DEFAULT_BILL_VIEW_COLUMNS: ViewColumn[] = [
  { id: "type", label: "Type", visible: true },
  { id: "billNo", label: "Document No.", visible: true },
  { id: "date", label: "Date", visible: true },
  { id: "name", label: "Name", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "total", label: "Amount", visible: true },
  { id: "vat", label: "VAT", visible: true },
  { id: "purposeAccount", label: "Purpose/Account", visible: true },
  { id: "totalKHR", label: "Amount (KHR)", visible: true },
  { id: "user", label: "User", visible: true },
  { id: "status", label: "Status", visible: true },
  { id: "approvalRef", label: "Approval Ref.", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "paymentMethod", label: "Payment method", visible: true },
  { id: "debitDate", label: "Debit Date", visible: true },
  { id: "author", label: "Author", visible: true },
  { id: "lastModifiedDate", label: "Last modified date", visible: true },
  { id: "lastModifiedBy", label: "Last modified by", visible: true },
]
import { toast } from "sonner"
import { exportBillsToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"

const statusColors: Record<string, string> = {
  Open: "text-blue-700",
  Paid: "text-green-700",
  Overdue: "text-red-700",
  Pending: "text-yellow-700",
}

export default function BillPage() {
  const { t } = useTranslation()
  const [bills, setBillsRaw] = useState<Bill[]>([])
  useEffect(() => {
    // Auto-transition Open bills to Overdue when today > dueDate
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    let changed = false
    for (const bill of mockBills) {
      if (bill.status !== "Open") continue
      const m = bill.dueDate?.match(/^(\d{2})-(\d{2})-(\d{4})$/)
      if (!m) continue
      const due = new Date(+m[3], +m[2] - 1, +m[1])
      if (due < today) { bill.status = "Overdue"; changed = true }
    }
    if (changed) saveBills()
    setBillsRaw([...mockBills])
  }, [])
  useEffect(() => {
    const raw = sessionStorage.getItem("wabooks_convert_to_bill")
    if (!raw) return
    sessionStorage.removeItem("wabooks_convert_to_bill")
    try {
      const draft = JSON.parse(raw) as Bill
      setEditTarget(draft)
      setFormMode("copy")
      setIsNewModalOpen(true)
    } catch {}
  }, [])
  const setBills = useCallback((updater: React.SetStateAction<Bill[]>) => {
    setBillsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Bill[]) => Bill[])(prev) : updater
      mockBills.length = 0
      mockBills.push(...next)
      saveBills()
      return next
    })
  }, [])
  const [memoBill, setMemoBill] = useState<Bill | null>(null)
  const [search, setSearch] = usePersistedState<string>("wabooks_bill_filter_search", "")
  const [page, setPage] = usePersistedState<number>("wabooks_bill_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_bill_filter_page_size", 15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [activeKpi, setActiveKpi] = usePersistedState<string>("wabooks_bill_filter_kpi", "all")
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Bill | null>(null)
  const [formMode, setFormMode] = useState<"create" | "edit" | "copy">("create")
  const [showUpload, setShowUpload] = useState(false)
  const [showDashboard, setShowDashboard] = usePersistedState<boolean>("wabooks_bill_show_dashboard", true)
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null)
  const defaultDateRange = useMemo(() => {
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - 30)
    return { fromIso: from.toISOString(), toIso: to.toISOString() }
  }, [])
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_bill_filter_date_from", defaultDateRange.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_bill_filter_date_to", defaultDateRange.toIso)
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
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_bill_filter_sorting", [])
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_bill_view_setting", DEFAULT_BILL_VIEW_COLUMNS)
  )
  const [approvalDrawerOpen, setApprovalDrawerOpen] = useState(false)
  const [approvalDrawerSourceBills, setApprovalDrawerSourceBills] = useState<Bill[]>([])
  const [previewBill, setPreviewBill] = useState<Bill | null>(null)

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  const dateScoped = useMemo(() => bills.filter((b) => inDateRange(b.date)), [bills, inDateRange])
  const filtered = useMemo(() => {
    let result = [...dateScoped]
    if (activeKpi !== "all") result = result.filter(b => b.status === activeKpi)
    if (search) { const q = search.toLowerCase(); result = result.filter(b => b.name.toLowerCase().includes(q) || b.billNo.toLowerCase().includes(q)) }
    return result
  }, [dateScoped, activeKpi, search])

  const allCount = dateScoped.length
  const openCount = dateScoped.filter(b => b.status === "Open").length
  const overdueCount = dateScoped.filter(b => b.status === "Overdue").length
  const paidCount = dateScoped.filter(b => b.status === "Paid").length
  const totalUSD = dateScoped.filter(b => b.currency === "USD").reduce((s, b) => s + b.total, 0)
  const totalKHR = dateScoped.reduce((s, b) => s + (b.totalKHR ?? 0), 0)
  // Per-status currency totals for KPI cards (V1 parity)
  const sumByUSD = (status: string) =>
    dateScoped.filter(b => b.status === status && b.currency === "USD").reduce((s, b) => s + b.total, 0)
  const sumByKHR = (status: string) =>
    dateScoped.filter(b => b.status === status).reduce((s, b) => s + (b.totalKHR ?? 0), 0)
  const openUSD = sumByUSD("Open"), openKHR = sumByKHR("Open")
  const overdueUSD = sumByUSD("Overdue"), overdueKHR = sumByKHR("Overdue")
  const paidUSD = sumByUSD("Paid"), paidKHR = sumByKHR("Paid")
  const fmtUSD = (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
  const fmtKHR = (v: number) => `R${v.toLocaleString()}`

  const rangeDays = useMemo(() => {
    const to = dateTo ?? new Date()
    const from = dateFrom ?? (() => { const d = new Date(to); d.setDate(d.getDate() - 30); return d })()
    const ms = to.getTime() - from.getTime()
    return Math.max(1, Math.round(ms / 86_400_000))
  }, [dateFrom, dateTo])

  const filteredUSD = filtered.filter(b => b.currency === "USD")
  const filteredKHR = filtered.filter(b => b.currency === "KHR")
  const sumUSD = filteredUSD.reduce((s, b) => s + b.total, 0)
  const sumKHR = filteredKHR.reduce((s, b) => s + b.total, 0)

  const handleSearch = useCallback((v: string) => { setSearch(v); setPage(1) }, [])
  const handleSave = useCallback((bill: Bill) => {
    setBills(prev => {
      const idx = prev.findIndex(x => x.id === bill.id)
      if (idx >= 0) { const next = [...prev]; next[idx] = bill; return next }
      return [bill, ...prev]
    })
    setIsNewModalOpen(false)
    setEditTarget(null)
  }, [])
  const handleDelete = useCallback((id: string) => {
    setBills(prev => prev.filter(b => b.id !== id))
    setSelectedBill(null)
    toast.success("Bill deleted")
  }, [bills])
  const handleEdit = useCallback((id: string) => {
    const bill = bills.find(b => b.id === id)
    if (!bill) return
    setFormMode("edit")
    setEditTarget(bill)
    setSelectedBill(null)
    setIsNewModalOpen(true)
  }, [bills])

  const selectedBills = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]),
    [filtered, rowSelection]
  )
  const copyBill = useCallback((original: Bill) => {
    setFormMode("copy")
    setEditTarget(original)
    setSelectedBill(null)
    setIsNewModalOpen(true)
  }, [])

  const handleCopyBills = useCallback(() => {
    if (selectedBills.length === 0) return
    const original = selectedBills[0]
    setRowSelection({})
    copyBill(original)
  }, [selectedBills, copyBill])

  const eligibleForApproval = useMemo(
    () => selectedBills.length > 0,
    [selectedBills]
  )

  const handleRequestApproval = useCallback(() => {
    if (!eligibleForApproval) return
    setApprovalDrawerSourceBills(selectedBills)
    setApprovalDrawerOpen(true)
  }, [eligibleForApproval, selectedBills])

  const handleApprovalSave = useCallback((approval: Approval) => {
    mockApprovals.unshift(approval)
    saveApprovals()
    // Only stamp approvalRef on bills that survived in the form's line items
    // (line item id format: "bill-{billId}"). A user can delete a card to exclude its bill.
    const keptBillIds = new Set(
      approval.lineItems
        .map((li) => (li.id.startsWith("bill-") ? li.id.slice("bill-".length) : null))
        .filter((id): id is string => !!id)
    )
    setBills((prev) => prev.map((b) =>
      keptBillIds.has(b.id) ? { ...b, approvalRef: approval.documentNo } : b
    ))
    setRowSelection({})
    setApprovalDrawerSourceBills([])
  }, [setBills])

  const approvalSourceLineItems: ApprovalSourceLineItem[] = useMemo(
    () => approvalDrawerSourceBills.map((b) => ({
      id: `bill-${b.id}`,
      sourceLabel: b.billNo,
      contact: b.name,
      currency: b.currency,
      amount: b.total,
    })),
    [approvalDrawerSourceBills]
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

  const handleExport = useCallback(() => {
    if (filtered.length === 0) {
      toast.error("No bills to export")
      return
    }
    const fileName = `Bill_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportBillsToExcel(filtered, fileName, exportPeriod)
  }, [filtered, exportPeriod])

  const handleDownloadSelected = useCallback(() => {
    if (selectedBills.length === 0) return
    const fileName = `Bill_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportBillsToExcel(selectedBills, fileName, exportPeriod)
  }, [selectedBills, exportPeriod])

  const handlePrint = useCallback(() => {
    printTable("Bill")
  }, [])

  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length

  const columns: ColumnDef<Bill>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={v => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={v => row.toggleSelected(!!v)} onClick={e => e.stopPropagation()} />,
      enableSorting: false, enableHiding: false, size: 40,
      meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
    },
    {
      id: "type",
      header: "Type",
      cell: () => <span className="text-sm">Bill</span>,
      meta: { minWidth: "100px" },
    },
    {
      accessorKey: "billNo",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("bill.columns.billNo")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-mono font-medium text-[#0069B9]">{row.original.billNo}</span>,
      meta: { minWidth: "160px", sticky: "left", stickyOffset: "40px" },
    },
    { accessorKey: "date", header: t("bill.columns.date"), cell: ({ row }) => <span className="text-sm">{row.original.date}</span>, meta: { minWidth: "110px" } },
    {
      accessorKey: "name",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("bill.columns.name")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span>,
      meta: { minWidth: "160px" },
    },
    { accessorKey: "currency", header: t("bill.columns.currency"), cell: ({ row }) => <span className="text-sm">{row.original.currency}</span>, meta: { minWidth: "90px" } },
    {
      accessorKey: "total", header: t("bill.columns.total"),
      cell: ({ row }) => {
        const cur = row.original.currency === "USD" ? "$" : "R"
        const dec = row.original.currency === "USD" ? 2 : 0
        return <span className="text-sm font-medium">{cur}{row.original.total.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
      },
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "vat", header: t("bill.columns.vat"),
      cell: ({ row }) => {
        const cur = row.original.currency === "USD" ? "$" : "R"
        const dec = row.original.currency === "USD" ? 2 : 0
        return <span className="text-sm">{cur}{row.original.vat.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
      },
      meta: { minWidth: "90px" },
    },
    { accessorKey: "purposeAccount", header: t("bill.columns.purposeAccount"), cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.purposeAccount || "\u2014"}</span>, meta: { minWidth: "150px" } },
    {
      accessorKey: "totalKHR", header: t("bill.columns.totalKHR"),
      cell: ({ row }) => <span className="text-sm">R{row.original.totalKHR.toLocaleString()}</span>,
      meta: { minWidth: "130px" },
    },
    { accessorKey: "user", header: t("bill.columns.user"), cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.user}</span>, meta: { minWidth: "110px" } },
    {
      accessorKey: "status", header: t("bill.columns.status"),
      cell: ({ row }) => {
        const statusKeyMap: Record<string, Parameters<typeof t>[0]> = {
          "Open": "bill.status.open",
          "Paid": "bill.status.paid",
          "Overdue": "bill.status.overdue",
          "Pending": "bill.status.pending",
        }
        const key = statusKeyMap[row.original.status]
        return <span className={cn("text-sm font-medium", statusColors[row.original.status])}>{key ? t(key) : row.original.status}</span>
      },
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "approvalRef",
      header: "Approval Ref.",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.approvalRef || "\u2014"}</span>,
      meta: { minWidth: "140px" },
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.description || "\u2014"}</span>,
      meta: { minWidth: "200px" },
    },
    {
      id: "paymentMethod",
      header: "Payment method",
      cell: ({ row }) => {
        const m = row.original.payments?.[0]?.method ?? row.original.paymentTerms
        return <span className="text-sm text-gray-500">{m || "\u2014"}</span>
      },
      meta: { minWidth: "140px" },
    },
    {
      id: "debitDate",
      header: "Debit Date",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.payments?.[0]?.date || "\u2014"}</span>,
      meta: { minWidth: "120px" },
    },
    {
      id: "author",
      header: "Author",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.user || "\u2014"}</span>,
      meta: { minWidth: "120px" },
    },
    {
      id: "lastModifiedDate",
      header: "Last modified date",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.lastModifiedDate || "\u2014"}</span>,
      meta: { minWidth: "140px" },
    },
    {
      id: "lastModifiedBy",
      header: "Last modified by",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.lastModifiedBy || "\u2014"}</span>,
      meta: { minWidth: "140px" },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <RowMemoButton memoKey={`bill-${row.original.id}`} onOpen={() => setMemoBill(row.original)} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-8"
                onClick={(e) => e.stopPropagation()}
                aria-label="More"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEdit(row.original.id) }}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); copyBill(row.original) }}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600"
                onClick={(e) => { e.stopPropagation(); handleDelete(row.original.id) }}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
      meta: { minWidth: "88px", sticky: "right", stickyOffset: "0px" },
    },
  ], [t, handleEdit, handleDelete, copyBill])

  return (
    <div className="bg-white -m-6 p-6 h-[calc(100vh-48px)] flex flex-col">
      <PageHeader
        title={t("bill.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDashboard((s) => !s)}
              className="text-[#0069B9] border-[#0069B9] hover:bg-[#0069B9]/5 hover:text-[#0069B9]"
            >
              {t("bill.dashboard")}{" "}
              {showDashboard ? <Eye className="h-4 w-4 ml-1" /> : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting
              columns={viewColumns}
              storageKey="wabooks_bill_view_setting"
              defaultColumns={DEFAULT_BILL_VIEW_COLUMNS}
              onApply={setViewColumns}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleExport}
              title={t("bill.excel")}
              aria-label={t("bill.excel")}
              className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10"
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrint}
              title={t("bill.print")}
              aria-label={t("bill.print")}
              className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent"
            >
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowUpload(true)}
              className="w-24 text-[#0069B9] border-[#0069B9] hover:bg-[#0069B9]/5 hover:text-[#0069B9]"
            >
              {t("bill.upload")}
            </Button>
            <Button
              size="sm"
              className="w-24 bg-[#0069B9] hover:bg-[#0057A0]"
              onClick={() => { setFormMode("create"); setEditTarget(null); setIsNewModalOpen(true) }}
            >
              <Plus className="h-4 w-4 mr-1" /> {t("bill.new")}
            </Button>
          </>
        }
      />

      {showDashboard && (
        <div className="flex flex-wrap gap-4 mb-4">
          <div className="w-[274px]">
            <KpiCard
              label={t("bill.allBills")}
              count={allCount}
              variant="info"
              period={`Last ${rangeDays} Days`}
              khr={fmtKHR(totalKHR)}
              usd={fmtUSD(totalUSD)}
              active={activeKpi === "all"}
              onClick={() => { setActiveKpi("all"); setPage(1) }}
            />
          </div>
          <div className="w-[548px]">
            <MergedKpiCard
              left={{
                label: t("bill.openBills"),
                count: openCount,
                period: `Unpaid Last ${rangeDays} Days`,
                khr: fmtKHR(openKHR),
                usd: fmtUSD(openUSD),
                active: activeKpi === "Open",
                onClick: () => { setActiveKpi("Open"); setPage(1) },
              }}
              right={{
                label: t("bill.overdueBills"),
                count: overdueCount,
                variant: "danger",
                period: `Unpaid Last ${rangeDays} Days`,
                khr: fmtKHR(overdueKHR),
                usd: fmtUSD(overdueUSD),
                active: activeKpi === "Overdue",
                onClick: () => { setActiveKpi("Overdue"); setPage(1) },
              }}
            />
          </div>
          <div className="w-[274px]">
            <KpiCard
              label={t("bill.paidBills")}
              count={paidCount}
              variant="success"
              period={`Paid Last ${rangeDays} Days`}
              khr={fmtKHR(paidKHR)}
              usd={fmtUSD(paidUSD)}
              active={activeKpi === "Paid"}
              onClick={() => { setActiveKpi("Paid"); setPage(1) }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder={t("bill.search")} onSearch={handleSearch} className="w-64" initialValue={search} />
        </div>
      </div>
      <BulkActionBar
        selectedCount={selectedCount}
        setCategorySlot={eligibleForApproval ? (
          <Button variant="ghost" size="sm" onClick={handleRequestApproval} className="text-blue-700 hover:text-blue-800">
            <ClipboardCheck className="h-4 w-4 mr-1" /> {t("bill.requestApproval")}
          </Button>
        ) : undefined}
        onCopy={handleCopyBills}
        onDownload={handleDownloadSelected}
        downloadLabelKey="contacts.download"
      />
      <DataTable
        columns={columns}
        data={filtered}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        onRowClick={row => setSelectedBill(row)}
        pageSize={pageSize}
        columnVisibility={columnVisibility}
        sorting={sorting}
        onSortingChange={setSorting}
        getRowClassName={(b) => !b.approvalRef ? "bg-amber-50/60" : undefined}
        className="flex-1 min-h-0 flex flex-col"
        tableFooter={
          (filteredKHR.length > 0 || filteredUSD.length > 0) ? (
            <>
              {filteredKHR.length > 0 && (
                <tr
                  className="sort tot-foot border-t border-gray-100"
                  style={{
                    color: "#494949",
                    fontSize: "13px",
                    fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                  }}
                >
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{t("common.totalKhr")}</td>
                  <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{filteredKHR.length} {t("common.transactions")}</td>
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px", fontWeight: 700, textAlign: "left", whiteSpace: "nowrap" }}>
                    R{sumKHR.toLocaleString()}
                  </td>
                  <td colSpan={999} />
                </tr>
              )}
              {filteredUSD.length > 0 && (
                <tr
                  className="sort tot-foot border-t border-gray-100"
                  style={{
                    color: "#494949",
                    fontSize: "13px",
                    fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                  }}
                >
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{t("common.totalUsd")}</td>
                  <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{filteredUSD.length} {t("common.transactions")}</td>
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px", fontWeight: 700, textAlign: "left", whiteSpace: "nowrap" }}>
                    ${sumUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td colSpan={999} />
                </tr>
              )}
            </>
          ) : null
        }
      />

      <PaginationBar page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={s => { setPageSize(s); setPage(1) }} />

      <NewBillModal open={isNewModalOpen} onOpenChange={(o) => { setIsNewModalOpen(o); if (!o) { setEditTarget(null); setFormMode("create") } }} onSave={handleSave} editTarget={editTarget} mode={formMode} />
      {selectedBill && <BillDetailModal open={!!selectedBill} onOpenChange={open => !open && setSelectedBill(null)} bill={selectedBill} onDelete={handleDelete} onEdit={handleEdit} onUpdate={(updated) => {
        setBills(prev => prev.map(b => b.id === updated.id ? updated : b))
        setSelectedBill(updated)
        const idx = mockBills.findIndex(b => b.id === updated.id)
        if (idx >= 0) {
          mockBills[idx] = updated
          saveBills()
        }
      }} />}

      <UploadModal
        open={showUpload}
        onOpenChange={setShowUpload}
        title="Upload Bill"
        acceptedTypes={[".xlsx", ".csv", ".pdf"]}
        onUpload={async (file) => {
          await new Promise((r) => setTimeout(r, 800))
          toast.success(`"${file.name}" uploaded successfully`)
          setShowUpload(false)
        }}
      />

      <MemoPanel
        open={!!memoBill}
        onOpenChange={(o) => !o && setMemoBill(null)}
        contactId={memoBill ? `bill-${memoBill.id}` : ""}
      />

      <ApprovalDrawer
        open={approvalDrawerOpen}
        onClose={() => { setApprovalDrawerOpen(false); setApprovalDrawerSourceBills([]) }}
        onSave={handleApprovalSave}
        defaults={{
          requestType: "Expense approval",
          lockRequestType: true,
          documentTypeOverride: "Bill Approval",
          sourceLineItems: approvalSourceLineItems,
          onSourceLinkClick: (lineItemId) => {
            const billId = lineItemId.startsWith("bill-") ? lineItemId.slice("bill-".length) : lineItemId
            const b = approvalDrawerSourceBills.find((x) => x.id === billId) ?? bills.find((x) => x.id === billId)
            if (b) setPreviewBill(b)
          },
        }}
      />

      {previewBill && (
        <BillDetailModal
          open={!!previewBill}
          onOpenChange={(o) => !o && setPreviewBill(null)}
          bill={previewBill}
          previewOnly
        />
      )}
    </div>
  )
}
