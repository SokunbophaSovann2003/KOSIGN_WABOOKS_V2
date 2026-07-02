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
import { NewBillModal } from "@/components/purchases/NewBillModal"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { ApprovalDrawer, type ApprovalSourceLineItem } from "@/components/expenses/ApprovalDrawer"
import { mockApprovals, saveApprovals, type Approval } from "@/lib/mockData/approvals.mock"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { DashboardPanel, type DashboardStat, type DashboardChartData } from "@/components/ui/dashboard-panel"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { Download, FileSpreadsheet, Printer, Eye, EyeOff, ArrowUpDown, Copy, MoreHorizontal, Pencil, Trash2, ClipboardCheck } from "lucide-react"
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
import { toast } from "@/lib/ui/app-toast"
import { exportBillsToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { formatKHR, formatUSD } from "@/lib/utils/currency"

const statusColors: Record<string, string> = {
  Open: "text-blue-700",
  Paid: "text-green-700",
  Overdue: "text-red-700",
  Pending: "text-yellow-700",
}

export default function BillPage() {
  const { t } = useTranslation()
  const router = useRouter()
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
  const [showKpiCards, setShowKpiCards] = useState(true)
  const [showDashboard, setShowDashboard] = useState(false)
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null)
  // Deep link: /purchases/bill?view=<billNo> opens that bill's detail.
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const view = params.get("view")
    if (!view) return
    const match = mockBills.find((b) => b.billNo === view)
    if (match) setSelectedBill(match)
    params.delete("view")
    const qs = params.toString()
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""))
  }, [])
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_bill_filter_date_from", DEFAULT_FILTER_RANGE.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_bill_filter_date_to", DEFAULT_FILTER_RANGE.toIso)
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
  const viewColumnLabelKey: Record<string, string> = {
    type: "bill.columns.type",
    billNo: "bill.columns.billNo",
    date: "bill.columns.date",
    name: "bill.columns.name",
    currency: "bill.columns.currency",
    total: "bill.columns.total",
    vat: "bill.columns.vat",
    purposeAccount: "bill.columns.purposeAccount",
    totalKHR: "bill.columns.totalKHR",
    user: "bill.columns.user",
    status: "bill.columns.status",
    approvalRef: "bill.columns.approvalRef",
    description: "bill.columns.description",
    paymentMethod: "bill.columns.paymentMethod",
    debitDate: "bill.columns.debitDate",
    author: "bill.columns.author",
    lastModifiedDate: "bill.columns.lastModifiedDate",
    lastModifiedBy: "bill.columns.lastModifiedBy",
  }
  const localizedViewColumns = useMemo(
    () => viewColumns.map((col) => ({ ...col, label: viewColumnLabelKey[col.id] ? t(viewColumnLabelKey[col.id] as TranslationKey) : col.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewColumns, t]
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
    toast.success(t("bill.deleted"))
  }, [bills, t])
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
      toast.error(t("bill.noExport"))
      return
    }
    const fileName = `Bill_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportBillsToExcel(filtered, fileName, exportPeriod)
  }, [filtered, exportPeriod, t])

  const handleDownloadSelected = useCallback(() => {
    if (selectedBills.length === 0) return
    const fileName = `Bill_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportBillsToExcel(selectedBills, fileName, exportPeriod)
  }, [selectedBills, exportPeriod])

  const handlePrint = useCallback(() => {
    printTable("Bill")
  }, [])

  const dashboardStats: DashboardStat[] = useMemo(() => [
    { label: t("bill.statTotal"), value: allCount, sub: `$${totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` },
    { label: t("bill.status.open"), value: openCount, variant: "info" as const },
    { label: t("bill.status.overdue"), value: overdueCount, variant: "danger" as const },
    { label: t("bill.status.paid"), value: paidCount, variant: "success" as const },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [allCount, openCount, overdueCount, paidCount, totalUSD])

  const dashboardChart: DashboardChartData[] = useMemo(() => {
    const monthMap = new Map<string, number>()
    for (const bill of bills) {
      const m = bill.date.match(/^(\d{2})-(\d{2})-(\d{4})$/)
      if (!m) continue
      const key = `${m[3]}-${m[2]}`
      const val = bill.currency === "USD" ? bill.total : bill.total / 4000
      monthMap.set(key, (monthMap.get(key) ?? 0) + val)
    }
    return Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, value]) => {
        const [y, mo] = key.split("-")
        const label = new Date(Number(y), Number(mo) - 1).toLocaleString("en-US", { month: "short" })
        return { name: label, value: Math.round(value) }
      })
  }, [bills])

  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length

  const columns: ColumnDef<Bill>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={v => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={v => row.toggleSelected(!!v)} onClick={e => e.stopPropagation()} />,
      enableSorting: false, enableHiding: false, size: 40,
      meta: { minWidth: "40px" },
    },
    {
      id: "type",
      header: t("bill.columns.type"),
      cell: () => <span className="text-sm">{t("bill.typeLabel")}</span>,
      meta: { minWidth: "100px" },
    },
    {
      accessorKey: "billNo",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("bill.columns.billNo")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-mono font-medium text-[#0069B9]">{row.original.billNo}</span>,
      meta: { minWidth: "160px" },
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
        return <span className={cn("text-xs font-medium", statusColors[row.original.status])}>{key ? t(key) : row.original.status}</span>
      },
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "approvalRef",
      header: t("bill.columns.approvalRef"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.approvalRef || "\u2014"}</span>,
      meta: { minWidth: "140px" },
    },
    {
      accessorKey: "description",
      header: t("bill.columns.description"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.description || "\u2014"}</span>,
      meta: { minWidth: "200px" },
    },
    {
      id: "paymentMethod",
      header: t("bill.columns.paymentMethod"),
      cell: ({ row }) => {
        const m = row.original.payments?.[0]?.method ?? row.original.paymentTerms
        return <span className="text-sm text-gray-500">{m || "\u2014"}</span>
      },
      meta: { minWidth: "140px" },
    },
    {
      id: "debitDate",
      header: t("bill.columns.debitDate"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.payments?.[0]?.date || "\u2014"}</span>,
      meta: { minWidth: "120px" },
    },
    {
      id: "author",
      header: t("bill.columns.author"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.user || "\u2014"}</span>,
      meta: { minWidth: "120px" },
    },
    {
      id: "lastModifiedDate",
      header: t("bill.columns.lastModifiedDate"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.lastModifiedDate || "\u2014"}</span>,
      meta: { minWidth: "140px" },
    },
    {
      id: "lastModifiedBy",
      header: t("bill.columns.lastModifiedBy"),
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
                aria-label={t("bill.more")}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEdit(row.original.id) }}>
                <Pencil className="mr-2 h-4 w-4" /> {t("common.edit")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); copyBill(row.original) }}>
                <Copy className="mr-2 h-4 w-4" /> {t("bill.copy")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600"
                onClick={(e) => { e.stopPropagation(); handleDelete(row.original.id) }}
              >
                <Trash2 className="mr-2 h-4 w-4" /> {t("common.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
      meta: { minWidth: "88px" },
    },
  ], [t, handleEdit, handleDelete, copyBill])

  return (
    <div>
      <PageHeader
        title={t("bill.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowKpiCards(v => !v)} className="border-[#0069B9] hover:bg-[#0069B9]/5">
              {t("bill.dashboard")} {showKpiCards ? <Eye className="h-4 w-4 ml-1" /> : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting columns={localizedViewColumns} storageKey="wabooks_bill_view_setting" defaultColumns={DEFAULT_BILL_VIEW_COLUMNS} onApply={setViewColumns} />
            <Button variant="ghost" size="icon" onClick={handleExport} title={t("bill.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title={t("bill.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button variant="outline" size="sm" onClick={() => router.push("/purchases/bill/upload")} className="w-24 border-[#0069B9] hover:bg-[#0069B9]/5">
              {t("bill.upload")}
            </Button>
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => { setFormMode("create"); setEditTarget(null); setIsNewModalOpen(true) }}>
              {t("bill.new")}
            </Button>
          </>
        }
      />

      {showKpiCards && <div className="flex flex-wrap gap-4 mb-4">
        <div className="w-[274px]">
          <KpiCard
            label={t("bill.allBills")}
            count={allCount}
            variant="info"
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
              khr: fmtKHR(openKHR),
              usd: fmtUSD(openUSD),
              active: activeKpi === "Open",
              onClick: () => { setActiveKpi("Open"); setPage(1) },
            }}
            right={{
              label: t("bill.overdueBills"),
              count: overdueCount,
              variant: "danger",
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
            khr={fmtKHR(paidKHR)}
            usd={fmtUSD(paidUSD)}
            active={activeKpi === "Paid"}
            onClick={() => { setActiveKpi("Paid"); setPage(1) }}
          />
        </div>
      </div>}

      {/* Filter + Bulk Actions — single row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={selectedCount !== 1} onClick={handleCopyBills} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            {t("bill.copy")}
          </Button>
          <Button variant="outline" size="sm" disabled={!eligibleForApproval} onClick={handleRequestApproval} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            <ClipboardCheck className="h-3.5 w-3.5 mr-1.5" /> {t("bill.requestApproval")}
          </Button>
          <Button variant="outline" size="sm" disabled={selectedCount === 0} onClick={handleDownloadSelected} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            <Download className="h-3.5 w-3.5 mr-1.5" /> {t("bill.download")}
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
        <SearchInput placeholder={t("bill.search")} onSearch={handleSearch} className="w-56" initialValue={search} />
      </div>
      <DataTable
        columns={columns} data={filtered} rowSelection={rowSelection} onRowSelectionChange={setRowSelection} onRowClick={row => setSelectedBill(row)} pageSize={pageSize} columnVisibility={columnVisibility} sorting={sorting} onSortingChange={setSorting} getRowClassName={(b) => !b.approvalRef ? "bg-amber-50/60" : undefined}
        emptyState={
          <div className="leading-relaxed">
            {t("bill.emptyTitle")}
            <br />
            {t("bill.emptyHintBefore")} <span className="text-[#0069B9]">{t("bill.new")}</span> {t("bill.emptyHintAfter")}
          </div>
        }
        footerData={{
          firstAmountColId: "total",
          labelColId: "date",
          countColId: "name",
          amountAlign: "left",
            labelSticky: false,
            stickyBottom: true,
            bottomOffset: 56,
          khr: { count: filteredKHR.length, cells: [{ colId: "total", value: formatKHR(sumKHR) }, { colId: "totalKHR", value: formatKHR(sumKHR) }] },
          usd: { count: filteredUSD.length, cells: [{ colId: "total", value: formatUSD(sumUSD) }] },
        }}
      />

      <V1Pagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={s => { setPageSize(s); setPage(1) }} />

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

      <DashboardPanel
        open={showDashboard}
        onOpenChange={setShowDashboard}
        title={t("bill.dashboardTitle")}
        stats={dashboardStats}
        chartData={dashboardChart}
        chartLabel={t("bill.columns.total")}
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
