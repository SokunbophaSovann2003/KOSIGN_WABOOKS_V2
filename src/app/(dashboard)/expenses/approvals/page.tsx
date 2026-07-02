"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { DEFAULT_FILTER_RANGE } from "@/lib/utils/dateRange"
import { ApprovalDrawer } from "@/components/expenses/ApprovalDrawer"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowUpDown, FileText, Paperclip, CheckCircle, Eye, EyeOff, FileSpreadsheet, Printer, Trash2 } from "lucide-react"
import { useConfirmStore } from "@/stores/confirmStore"
import { KpiCard, MergedKpiCard } from "@/components/shared/KpiCard"
import { formatKHR, formatUSD } from "@/lib/utils/currency"
import { mockApprovals, saveApprovals, type Approval } from "@/lib/mockData/approvals.mock"
import { mockBills, saveBills } from "@/lib/mockData/bills.mock"
import { mockReceipts, saveReceipts } from "@/lib/mockData/receipts.mock"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { RowMemoButton } from "@/components/shared/RowMemoButton"
import { cn } from "@/lib/utils"
import { exportApprovalsToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import { toast } from "@/lib/ui/app-toast"
import { useRouter } from "next/navigation"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { CashAdvanceRequestDialog } from "@/components/cash-advances/CashAdvanceRequestDialog"
import type { CashAdvanceLedger, CashAdvanceRequest } from "@/types/cashAdvances.types"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { useAuthStore } from "@/stores/authStore"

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

  // Approval print template — driven by Section 3 "Approval" settings in Environment Setting,
  // so the printed voucher matches the live preview shown there (logo, blocks, column labels,
  // signers, date row, drafter).
  const useApprovalTableForApproval = useInvoiceSettingsStore((s) => s.useApprovalTableForApproval)
  const approvalBlocksSetting = useInvoiceSettingsStore((s) => s.approvalBlocks)
  const approvalColumnLabels = useInvoiceSettingsStore((s) => s.approvalColumnLabels)
  const approvalSigners = useInvoiceSettingsStore((s) => s.approvalSigners)
  const displayLogoOnApproval = useInvoiceSettingsStore((s) => s.displayLogoOnApproval)
  const displayDrafterOnApproval = useInvoiceSettingsStore((s) => s.displayDrafterOnApproval)
  // Print date in the footer stays governed by the Reports print-date toggle.
  const reportShowPrintDate = useInvoiceSettingsStore((s) => s.reportShowPrintDate)
  const companyLogoUrl = useCompanyProfileStore((s) => s.logoUrl)

  // Role-based visibility — Administrators see (and control) every request; everyone else
  // sees only the approvals they themselves requested. (root §7: reproduce auth branching.)
  const currentUser = useAuthStore((s) => s.user)
  const isAdmin = currentUser?.role === "Administrator"
  const canSeeRequestor = useCallback(
    (requestor: string) => isAdmin || requestor.trim().toLowerCase() === (currentUser?.name ?? "").trim().toLowerCase(),
    [isAdmin, currentUser]
  )

  const [showKpiCards, setShowKpiCards] = usePersistedState<boolean>("wabooks_approvals_show_kpi", true)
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
  // Effective print format: the snapshot frozen on the approval at creation, or — for legacy/seed
  // records created before snapshots existed — the current live settings as a fallback.
  const pf = selectedApproval?.printFormat
  const printUseTable = pf ? pf.useApprovalTable : useApprovalTableForApproval
  const printBlocks = Math.max(1, Math.min(5, pf ? pf.blocks : approvalBlocksSetting))
  const printColumns = Array.from({ length: printBlocks }, (_, i) => (pf?.columnLabels ?? approvalColumnLabels)[i] || t("approvals.print.blockN", { n: i + 1 }))
  const printSigners = pf?.signers ?? approvalSigners
  const printShowLogo = pf ? pf.showLogo : displayLogoOnApproval
  const printShowDrafter = pf ? pf.showDrafter : displayDrafterOnApproval
  // Deep link: /expenses/approvals?view=<documentNo> opens that approval's drawer.
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const view = params.get("view")
    if (!view) return
    const match = mockApprovals.find((a) => a.documentNo === view)
    if (match) {
      setSelectedApproval(match)
      setDrawerOpen(true)
    }
    params.delete("view")
    const qs = params.toString()
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""))
  }, [])
  const [caRequestDialog, setCaRequestDialog] = useState<{ ledger: CashAdvanceLedger; request: CashAdvanceRequest } | null>(null)
  const [activeKpi, setActiveKpi] = usePersistedState<string>("wabooks_approvals_filter_kpi", "all")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_approvals_filter_date_from", DEFAULT_FILTER_RANGE.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_approvals_filter_date_to", DEFAULT_FILTER_RANGE.toIso)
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

  const viewColumnLabelKey: Record<string, string> = {
    documentType: "approvals.columns.documentType",
    documentNo: "approvals.columns.documentNo",
    subject: "approvals.columns.subject",
    expensesKHR: "approvals.columns.expensesKHR",
    expensesUSD: "approvals.columns.expensesUSD",
    date: "approvals.columns.date",
    scheduledDate: "approvals.columns.scheduledDate",
    requestor: "approvals.columns.requestor",
  }

  const localizedViewColumns = useMemo(
    () =>
      viewColumns.map((col) => ({
        ...col,
        label: viewColumnLabelKey[col.id] ? t(viewColumnLabelKey[col.id] as TranslationKey) : col.label,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewColumns, t]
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
        status: req.status === "Approved" ? "Approved" : "Pending",
        description: req.description ?? "",
        lineItems: [],
        attachments: [],
      }))
    )
  }, [allLedgers])

  const dateScoped = useMemo(
    () => approvals.filter((a) => canSeeRequestor(a.requestor) && inDateRange(a.date)),
    [approvals, inDateRange, canSeeRequestor]
  )

  const kpiTotals = useMemo(() => {
    const acc: Record<string, { count: number; khr: number; usd: number }> = {
      all: { count: 0, khr: 0, usd: 0 },
      Pending: { count: 0, khr: 0, usd: 0 },
      Approved: { count: 0, khr: 0, usd: 0 },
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
      if (!canSeeRequestor(r.requestor)) return false
      if (!inDateRange(r.date)) return false
      if (activeKpi !== "all" && r.status !== activeKpi) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.documentNo.toLowerCase().includes(q) && !r.subject.toLowerCase().includes(q) && !r.requestor.toLowerCase().includes(q)) return false
      }
      return true
    })
    return [...filtered, ...caFiltered]
  }, [filtered, caRows, inDateRange, activeKpi, search, canSeeRequestor])

  const totalKHR = allFiltered.reduce((s, a) => s + a.expensesKHR, 0)
  const totalUSD = allFiltered.reduce((s, a) => s + a.expensesUSD, 0)
  const khrCount = allFiltered.filter(a => a.expensesKHR > 0).length
  const usdCount = allFiltered.filter(a => a.expensesUSD > 0).length
  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k]).length

  const handleSearch = useCallback((v: string) => { setSearch(v); setPage(1) }, [])
  const handleSave = useCallback((a: Approval) => { setApprovals(prev => [a, ...prev]) }, [])
  const handleUpdate = useCallback((a: Approval) => { setApprovals(prev => prev.map(x => x.id === a.id ? a : x)) }, [setApprovals])
  const handleDeleteOne = useCallback((id: string) => { setApprovals(prev => prev.filter(x => x.id !== id)) }, [setApprovals])

  const handleExport = useCallback(() => {
    if (filtered.length === 0) {
      toast.error(t("approvals.toastNoExport"))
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, dateFrom, dateTo])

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
    const selectedApprovals = filtered.filter((_, idx) => rowSelection[String(idx)]).filter((a) => !a.id.startsWith("ca_req__"))
    const deletable = selectedApprovals.filter((a) => a.status !== "Approved")
    const blocked = selectedApprovals.length - deletable.length
    if (blocked > 0) toast.warning(t("approvals.toastBlockedDelete", { n: blocked }))
    if (deletable.length === 0) return
    const confirmed = await showConfirm(t("approvals.confirmDelete", { n: deletable.length }))
    if (!confirmed) return
    const selectedIds = new Set(deletable.map((a) => a.id))
    rollbackSourceDocs(deletable)
    setApprovals((prev) => prev.filter((a) => !selectedIds.has(a.id)))
    setRowSelection({})
    toast.success(t("approvals.toastDeleted", { n: deletable.length }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCount, showConfirm, filtered, rowSelection, rollbackSourceDocs, setApprovals])

  const handlePrint = useCallback(() => { window.print() }, [])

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
    setSelectedApproval(a)
    setDrawerOpen(true)
  }

  const columns: ColumnDef<Approval>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={v => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => {
        if (row.original.id.startsWith("ca_req__")) return null
        if (row.original.status === "Approved") return null
        return <Checkbox checked={row.getIsSelected()} onCheckedChange={v => row.toggleSelected(!!v)} onClick={e => e.stopPropagation()} />
      },
      enableSorting: false, enableHiding: false, size: 40,
      meta: { minWidth: "40px" },
    },
    { accessorKey: "documentType", header: t("approvals.columns.documentType"), cell: ({ row }) => <span className="text-sm">{row.original.documentType}</span>, meta: { minWidth: "120px" } },
    {
      accessorKey: "documentNo",
      header: ({ column }) => <Button variant="ghost" className="-ml-4 h-[30px] text-sm font-bold" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{t("approvals.columns.documentNo")} <ArrowUpDown className="ml-1 h-3 w-3" /></Button>,
      cell: ({ row }) => <span className="text-sm font-mono text-[#0069B9]">{row.original.documentNo}</span>,
      meta: { minWidth: "150px" },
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
        row.original.status === "Approved" ? (
          <CheckCircle className="h-4 w-4 text-green-500" aria-label={t("approvals.approve")} />
        ) : null,
      enableSorting: false,
      enableHiding: false,
      meta: { minWidth: "32px" },
    },
  ], [t])

  return (
    <>
    {/* §4.6 Option A — print voucher, mounted as sibling outside modal stacking context */}
    {selectedApproval && (
      <div id="print-root" className="hidden print:block" style={{ fontFamily: 'Arial, sans-serif', fontSize: 11, color: "#000", padding: "20px 32px" }}>

        {/* ── HEADER: logo (left) + signature table (right) — driven by the Approval settings ── */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          {/* Logo — shown/hidden by "Display your company logo when printing the Approval" */}
          {printShowLogo ? (
            companyLogoUrl
              ? <img src={companyLogoUrl} alt={t("approvals.print.companyLogo")} style={{ height: 56, width: "auto", objectFit: "contain" }} />
              : <div style={{ fontWeight: 900, fontSize: 52, color: "#0069B9", fontFamily: "serif", fontStyle: "italic", lineHeight: 1, letterSpacing: -2 }}><span style={{ fontSize: 36 }}>C</span>W</div>
          ) : <div />}
          {/* Signature table — only when "Use Approval Table for Approval" is on; blocks + labels + signers from the approval's frozen format */}
          {printUseTable && (
            <table style={{ borderCollapse: "collapse", fontSize: 11, tableLayout: "fixed", width: printBlocks * 110 }}>
              <thead>
                <tr>
                  {printColumns.map((h, i) => (
                    <th key={i} style={{ border: "1px solid #999", padding: "6px 16px", fontWeight: 600, textAlign: "center", background: "#f9f9f9", width: 110 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Names row — first column is this document's requestor; the rest follow the frozen signers */}
                <tr>
                  {printColumns.map((_, i) => (
                    <td key={i} style={{ border: "1px solid #999", padding: "8px 16px", textAlign: "center", height: 32 }}>
                      {i === 0 ? selectedApproval.requestor : (printSigners[i] || "")}
                    </td>
                  ))}
                </tr>
                {/* Date row — blank date line for each signer, matching the Approval settings preview */}
                <tr>
                  {printColumns.map((_, i) => (
                    <td key={i} style={{ border: "1px solid #999", padding: "6px 16px", textAlign: "center", color: "#888" }}>/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/</td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>

        {/* ── TITLE ── */}
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: 16, marginBottom: 16 }}>
          {selectedApproval.payrollPayload ? t("approvals.print.titlePayroll") : t("approvals.print.title")}
        </div>

        {/* ── DOCUMENT NO + REQUESTOR ── */}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 6 }}>
          <span>{t("approvals.columns.documentNo")} <strong>{selectedApproval.documentNo}</strong></span>
          <span>{t("approvals.columns.requestor")} <strong>{selectedApproval.requestor}</strong></span>
        </div>

        {/* ── INFO TABLE: Subject + dates + description ── */}
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, marginBottom: 10 }}>
          <tbody>
            <tr>
              <td style={{ border: "1px solid #ccc", padding: "6px 10px", width: 90, fontWeight: 400 }}>{t("approvals.columns.subject")}</td>
              <td style={{ border: "1px solid #ccc", padding: "6px 10px", width: "30%" }}>{selectedApproval.subject}</td>
              <td style={{ border: "1px solid #ccc", padding: "6px 10px", width: "30%" }}>{t("approvals.print.requestedDate")}: {selectedApproval.requestedDate}</td>
              <td style={{ border: "1px solid #ccc", padding: "6px 10px" }}>{t("approvals.columns.scheduledDate")}: {selectedApproval.scheduledDate}</td>
            </tr>
            <tr>
              <td style={{ border: "1px solid #ccc", padding: "6px 10px" }}>{t("approvals.print.description")}</td>
              <td colSpan={3} style={{ border: "1px solid #ccc", padding: "6px 10px", height: 48 }}>{selectedApproval.description}</td>
            </tr>
          </tbody>
        </table>

        {/* ── PAYROLL BREAKDOWN or LINE ITEMS ── */}
        {selectedApproval.payrollPayload ? (
          <>
            <div style={{ fontSize: 11, marginBottom: 6 }}>{t("approvals.print.totalTransactions", { n: selectedApproval.payrollPayload.employeeCount })}</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
              <thead>
                <tr>
                  <th colSpan={2} style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "left", fontWeight: 700 }}>{t("approvals.print.details")}</th>
                  <th style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "right", fontWeight: 700 }}>{t("approvals.print.amount")}</th>
                </tr>
              </thead>
              <tbody>
                {/* Basic Salary & Allowances group */}
                {selectedApproval.payrollPayload.breakdown.earnings.map((e, i) => (
                  <tr key={i}>
                    {i === 0 && (
                      <td rowSpan={selectedApproval.payrollPayload!.breakdown.earnings.length + 1} style={{ border: "1px solid #ccc", padding: "7px 10px", verticalAlign: "top" }}>{t("approvals.print.basicSalaryAndAllowances")}</td>
                    )}
                    <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>{e.label}</td>
                    <td style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "right" }}>${e.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>{t("approvals.print.total")}</td>
                  <td style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "right" }}>${selectedApproval.payrollPayload.totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                {/* Deductions group */}
                {selectedApproval.payrollPayload.breakdown.deductions.map((d, i) => (
                  <tr key={i}>
                    {i === 0 && (
                      <td rowSpan={selectedApproval.payrollPayload!.breakdown.deductions.length + 1} style={{ border: "1px solid #ccc", padding: "7px 10px", verticalAlign: "top" }}>{t("approvals.print.deductions")}</td>
                    )}
                    <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>{d.label}</td>
                    <td style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "right" }}>${d.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>{t("approvals.print.totalDeductions")}</td>
                  <td style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "right" }}>${selectedApproval.payrollPayload.totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                {/* Net Salary — spans group+detail columns */}
                <tr>
                  <td colSpan={2} style={{ border: "1px solid #ccc", padding: "7px 10px", fontWeight: 700 }}>{t("approvals.print.netSalary")}</td>
                  <td style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "right", fontWeight: 700 }}>${selectedApproval.payrollPayload.netSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </>
        ) : (
          <>
            {/* KHR/USD totals text */}
            <div style={{ fontSize: 11, marginBottom: 4 }}>
              KHR: {t("approvals.print.totalTransactions", { n: selectedApproval.lineItems.length })} / <strong>KHR {selectedApproval.totalAmountKHR > 0 ? `R${selectedApproval.totalAmountKHR.toLocaleString()}` : "R0"}</strong>
            </div>
            <div style={{ fontSize: 11, marginBottom: 8 }}>
              USD: {t("approvals.print.totalTransactions", { n: selectedApproval.lineItems.length })} / <strong>USD ${selectedApproval.totalAmountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
            </div>
            {/* Line items: Name | Amount | Purpose | Description */}
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
              <thead>
                <tr>
                  {[t("approvals.print.name"), t("approvals.print.amount"), t("approvals.print.purpose"), t("approvals.print.description")].map(h => (
                    <th key={h} style={{ border: "1px solid #ccc", padding: "7px 10px", textAlign: "left", fontWeight: 700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedApproval.lineItems.length === 0
                  ? <tr><td colSpan={4} style={{ border: "1px solid #ccc", padding: "8px", textAlign: "center", color: "#999" }}>—</td></tr>
                  : selectedApproval.lineItems.map((li) => (
                    <tr key={li.id}>
                      <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>{li.contact || "—"}</td>
                      <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>
                        {li.amountUSD > 0 ? `$${li.amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : `R${li.amountKHR.toLocaleString()}`}
                      </td>
                      <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>{li.purposeAccount}</td>
                      <td style={{ border: "1px solid #ccc", padding: "7px 10px" }}>{li.description}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </>
        )}

        {/* Footer — drafter (Approval setting) on the left, print date (Reports setting) on the right */}
        {(printShowDrafter || reportShowPrintDate) && (
          <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", fontSize: 9, color: "#9CA3AF", borderTop: "1px solid #e5e7eb", paddingTop: 6 }}>
            <span>{printShowDrafter ? `${t("approvals.print.draftedBy")}: ${selectedApproval.requestor}` : ""}</span>
            <span>{reportShowPrintDate ? `${t("approvals.print.printed")}: ${new Date().toLocaleDateString("en-GB").replace(/\//g, "-")}` : ""}</span>
          </div>
        )}
      </div>
    )}
    <div className="print:hidden">
      <PageHeader
        title={t("approvals.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowKpiCards(v => !v)} className="border-[#0069B9] hover:bg-[#0069B9]/5">
              {t("approvals.dashboard")} {showKpiCards ? <Eye className="h-4 w-4 ml-1" /> : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting columns={localizedViewColumns} storageKey="wabooks_approvals_view_setting" defaultColumns={DEFAULT_APPROVAL_VIEW_COLUMNS} onApply={setViewColumns} />
            <Button variant="ghost" size="icon" onClick={handleExport} title={t("approvals.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={openNew}>
              {t("approvals.add")}
            </Button>
          </>
        }
      />

      {/* KPI Cards */}
      {showKpiCards && (
        <div className="flex flex-wrap gap-4 mb-4">
          <div className="w-[274px]">
            <KpiCard
              label={t("approvals.kpiAll")}
              count={kpiTotals.all.count}
              variant="info"
              khr={kpiTotals.all.khr > 0 ? formatKHR(kpiTotals.all.khr) : undefined}
              usd={formatUSD(kpiTotals.all.usd)}
              active={activeKpi === "all"}
              onClick={() => { setActiveKpi("all"); setPage(1) }}
            />
          </div>
          <div className="w-[548px]">
            <MergedKpiCard
              left={{
                label: t("approvals.kpiPending"),
                count: kpiTotals.Pending.count,
                variant: "warning",
                khr: kpiTotals.Pending.khr > 0 ? formatKHR(kpiTotals.Pending.khr) : undefined,
                usd: formatUSD(kpiTotals.Pending.usd),
                active: activeKpi === "Pending",
                onClick: () => { setActiveKpi("Pending"); setPage(1) },
              }}
              right={{
                label: t("approvals.kpiApproved"),
                count: kpiTotals.Approved.count,
                variant: "success",
                khr: kpiTotals.Approved.khr > 0 ? formatKHR(kpiTotals.Approved.khr) : undefined,
                usd: formatUSD(kpiTotals.Approved.usd),
                active: activeKpi === "Approved",
                onClick: () => { setActiveKpi("Approved"); setPage(1) },
              }}
            />
          </div>
        </div>
      )}

      {/* Filter + Bulk Actions — single row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={selectedCount === 0} onClick={handleDelete} className="h-8 px-3 text-sm font-semibold border-[#CB0D0D] !text-[#CB0D0D] hover:bg-red-50 hover:!text-[#CB0D0D] disabled:opacity-40 disabled:!border-gray-300 disabled:!text-gray-800">
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> {t("common.delete")}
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
        <SearchInput placeholder={t("approvals.search")} onSearch={handleSearch} className="w-56" initialValue={search} />
      </div>
      <DataTable
        columns={columns} data={allFiltered} rowSelection={rowSelection} onRowSelectionChange={setRowSelection} onRowClick={openDetail} pageSize={pageSize} columnVisibility={columnVisibility} sorting={sorting} onSortingChange={setSorting}
        emptyState={
          <div className="leading-relaxed">
            {t("approvals.emptyTitle")}
            <br />
            {t("approvals.emptyHintPrefix")} <span className="text-[#0069B9]">{t("approvals.emptyHintAction")}</span> {t("approvals.emptyHintSuffix")}
          </div>
        }
        footerData={{
          firstAmountColId: "expensesKHR",
          labelColId: "documentType",
          countColId: "documentNo",
          amountAlign: "left",
            labelSticky: false,
            stickyBottom: true,
            bottomOffset: 56,
          khr: { count: khrCount, cells: [{ colId: "expensesKHR", value: formatKHR(totalKHR) }] },
          usd: { count: usdCount, cells: [{ colId: "expensesUSD", value: formatUSD(totalUSD) }] },
        }}
      />

      <V1Pagination page={page} pageSize={pageSize} totalItems={allFiltered.length} onPageChange={setPage} onPageSizeChange={s => { setPageSize(s); setPage(1) }} />

      <ApprovalDrawer open={drawerOpen} onClose={() => { setDrawerOpen(false); setSelectedApproval(null) }} approval={selectedApproval} onSave={handleSave} onUpdate={handleUpdate} onDelete={handleDeleteOne} />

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
    </div>{/* end print:hidden */}
    </>
  )
}

