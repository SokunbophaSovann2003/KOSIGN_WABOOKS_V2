"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useTranslation } from "@/hooks/useTranslation"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { KpiCard, MergedKpiCard } from "@/components/shared/KpiCard"
import { SearchInput } from "@/components/shared/SearchInput"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { InvoiceForm } from "@/components/sales/InvoiceForm"
import { InvoiceDetailModal } from "@/components/sales/InvoiceDetailModal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Download, Printer, Upload, Eye, EyeOff, ArrowUpDown, Plus, FileText, FileSpreadsheet, Send, Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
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
import { toast } from "sonner"
import { exportInvoicesToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { UploadModal } from "@/components/ui/upload-modal"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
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
  const [showUpload, setShowUpload] = useState(false)
  const [showDashboard, setShowDashboard] = usePersistedState<boolean>("wabooks_invoice_show_dashboard", true)
  const [showSendConfirm, setShowSendConfirm] = useState(false)
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_invoice_view_setting", DEFAULT_INVOICE_VIEW_COLUMNS)
  )

  const { t } = useTranslation()

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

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

  const rangeDays = useMemo(() => {
    const to = dateTo ?? new Date()
    const from = dateFrom ?? (() => { const d = new Date(to); d.setDate(d.getDate() - 30); return d })()
    const ms = to.getTime() - from.getTime()
    return Math.max(1, Math.round(ms / 86_400_000))
  }, [dateFrom, dateTo])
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
    toast.success("Invoice deleted")
  }, [invoices])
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
      toast.error("No invoices to export")
      return
    }
    const fileName = `Invoice_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportInvoicesToExcel(filtered, fileName, exportPeriod)
  }, [filtered, exportPeriod])

  const handlePrint = useCallback(() => {
    const label = typeFilter !== "all" ? `Type: ${typeFilter === "tax" ? "Tax" : "Commercial"}` : undefined
    printTable("Invoice", label)
  }, [typeFilter])

  const handleSend = useCallback(() => {
    if (selectedCount === 0) return
    setShowSendConfirm(true)
  }, [selectedCount])

  const confirmSend = useCallback(() => {
    toast.success(`${selectedCount} invoice(s) sent successfully`)
    setRowSelection({})
    setShowSendConfirm(false)
  }, [selectedCount])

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
      meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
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
      meta: { minWidth: "180px", sticky: "left", stickyOffset: "40px" },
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
      header: "Sub Amount",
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
          <span className={cn("text-sm font-medium", statusColors[row.original.status])}>
            {key ? t(key) : row.original.status}
          </span>
        )
      },
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.description || "\u2014"}</span>,
      meta: { minWidth: "200px" },
    },
    {
      id: "paymentTerms",
      header: "Payment method",
      cell: ({ row }) => {
        const payments = row.original.payments
        if (!payments || payments.length === 0) {
          return <span className="text-sm text-gray-500">{"\u2014"}</span>
        }
        const latest = [...payments].sort((a, b) => b.date.localeCompare(a.date))[0]
        const methods = new Set(payments.map((p) => p.method))
        const methodLabel = methods.size > 1 ? "Mixed" : latest.method
        return <span className="text-sm text-gray-700">{methodLabel} {latest.date}</span>
      },
      meta: { minWidth: "160px" },
    },
    {
      accessorKey: "author",
      header: "Author",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.author}</span>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "lastModifiedDate",
      header: "Last modified date",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.lastModifiedDate}</span>,
      meta: { minWidth: "140px" },
    },
    {
      accessorKey: "lastModifiedBy",
      header: "Last modified by",
      cell: ({ row }) => <span className="text-sm text-gray-500">{row.original.lastModifiedBy}</span>,
      meta: { minWidth: "140px" },
    },
    {
      id: "balance",
      header: "Balance",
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
      header: "Type",
      cell: ({ row }) => <span className="text-sm capitalize">{row.original.type === "tax" ? "Tax" : "Commercial"}</span>,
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
                aria-label="More"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEdit(row.original.id) }}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); copyInvoice(row.original) }}>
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
  ], [t, handleEdit, handleDelete, copyInvoice])

  return (
    <div className="bg-white -m-6 p-6 h-[calc(100vh-48px)] flex flex-col">
      <PageHeader
        title={t("invoice.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDashboard((s) => !s)}
              className="text-[#0069B9] border-[#0069B9] hover:bg-[#0069B9]/5 hover:text-[#0069B9]"
            >
              {t("invoice.dashboard")}{" "}
              {showDashboard ? <Eye className="h-4 w-4 ml-1" /> : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting
              columns={viewColumns}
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
              onClick={() => setShowUpload(true)}
              className="w-24 text-[#0069B9] border-[#0069B9] hover:bg-[#0069B9]/5 hover:text-[#0069B9]"
            >
              {t("invoice.upload")}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0]">
                  <Plus className="h-4 w-4 mr-1" /> New
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => { setFormMode("create"); setEditInvoice(null); setNewInvoiceType("commercial") }}>
                  <FileText className="mr-2 h-4 w-4" /> Commercial Invoice
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setFormMode("create"); setEditInvoice(null); setNewInvoiceType("tax") }}>
                  <FileText className="mr-2 h-4 w-4" /> Tax Invoice
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {/* KPI Cards — V1 spec: each card 274px wide; toggled by Dashboard button */}
      {showDashboard && (
      <div className="flex flex-wrap gap-4 mb-4">
        <div className="w-[274px]">
          <KpiCard
            label={t("invoice.allInvoices")}
            count={allCount}
            variant="info"
            period={`Last ${rangeDays} Days`}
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
              period: `Unpaid Last ${rangeDays} Days`,
              khr: fmtKHR(kpiTotals.Open.khr),
              usd: fmtUSD(kpiTotals.Open.usd),
              active: activeKpi === "Open",
              onClick: () => { setActiveKpi("Open"); setPage(1) },
            }}
            right={{
              label: t("invoice.overdueInvoices"),
              count: overdueCount,
              variant: "danger",
              period: `Unpaid Last ${rangeDays} Days`,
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
            period={`Paid Last ${rangeDays} Days`}
            khr={fmtKHR(kpiTotals.Paid.khr)}
            usd={fmtUSD(kpiTotals.Paid.usd)}
            active={activeKpi === "Paid"}
            onClick={() => { setActiveKpi("Paid"); setPage(1) }}
          />
        </div>
      </div>
      )}

      {/* Type Filter + Search */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-6">
            {(["all", "tax", "commercial"] as const).map((type) => {
              const selected = typeFilter === type
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => { setTypeFilter(type); setPage(1) }}
                  className="flex items-center gap-2 group"
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors",
                      selected ? "border-[#0069B9] bg-[#0069B9]" : "border-gray-400 bg-white group-hover:border-gray-500"
                    )}
                  >
                    {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                  <span className={cn("text-sm font-semibold", selected ? "text-gray-900" : "text-gray-700")}>
                    {type === "all" ? t("invoice.all") : type === "tax" ? t("invoice.tax") : t("invoice.commercial")}
                  </span>
                </button>
              )
            })}
          </div>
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

      <BulkActionBar
        selectedCount={selectedCount}
        onCopy={selectedCount === 1 ? handleCopy : undefined}
        onDownload={handleDownloadSelected}
        downloadLabelKey="invoice.download"
        setCategorySlot={
          <Button variant="ghost" size="sm" onClick={handleSend} className="text-blue-700 hover:text-blue-800">
            <Send className="h-4 w-4 mr-1" /> {t("invoice.send")}
          </Button>
        }
      />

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
        className="flex-1 min-h-0 flex flex-col"
        tableFooter={
          (khrRows > 0 || usdRows > 0) ? (
            <>
              {khrRows > 0 && (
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
                  <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{khrRows} {t("common.transactions")}</td>
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px", fontWeight: 700, textAlign: "left", whiteSpace: "nowrap" }}>
                    {formatKHR(sumKHR)}
                  </td>
                  <td colSpan={999} />
                </tr>
              )}
              {usdRows > 0 && (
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
                  <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{usdRows} {t("common.transactions")}</td>
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px" }} />
                  <td style={{ padding: "12px 7px", fontWeight: 700, textAlign: "left", whiteSpace: "nowrap" }}>
                    {formatUSD(sumUSD)}
                  </td>
                  <td colSpan={999} />
                </tr>
              )}
            </>
          ) : null
        }
      />

      <PaginationBar page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1) }} />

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

      <UploadModal
        open={showUpload}
        onOpenChange={setShowUpload}
        title="Upload Invoice"
        acceptedTypes={[".xlsx", ".csv", ".pdf"]}
        onUpload={async (file) => {
          await new Promise(r => setTimeout(r, 800))
          toast.success(`Imported ${file.name}`)
        }}
      />

      {(() => {
        const sel = filtered.filter((_, idx) => rowSelection[String(idx)])
        const first = sel[0]
        if (!first) return null
        const typeLabel = first.type === "tax" ? "Tax Invoice" : "Commercial Invoice"
        const bodyLines = [
          `Dear ${first.contactName},`,
          ``,
          `${typeLabel} arrived from ${companyName},`,
          ``,
          `• Document Type : ${typeLabel}`,
          `• Document No.  : ${first.invoiceNo}`,
          `• Issue Date    : ${first.issueDate}`,
          `• Amount        : ${first.currency === "USD" ? "$" : "R"}${first.total.toLocaleString(undefined, { minimumFractionDigits: first.currency === "USD" ? 2 : 0 })}`,
          ``,
          `Please review the attached document.`,
        ].join("\n")
        return (
          <SendEmailDialog
            open={showSendConfirm}
            onOpenChange={setShowSendConfirm}
            documentType={typeLabel}
            documentNo={first.invoiceNo}
            contactId={first.contactId}
            recipientName={first.contactName}
            defaultSubject={`Issued ${typeLabel} ${first.invoiceNo} to ${first.contactName}.`}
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
