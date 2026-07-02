"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { KpiCard, MergedKpiCard } from "@/components/shared/KpiCard"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { InvoiceForm } from "@/components/sales/InvoiceForm"
import { InvoiceDetailModal } from "@/components/sales/InvoiceDetailModal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Download, Printer, Upload, Eye, EyeOff, ArrowUpDown, Plus, FileText, FileSpreadsheet, Send, Copy, MoreHorizontal, Pencil, Trash2, ChevronDown } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { mockInvoices, saveInvoices, type Invoice, type InvoiceType } from "@/lib/mockData/invoices.mock"
import { cn } from "@/lib/utils"
import { formatKHR, formatUSD } from "@/lib/utils/currency"
import { toast } from "@/lib/ui/app-toast"
import { exportInvoicesToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { DashboardPanel, type DashboardStat, type DashboardChartData } from "@/components/ui/dashboard-panel"
import { SendEmailDialog } from "@/components/shared/SendEmailDialog"
import { BulkActionBar } from "@/components/shared/BulkActionBar"
import { InvoicePreviewBody } from "@/components/sales/InvoicePreviewBody"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { RowMemoButton } from "@/components/shared/RowMemoButton"
import { usePersistedState } from "@/hooks/usePersistedState"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

const statusColors: Record<string, string> = {
  Open: "text-blue-700",
  Paid: "text-green-700",
  "Partially Paid": "text-amber-700",
  Overdue: "text-red-700",
  "On Hold": "text-gray-600",
}

const DEFAULT_INVOICE_VIEW_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "invoiceNo", label: "Document No.", visible: true },
  { id: "contactName", label: "Name", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "total", label: "Amount", visible: true },
  { id: "totalKHR", label: "Amount (KHR)", visible: true },
  { id: "tax", label: "VAT", visible: true },
  { id: "subtotal", label: "Sub Amount", visible: true },
  { id: "purposeAccount", label: "Purpose/Account", visible: true },
  { id: "status", label: "Status", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "paymentTerms", label: "Payment method", visible: true },
  { id: "author", label: "Author", visible: true },
  { id: "lastModifiedDate", label: "Last modified date", visible: true },
  { id: "lastModifiedBy", label: "Last modified by", visible: true },
  { id: "balance", label: "Balance", visible: true },
  { id: "type", label: "Type", visible: true },
]

export default function InvoicePage() {
  const companyName = useCompanyProfileStore((s) => s.form.nameEn)
  const [invoices, setInvoicesRaw] = useState<Invoice[]>([])
  useEffect(() => {
    // Auto-transition Open invoices to Overdue when today > dueDate
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    let changed = false
    for (const inv of mockInvoices) {
      if (inv.status !== "Open") continue
      const m = inv.dueDate?.match(/^(\d{2})-(\d{2})-(\d{4})$/)
      if (!m) continue
      const due = new Date(+m[3], +m[2] - 1, +m[1])
      if (due < today) { inv.status = "Overdue"; changed = true }
    }
    if (changed) saveInvoices()
    setInvoicesRaw([...mockInvoices])
  }, [])
  useEffect(() => {
    const raw = sessionStorage.getItem("wabooks_convert_to_invoice")
    if (!raw) return
    sessionStorage.removeItem("wabooks_convert_to_invoice")
    try {
      const draft = JSON.parse(raw) as Invoice
      setEditInvoice(draft)
      setFormMode("copy")
      setNewInvoiceType((draft.type as InvoiceType) ?? "commercial")
    } catch {}
  }, [])
  const setInvoices = useCallback((updater: React.SetStateAction<Invoice[]>) => {
    setInvoicesRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Invoice[]) => Invoice[])(prev) : updater
      mockInvoices.length = 0
      mockInvoices.push(...next)
      saveInvoices()
      return next
    })
  }, [])
  const [search, setSearch] = usePersistedState<string>("wabooks_invoice_filter_search", "")
  const [page, setPage] = usePersistedState<number>("wabooks_invoice_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_invoice_filter_page_size", 15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [activeKpi, setActiveKpi] = usePersistedState<string>("wabooks_invoice_filter_kpi", "all")
  const [typeFilter, setTypeFilter] = usePersistedState<"all" | InvoiceType>("wabooks_invoice_filter_type", "all")
  const [newInvoiceType, setNewInvoiceType] = useState<InvoiceType | null>(null)
  const [editInvoice, setEditInvoice] = useState<Invoice | null>(null)
  const [formMode, setFormMode] = useState<"create" | "edit" | "copy">("create")
  const [memoInvoice, setMemoInvoice] = useState<Invoice | null>(null)
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  // Deep link: /sales/invoice?view=<invoiceNo> opens that invoice's detail
  // (used by the notification panel). The param is stripped after opening.
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const view = params.get("view")
    if (!view) return
    const match = mockInvoices.find((i) => i.invoiceNo === view)
    if (match) setSelectedInvoice(match)
    params.delete("view")
    const qs = params.toString()
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""))
  }, [])
  const defaultDateRange = useMemo(() => {
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - 30)
    return { fromIso: from.toISOString(), toIso: to.toISOString() }
  }, [])
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_invoice_filter_date_from", defaultDateRange.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_invoice_filter_date_to", defaultDateRange.toIso)
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_invoice_filter_sorting", [])
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [showKpiCards, setShowKpiCards] = useState(true)
  const [showDashboard, setShowDashboard] = useState(false)
  const [showSendConfirm, setShowSendConfirm] = useState(false)
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_invoice_view_setting", DEFAULT_INVOICE_VIEW_COLUMNS)
  )

  const { t } = useTranslation()
  const router = useRouter()

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  const viewColumnLabelKey: Record<string, string> = {
    date: "invoice.columns.date",
    invoiceNo: "invoice.columns.documentNo",
    contactName: "invoice.columns.name",
    currency: "invoice.columns.currency",
    total: "invoice.columns.amount",
    totalKHR: "invoice.columns.amountKhr",
    tax: "invoice.columns.vat",
    subtotal: "invoice.columns.subAmount",
    purposeAccount: "invoice.columns.purposeAccount",
    status: "invoice.columns.status",
    description: "invoice.columns.description",
    paymentTerms: "invoice.columns.paymentMethod",
    author: "invoice.columns.author",
    lastModifiedDate: "invoice.columns.lastModifiedDate",
    lastModifiedBy: "invoice.columns.lastModifiedBy",
    balance: "invoice.columns.balance",
    type: "invoice.columns.type",
  }

  const localizedViewColumns = useMemo(
    () => viewColumns.map((col) => ({ ...col, label: viewColumnLabelKey[col.id] ? t(viewColumnLabelKey[col.id] as TranslationKey) : col.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewColumns, t]
  )

  const inDateRange = useCallback((dateStr: string) => {
    if (!dateFrom && !dateTo) return true
    const m = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/)
    if (!m) return true
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
    if (dateFrom) {
      const f = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate())
      if (d < f) return false
    }
    if (dateTo) {
      const t = new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate())
      if (d > t) return false
    }
    return true
  }, [dateFrom, dateTo])

  const dateScoped = useMemo(() => invoices.filter((inv) => inDateRange(inv.date)), [invoices, inDateRange])

  const filtered = useMemo(() => {
    let result = dateScoped
    if (activeKpi !== "all") {
      result = result.filter((inv) => inv.status === activeKpi)
    }
    if (typeFilter !== "all") {
      result = result.filter((inv) => inv.type === typeFilter)
    }
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (inv) =>
          inv.contactName.toLowerCase().includes(q) ||
          inv.invoiceNo.toLowerCase().includes(q) ||
          inv.description.toLowerCase().includes(q) ||
          (inv.taxId ?? "").toLowerCase().includes(q)
      )
    }
    return result
  }, [dateScoped, activeKpi, typeFilter, search])

  const kpiTotals = useMemo(() => {
    const acc: Record<"all" | "Open" | "Overdue" | "Paid" | "Partially Paid", { count: number; khr: number; usd: number }> = {
      all: { count: 0, khr: 0, usd: 0 },
      Open: { count: 0, khr: 0, usd: 0 },
      Overdue: { count: 0, khr: 0, usd: 0 },
      Paid: { count: 0, khr: 0, usd: 0 },
      "Partially Paid": { count: 0, khr: 0, usd: 0 },
    }
    for (const inv of dateScoped) {
      const bucket = acc[inv.status as "Open" | "Overdue" | "Paid" | "Partially Paid"]
      acc.all.count++
      if (bucket) bucket.count++
      if (inv.currency === "KHR") {
        acc.all.khr += inv.total
        if (bucket) bucket.khr += inv.total
      } else {
        acc.all.usd += inv.total
        if (bucket) bucket.usd += inv.total
      }
    }
    return acc
  }, [dateScoped])

  const allCount = kpiTotals.all.count
  const openCount = kpiTotals.Open.count
  const overdueCount = kpiTotals.Overdue.count
  const paidCount = kpiTotals.Paid.count
  const partiallyPaidCount = kpiTotals["Partially Paid"].count
  const totalUSD = kpiTotals.all.usd
  const fmtKHR = (n: number) => (n > 0 ? formatKHR(n) : undefined)
  const fmtUSD = (n: number) => formatUSD(n)

  const filteredSummary = useMemo(() => {
    let usdRows = 0, khrRows = 0, sumUSD = 0, sumKHR = 0
    for (const inv of filtered) {
      if (inv.currency === "USD") { usdRows++; sumUSD += inv.total }
      else { khrRows++; sumKHR += inv.total }
    }
    return { usdRows, khrRows, sumUSD, sumKHR }
  }, [filtered])
  const { usdRows, khrRows, sumUSD, sumKHR } = filteredSummary

  const handleSearch = useCallback((v: string) => { setSearch(v); setPage(1) }, [])
  const handleSave = useCallback((inv: Invoice) => {
    setInvoices((prevList) => {
      const idx = prevList.findIndex((x) => x.id === inv.id)
      if (idx >= 0) { const next = [...prevList]; next[idx] = inv; return next }
      return [inv, ...prevList]
    })
    setNewInvoiceType(null)
    setEditInvoice(null)
  }, [])
  const handleDelete = useCallback((id: string) => {
    setInvoices((prev) => prev.filter((i) => i.id !== id))
    setSelectedInvoice(null)
    toast.success(t("invoice.toastDeleted"))
  }, [invoices, t])
  const handleEdit = useCallback((id: string) => {
    const inv = invoices.find((i) => i.id === id)
    if (!inv) return
    setFormMode("edit")
    setEditInvoice(inv)
    setSelectedInvoice(null)
    setNewInvoiceType(inv.type)
  }, [invoices])

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length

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
      toast.error(t("invoice.toastNothingToExport"))
      return
    }
    const fileName = `Invoice_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportInvoicesToExcel(filtered, fileName, exportPeriod)
  }, [filtered, exportPeriod, t])

  const handlePrint = useCallback(() => {
    const label = typeFilter !== "all" ? `${t("invoice.printTypeLabel")}: ${typeFilter === "tax" ? t("invoice.tax") : t("invoice.commercial")}` : undefined
    printTable(t("invoice.title"), label)
  }, [typeFilter, t])

  const handleSend = useCallback(() => {
    if (selectedCount === 0) return
    setShowSendConfirm(true)
  }, [selectedCount])

  const confirmSend = useCallback(() => {
    toast.success(t("invoice.toastSent", { n: selectedCount }))
    setRowSelection({})
    setShowSendConfirm(false)
  }, [selectedCount, t])

  const copyInvoice = useCallback((original: Invoice) => {
    setFormMode("copy")
    setEditInvoice(original)
    setSelectedInvoice(null)
    setNewInvoiceType(original.type)
  }, [])

  const handleCopy = useCallback(() => {
    if (selectedCount !== 1) return
    const selectedIdx = Object.keys(rowSelection).find((k) => rowSelection[k])
    if (!selectedIdx) return
    const original = filtered[Number(selectedIdx)]
    if (!original) return
    setRowSelection({})
    copyInvoice(original)
  }, [selectedCount, rowSelection, filtered, copyInvoice])

  const handleDownloadSelected = useCallback(() => {
    if (selectedCount === 0) return
    const selectedIdxs = Object.keys(rowSelection).filter((k) => rowSelection[k]).map(Number)
    const rows = selectedIdxs
      .map((i) => filtered[i])
      .filter((inv): inv is Invoice => Boolean(inv))
    if (rows.length === 0) return
    const fileName = `Invoice_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportInvoicesToExcel(rows, fileName, exportPeriod)
  }, [selectedCount, rowSelection, filtered, exportPeriod])

  const dashboardStats: DashboardStat[] = useMemo(() => [
    { label: t("invoice.statTotalInvoices"), value: allCount, sub: `$${totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` },
    { label: t("invoice.status.open"), value: openCount, variant: "info" as const },
    { label: t("invoice.status.overdue"), value: overdueCount, variant: "danger" as const },
    { label: t("invoice.status.paid"), value: paidCount, variant: "success" as const },
    { label: t("invoice.statTaxInvoices"), value: invoices.filter(i => i.type === "tax").length },
    { label: t("invoice.commercial"), value: invoices.filter(i => i.type === "commercial").length },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [allCount, openCount, overdueCount, paidCount, totalUSD, invoices, t])

  const dashboardChart: DashboardChartData[] = useMemo(() => {
    const monthMap = new Map<string, number>()
    for (const inv of invoices) {
      const m = inv.date.match(/^(\d{2})-(\d{2})-(\d{4})$/)
      if (!m) continue
      const key = `${m[3]}-${m[2]}`
      const val = inv.currency === "USD" ? inv.total : inv.total / 4000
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
  }, [invoices])

  const columns: ColumnDef<Invoice>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
      meta: { minWidth: "40px" },
    },
    {
      accessorKey: "date",
      header: t("invoice.columns.date"),
      cell: ({ row }) => <span className="text-sm">{row.original.date}</span>,
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "invoiceNo",
      header: ({ column }) => (
        <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("invoice.columns.documentNo")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-sm font-mono font-medium text-[#0069B9]">{row.original.invoiceNo}</span>
      ),
      meta: { minWidth: "180px" },
    },
    {
      accessorKey: "contactName",
      header: ({ column }) => (
        <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("invoice.columns.name")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.contactName}</span>,
      meta: { minWidth: "180px" },
    },
    {
      accessorKey: "currency",
      header: t("invoice.columns.currency"),
      cell: ({ row }) => <span className="text-sm">{row.original.currency}</span>,
      meta: { minWidth: "90px" },
    },
    {
      accessorKey: "total",
      header: t("invoice.columns.amount"),
      cell: ({ row }) => {
        const cur = row.original.currency === "USD" ? "$" : "R"
        const dec = row.original.currency === "USD" ? 2 : 0
        return <span className="text-sm font-medium">{cur}{row.original.total.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
      },
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "totalKHR",
      header: t("invoice.columns.amountKhr"),
      cell: ({ row }) => <span className="text-sm">R{row.original.totalKHR.toLocaleString()}</span>,
      meta: { minWidth: "130px" },
    },
    {
      accessorKey: "tax",
      header: t("invoice.columns.vat"),
      cell: ({ row }) => {
        const cur = row.original.currency === "USD" ? "$" : "R"
        const dec = row.original.currency === "USD" ? 2 : 0
        return <span className="text-sm">{cur}{row.original.tax.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
      },
      meta: { minWidth: "90px" },
    },
    {
      accessorKey: "subtotal",
      header: t("invoice.columns.subAmount"),
      cell: ({ row }) => {
        const cur = row.original.currency === "USD" ? "$" : "R"
        const dec = row.original.currency === "USD" ? 2 : 0
        return <span className="text-sm">{cur}{row.original.subtotal.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
      },
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "purposeAccount",
      header: t("invoice.columns.purposeAccount"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.purposeAccount || "\u2014"}</span>,
      meta: { minWidth: "150px" },
    },
    {
      accessorKey: "status",
      header: t("invoice.columns.status"),
      cell: ({ row }) => {
        const statusKeyMap: Record<string, Parameters<typeof t>[0]> = {
          "Open": "invoice.status.open",
          "Paid": "invoice.status.paid",
          "Partially Paid": "invoice.status.partiallyPaid",
          "Overdue": "invoice.status.overdue",
          "On Hold": "invoice.status.onHold",
        }
        const key = statusKeyMap[row.original.status]
        return (
          <span className={cn("text-xs font-medium", statusColors[row.original.status])}>
            {key ? t(key) : row.original.status}
          </span>
        )
      },
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "description",
      header: t("invoice.columns.description"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.description || "\u2014"}</span>,
      meta: { minWidth: "200px" },
    },
    {
      id: "paymentTerms",
      header: t("invoice.columns.paymentMethod"),
      cell: ({ row }) => {
        const payments = row.original.payments
        if (!payments || payments.length === 0) {
          return <span className="text-sm text-gray-500">{"\u2014"}</span>
        }
        const latest = [...payments].sort((a, b) => b.date.localeCompare(a.date))[0]
        const methods = new Set(payments.map((p) => p.method))
        const methodLabel = methods.size > 1 ? t("invoice.mixedMethod") : latest.method
        return <span className="text-sm text-gray-700">{methodLabel} {latest.date}</span>
      },
      meta: { minWidth: "160px" },
    },
    {
      accessorKey: "author",
      header: t("invoice.columns.author"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.author}</span>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "lastModifiedDate",
      header: t("invoice.columns.lastModifiedDate"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.lastModifiedDate}</span>,
      meta: { minWidth: "140px" },
    },
    {
      accessorKey: "lastModifiedBy",
      header: t("invoice.columns.lastModifiedBy"),
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.lastModifiedBy}</span>,
      meta: { minWidth: "140px" },
    },
    {
      id: "balance",
      header: t("invoice.columns.balance"),
      cell: ({ row }) => {
        const cur = row.original.currency === "USD" ? "$" : "R"
        const dec = row.original.currency === "USD" ? 2 : 0
        const balance = row.original.total - (row.original.paidAmount ?? 0)
        return <span className="text-sm font-medium">{cur}{balance.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
      },
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "type",
      header: t("invoice.columns.type"),
      cell: ({ row }) => <span className="text-sm capitalize">{row.original.type === "tax" ? t("invoice.tax") : t("invoice.commercial")}</span>,
      meta: { minWidth: "110px" },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <RowMemoButton memoKey={`inv-${row.original.id}`} onOpen={() => setMemoInvoice(row.original)} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-8"
                onClick={(e) => e.stopPropagation()}
                aria-label={t("invoice.moreActions")}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEdit(row.original.id) }}>
                <Pencil className="mr-2 h-4 w-4" /> {t("common.edit")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); copyInvoice(row.original) }}>
                <Copy className="mr-2 h-4 w-4" /> {t("invoice.copy")}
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
  ], [t, handleEdit, handleDelete, copyInvoice])

  return (
    <div className="bg-white -m-6 p-6 min-h-[calc(100vh-48px)]">
      <PageHeader
        title={t("invoice.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowKpiCards(v => !v)}
              className="border-[#0069B9] hover:bg-[#0069B9]/5"
            >
              {t("invoice.dashboard")} {showKpiCards ? <Eye className="h-4 w-4 ml-1" /> : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting
              columns={localizedViewColumns}
              storageKey="wabooks_invoice_view_setting"
              defaultColumns={DEFAULT_INVOICE_VIEW_COLUMNS}
              onApply={setViewColumns}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleExport}
              title={t("invoice.excel")}
              aria-label={t("invoice.excel")}
              className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10"
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrint}
              title={t("invoice.print")}
              aria-label={t("invoice.print")}
              className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent"
            >
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/sales/invoice/upload")}
              className="w-24 border-[#0069B9] hover:bg-[#0069B9]/5"
            >
              {t("invoice.upload")}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white">
                  {t("invoice.new")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => { setFormMode("create"); setEditInvoice(null); setNewInvoiceType("commercial") }}>
                  <FileText className="mr-2 h-4 w-4" /> {t("invoice.commercialInvoice")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setFormMode("create"); setEditInvoice(null); setNewInvoiceType("tax") }}>
                  <FileText className="mr-2 h-4 w-4" /> {t("invoice.taxInvoice")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {/* KPI Cards — toggled by Dashboard button */}
      {showKpiCards && <div className="flex flex-wrap gap-4 mb-4">
        <div className="w-[274px]">
          <KpiCard
            label={t("invoice.allInvoices")}
            count={allCount}
            variant="info"
            khr={fmtKHR(kpiTotals.all.khr)}
            usd={fmtUSD(kpiTotals.all.usd)}
            active={activeKpi === "all"}
            onClick={() => { setActiveKpi("all"); setPage(1) }}
          />
        </div>
        <div className="w-[548px]">
          <MergedKpiCard
            left={{
              label: t("invoice.openInvoices"),
              count: openCount,
              khr: fmtKHR(kpiTotals.Open.khr),
              usd: fmtUSD(kpiTotals.Open.usd),
              active: activeKpi === "Open",
              onClick: () => { setActiveKpi("Open"); setPage(1) },
            }}
            right={{
              label: t("invoice.overdueInvoices"),
              count: overdueCount,
              variant: "danger",
              khr: fmtKHR(kpiTotals.Overdue.khr),
              usd: fmtUSD(kpiTotals.Overdue.usd),
              active: activeKpi === "Overdue",
              onClick: () => { setActiveKpi("Overdue"); setPage(1) },
            }}
          />
        </div>
        <div className="w-[274px]">
          <KpiCard
            label={t("invoice.paidInvoices")}
            count={paidCount}
            variant="success"
            khr={fmtKHR(kpiTotals.Paid.khr)}
            usd={fmtUSD(kpiTotals.Paid.usd)}
            active={activeKpi === "Paid"}
            onClick={() => { setActiveKpi("Paid"); setPage(1) }}
          />
        </div>
      </div>}

      {/* Filter + Bulk Actions — single row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={selectedCount !== 1} onClick={handleCopy} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            {t("invoice.copy")}
          </Button>
          <Button variant="outline" size="sm" disabled={selectedCount === 0} onClick={handleSend} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            <Send className="h-3.5 w-3.5 mr-1.5" /> {t("invoice.send")}
          </Button>
          <Button variant="outline" size="sm" disabled={selectedCount === 0} onClick={handleDownloadSelected} className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40">
            <Download className="h-3.5 w-3.5 mr-1.5" /> {t("invoice.download")}
          </Button>
          {selectedCount > 0 && (
            <span className="text-[15px] font-bold text-gray-800">{selectedCount} {t("common.selected")}</span>
          )}
          <div className="h-5 w-px bg-gray-200" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 gap-1.5">
                {typeFilter === "all" ? t("invoice.all") : typeFilter === "tax" ? t("invoice.tax") : t("invoice.commercial")}
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              {(["all", "tax", "commercial"] as const).map((type) => (
                <DropdownMenuItem
                  key={type}
                  onClick={() => { setTypeFilter(type); setPage(1) }}
                  className={cn("text-sm font-semibold", typeFilter === type && "text-[#0069B9]")}
                >
                  {type === "all" ? t("invoice.all") : type === "tax" ? t("invoice.tax") : t("invoice.commercial")}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder={t("invoice.search")} onSearch={handleSearch} className="w-64" initialValue={search} />
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filtered}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        onRowClick={(row) => setSelectedInvoice(row)}
        pageSize={pageSize}
        columnVisibility={columnVisibility}
        sorting={sorting}
        onSortingChange={setSorting}
        emptyState={
          <div className="leading-relaxed">
            {t("invoice.emptyTitle")}
            <br />
            {t("invoice.emptyHintBefore")}<span className="text-[#0069B9]">{t("invoice.new")}</span>{t("invoice.emptyHintAfter")}
          </div>
        }
        footerData={{
          firstAmountColId: "total",
          labelColId: "date",
          countColId: "invoiceNo",
          amountAlign: "left",
            labelSticky: false,
            stickyBottom: true,
            bottomOffset: 56,
          khr: { count: khrRows, cells: [{ colId: "total", value: formatKHR(sumKHR) }, { colId: "totalKHR", value: formatKHR(sumKHR) }] },
          usd: { count: usdRows, cells: [{ colId: "total", value: formatUSD(sumUSD) }] },
        }}
      />

      <V1Pagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1) }} />

      {/* New Invoice Modal */}
      {newInvoiceType && (
        <InvoiceForm
          type={newInvoiceType}
          open={!!newInvoiceType}
          onOpenChange={(open) => { if (!open) { setNewInvoiceType(null); setEditInvoice(null); setFormMode("create") } }}
          onSave={handleSave}
          editTarget={editInvoice}
          mode={formMode}
        />
      )}

      {/* Detail Modal */}
      {selectedInvoice && (
        <InvoiceDetailModal
          open={!!selectedInvoice}
          onOpenChange={(open) => !open && setSelectedInvoice(null)}
          invoice={selectedInvoice}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onUpdate={(updated) => {
            setInvoices((prev) => prev.map((i) => i.id === updated.id ? updated : i))
            setSelectedInvoice(updated)
            const idx = mockInvoices.findIndex((i) => i.id === updated.id)
            if (idx >= 0) {
              mockInvoices[idx] = updated
              saveInvoices()
            }
          }}
        />
      )}

      <DashboardPanel
        open={showDashboard}
        onOpenChange={setShowDashboard}
        title={t("invoice.dashboardTitle")}
        stats={dashboardStats}
        chartData={dashboardChart}
        chartLabel={t("invoice.chartRevenue")}
      />

      {(() => {
        const sel = filtered.filter((_, idx) => rowSelection[String(idx)])
        const first = sel[0]
        if (!first) return null
        const typeLabel = first.type === "tax" ? t("invoice.taxInvoice") : t("invoice.commercialInvoice")
        const bodyLines = [
          t("invoice.emailGreeting", { name: first.contactName }),
          ``,
          t("invoice.emailIntro", { type: typeLabel, company: companyName }),
          ``,
          `• ${t("invoice.emailDocType")} : ${typeLabel}`,
          `• ${t("invoice.emailDocNo")}  : ${first.invoiceNo}`,
          `• ${t("invoice.emailIssueDate")}    : ${first.issueDate}`,
          `• ${t("invoice.emailAmount")}        : ${first.currency === "USD" ? "$" : "R"}${first.total.toLocaleString(undefined, { minimumFractionDigits: first.currency === "USD" ? 2 : 0 })}`,
          ``,
          t("invoice.emailReview"),
        ].join("\n")
        return (
          <SendEmailDialog
            open={showSendConfirm}
            onOpenChange={setShowSendConfirm}
            documentType={typeLabel}
            documentNo={first.invoiceNo}
            contactId={first.contactId}
            recipientName={first.contactName}
            defaultSubject={t("invoice.emailSubject", { type: typeLabel, no: first.invoiceNo, name: first.contactName })}
            defaultBody={bodyLines}
            previewContent={<InvoicePreviewBody invoice={first} />}
            onSend={() => confirmSend()}
          />
        )
      })()}

      <MemoPanel
        open={!!memoInvoice}
        onOpenChange={(o) => !o && setMemoInvoice(null)}
        contactId={memoInvoice ? `inv-${memoInvoice.id}` : ""}
      />
    </div>
  )
}
