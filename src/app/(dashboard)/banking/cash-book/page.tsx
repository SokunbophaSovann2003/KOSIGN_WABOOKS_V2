"use client"

import { useState, useCallback, useMemo } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { useTranslation } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { KpiCard } from "@/components/shared/KpiCard"
import { SummaryFooter } from "@/components/shared/SummaryFooter"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { getCashBookColumns } from "@/components/cash-book/CashBookTable"
import { CashBookEntryDialog } from "@/components/cash-book/CashBookEntryDialog"
import { CashBookDetailDialog } from "@/components/cash-book/CashBookDetailDialog"
import { useCashBookStore } from "@/stores/cashBookStore"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Download, Printer, LayoutDashboard, Eye, EyeOff, ChevronDown } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { BulkActionBar } from "@/components/shared/BulkActionBar"
import { cn } from "@/lib/utils"
import { exportCashBookToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { Users } from "lucide-react"
import { format, parseISO, isWithinInterval } from "date-fns"
import { toast } from "sonner"
import { applyCashBookContactBalance, applyExpenseAttachmentStatus } from "@/lib/utils/cashFlowLink"
import { formatKHR, formatUSD } from "@/lib/utils/currency"
import type { CashBookEntry } from "@/types/cashBook.types"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"

const DEFAULT_CASHBOOK_VIEW_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "referenceNo", label: "Reference", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "purposeAccount", label: "Purpose/Account", visible: true },
  { id: "debit", label: "Debit", visible: true },
  { id: "credit", label: "Credit", visible: true },
  { id: "balance", label: "Balance", visible: true },
  { id: "author", label: "Author", visible: true },
  { id: "lastModifiedAt", label: "Last modified", visible: true },
  { id: "actions", label: "Actions", visible: true },
]

export default function CashBookPage() {
  const { t } = useTranslation()
  const [activeCurrency, setActiveCurrency] = useState<"USD" | "KHR">("USD")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_cashbook_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_cashbook_filter_date_to", null)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_cashbook_view_setting", DEFAULT_CASHBOOK_VIEW_COLUMNS)
  )
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CashBookEntry | null>(null)
  const [initialEntryType, setInitialEntryType] = useState<"credit" | "debit">("credit")
  const [viewEntry, setViewEntry] = useState<CashBookEntry | null>(null)
  const [kpiFilter, setKpiFilter] = useState<"all" | "debit" | "credit">("all")
  const [selectedAuthors, setSelectedAuthors] = useState<Set<string>>(new Set())
  const [dashboardVisible, setDashboardVisible] = useState(true)

  const allEntries = useCashBookStore((s) => s.entries)
  const deleteEntry = useCashBookStore((s) => s.deleteEntry)
  const deleteAdvanceTx = useCashAdvancesStore((s) => s.deleteTransaction)
  const showConfirm = useConfirmStore((s) => s.show)

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach((col) => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  const inDateRange = useCallback((e: CashBookEntry) => {
    if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return true
    if (!dateFrom && !dateTo) return true
    const d = parseISO(e.date)
    if (dateFrom && dateTo) return isWithinInterval(d, { start: dateFrom, end: dateTo })
    if (dateFrom) return d >= dateFrom
    if (dateTo) return d <= dateTo
    return true
  }, [dateFrom, dateTo])

  const data = useMemo<CashBookEntry[]>(() => {
    const all = allEntries
      .filter((e) => e.currency === activeCurrency)
      .sort((a, b) => {
        const pinOrder = (e: CashBookEntry) =>
          e.entryType === "opening_balance" ? 0 : e.entryType === "closing_balance" ? 1 : 2
        const pa = pinOrder(a), pb = pinOrder(b)
        if (pa !== pb) return pa - pb
        if (a.date !== b.date) return a.date.localeCompare(b.date)
        return a.createdAt.localeCompare(b.createdAt)
      })

    const dateFiltered = all.filter(inDateRange)

    const authorFiltered = selectedAuthors.size === 0
      ? dateFiltered
      : dateFiltered.filter((e) => {
          if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return true
          return selectedAuthors.has(e.author)
        })

    if (kpiFilter === "all") return authorFiltered
    return authorFiltered.filter((e) => {
      if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return true
      return kpiFilter === "debit" ? e.debit > 0 : e.credit > 0
    })
  }, [allEntries, activeCurrency, inDateRange, kpiFilter, selectedAuthors])

  const allAuthors = useMemo(() => {
    const set = new Set<string>()
    for (const e of allEntries) {
      if (e.entryType === "opening_balance" || e.entryType === "closing_balance") continue
      if (e.author) set.add(e.author)
    }
    return Array.from(set).sort()
  }, [allEntries])

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length

  const handleBulkDelete = useCallback(async () => {
    const selectedIds = Object.keys(rowSelection)
      .filter((k) => rowSelection[k])
      .map((k) => data[Number(k)]?.id)
      .filter((id): id is string => !!id)
    const deletable = selectedIds.filter((id) => {
      const e = data.find((x) => x.id === id)
      return e && e.entryType !== "opening_balance" && e.entryType !== "closing_balance" && !e.sourceRef
    })
    if (deletable.length === 0) {
      toast.error("Selected entries cannot be deleted (linked or system entries)")
      return
    }
    const confirmed = await showConfirm(`Delete ${deletable.length} entr${deletable.length === 1 ? "y" : "ies"}?`)
    if (!confirmed) return
    deletable.forEach((id) => {
      const e = data.find((x) => x.id === id)
      if (e?.contactId && (e.entryType === "credit" || e.entryType === "debit")) {
        applyCashBookContactBalance(e.contactId, e.entryType, e.credit || e.debit, "reverse")
      }
      if (e?.linkedAdvanceLedgerId && e?.linkedAdvanceTxId) {
        deleteAdvanceTx(e.linkedAdvanceLedgerId, e.linkedAdvanceTxId)
      }
      if (e?.attachedExpense) {
        applyExpenseAttachmentStatus(e.attachedExpense.kind, e.attachedExpense.id, "reverse")
      }
      deleteEntry(id)
    })
    setRowSelection({})
    toast.success(`${deletable.length} entr${deletable.length === 1 ? "y" : "ies"} deleted`)
  }, [rowSelection, data, deleteEntry, showConfirm])

  const handleEdit = useCallback((entry: CashBookEntry) => {
    setEditing(entry)
    setDialogOpen(true)
  }, [])

  const handleDelete = useCallback(async (entry: CashBookEntry) => {
    if (entry.sourceRef) {
      toast.error("This entry is linked to a source document and cannot be deleted directly.")
      return
    }
    const confirmed = await showConfirm(`Delete entry "${entry.referenceNo}"?`)
    if (!confirmed) return
    if (entry.contactId && (entry.entryType === "credit" || entry.entryType === "debit")) {
      applyCashBookContactBalance(entry.contactId, entry.entryType, entry.credit || entry.debit, "reverse")
    }
    if (entry.linkedAdvanceLedgerId && entry.linkedAdvanceTxId) {
      deleteAdvanceTx(entry.linkedAdvanceLedgerId, entry.linkedAdvanceTxId)
    }
    if (entry.attachedExpense) {
      applyExpenseAttachmentStatus(entry.attachedExpense.kind, entry.attachedExpense.id, "reverse")
    }
    deleteEntry(entry.id)
    toast.success("Entry deleted")
  }, [deleteEntry, showConfirm])

  const columns = getCashBookColumns(activeCurrency, t, { onEdit: handleEdit, onDelete: handleDelete })

  const dataSummary = useMemo(() => {
    let totalDebit = 0, totalCredit = 0, txCount = 0
    for (const e of data) {
      if (e.entryType === "opening_balance" || e.entryType === "closing_balance") continue
      totalDebit += e.debit
      totalCredit += e.credit
      txCount++
    }
    return { totalDebit, totalCredit, txCount }
  }, [data])
  const { totalDebit, totalCredit } = dataSummary

  const kpiData = useMemo(() => {
    const acc = {
      totalCount: 0,
      debitCount: 0,
      creditCount: 0,
      totals: { khr: 0, usd: 0 },
      debits: { khr: 0, usd: 0 },
      credits: { khr: 0, usd: 0 },
    }
    for (const e of allEntries) {
      if (e.entryType === "opening_balance" || e.entryType === "closing_balance") continue
      if (!inDateRange(e)) continue
      const isKhr = e.currency === "KHR"
      const bucketKey = isKhr ? "khr" : "usd"
      acc.totalCount++
      acc.totals[bucketKey] += e.debit + e.credit
      if (e.debit > 0) {
        acc.debitCount++
        acc.debits[bucketKey] += e.debit
      }
      if (e.credit > 0) {
        acc.creditCount++
        acc.credits[bucketKey] += e.credit
      }
    }
    return acc
  }, [allEntries, inDateRange])

  const handleExport = useCallback(() => {
    const to = dateTo ?? new Date()
    const from = dateFrom ?? (() => {
      const d = new Date(to)
      d.setFullYear(d.getFullYear() - 1)
      return d
    })()
    exportCashBookToExcel(
      data,
      `Cash Book_${format(new Date(), "ddMMyyyy")}.xlsx`,
      activeCurrency,
      { from, to }
    )
  }, [data, activeCurrency, dateFrom, dateTo])

  const handlePrint = useCallback(() => {
    printTable("Cash Book", `Currency: ${activeCurrency}`)
  }, [activeCurrency])

  const handleAdd = (type: "credit" | "debit") => {
    setEditing(null)
    setInitialEntryType(type)
    setDialogOpen(true)
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <PageHeader
          title={t("cashBook.title")}
          description={t("cashBook.subtitle")}
        />
        <Button
          variant={dashboardVisible ? "default" : "outline"}
          size="sm"
          className={cn(
            "h-[30px] text-xs gap-1.5",
            dashboardVisible && "bg-[#0069B9] hover:bg-[#0057A0]"
          )}
          onClick={() => setDashboardVisible((v) => !v)}
          title={dashboardVisible ? "Hide KPI cards" : "Show KPI cards"}
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          Dashboard
          {dashboardVisible
            ? <Eye className="h-3.5 w-3.5" />
            : <EyeOff className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {dashboardVisible && (
      <div className="grid grid-cols-3 gap-4 mb-4">
        <KpiCard
          label="Total Transactions"
          count={kpiData.totalCount}
          khr={formatKHR(kpiData.totals.khr)}
          usd={formatUSD(kpiData.totals.usd)}
          active={kpiFilter === "all"}
          onClick={() => setKpiFilter("all")}
        />
        <KpiCard
          label="Total Debit"
          count={kpiData.debitCount}
          variant="danger"
          khr={formatKHR(kpiData.debits.khr)}
          usd={formatUSD(kpiData.debits.usd)}
          active={kpiFilter === "debit"}
          onClick={() => setKpiFilter("debit")}
        />
        <KpiCard
          label="Total Credits"
          count={kpiData.creditCount}
          variant="success"
          khr={formatKHR(kpiData.credits.khr)}
          usd={formatUSD(kpiData.credits.usd)}
          active={kpiFilter === "credit"}
          onClick={() => setKpiFilter("credit")}
        />
      </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <Tabs value={activeCurrency} onValueChange={(v) => setActiveCurrency(v as "USD" | "KHR")}>
          <TabsList>
            <TabsTrigger value="USD">USD ($)</TabsTrigger>
            <TabsTrigger value="KHR">KHR (R)</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs">
                <Users className="h-3.5 w-3.5 mr-1.5" />
                {selectedAuthors.size === 0
                  ? "All Users"
                  : selectedAuthors.size === 1
                    ? Array.from(selectedAuthors)[0].split("@")[0]
                    : `${Array.from(selectedAuthors)[0].split("@")[0]} +${selectedAuthors.size - 1}`}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-0">
              <div className="border-b px-3 py-2 flex items-center justify-between">
                <p className="text-xs font-medium text-gray-700">Filter by Author</p>
                {selectedAuthors.size > 0 && (
                  <button
                    type="button"
                    className="text-[11px] text-blue-600 hover:underline"
                    onClick={() => setSelectedAuthors(new Set())}
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto py-1">
                {allAuthors.length === 0 && (
                  <p className="px-3 py-4 text-xs text-gray-400 text-center">No authors</p>
                )}
                {allAuthors.map((author) => {
                  const checked = selectedAuthors.has(author)
                  return (
                    <button
                      key={author}
                      type="button"
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-gray-50 cursor-pointer"
                      onClick={() => {
                        const next = new Set(selectedAuthors)
                        if (checked) next.delete(author)
                        else next.add(author)
                        setSelectedAuthors(next)
                      }}
                    >
                      <Checkbox checked={checked} onCheckedChange={() => {}} />
                      <span className="text-xs text-gray-700 truncate" title={author}>{author}</span>
                    </button>
                  )
                })}
              </div>
            </PopoverContent>
          </Popover>
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, to) => { setDateFrom(f); setDateTo(to) }}
          />
          <ViewSetting
            columns={viewColumns}
            storageKey="wabooks_cashbook_view_setting"
            defaultColumns={DEFAULT_CASHBOOK_VIEW_COLUMNS}
            onApply={setViewColumns}
          />
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" /> {t("cashBook.exportExcel")}
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-1" /> {t("cashBook.print")}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]">
                <Plus className="h-4 w-4 mr-1" /> {t("cashBook.addEntry")}
                <ChevronDown className="h-3.5 w-3.5 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleAdd("credit")}>
                Credit (Cash In)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAdd("debit")}>
                Debit (Cash Out)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <BulkActionBar
        selectedCount={selectedCount}
        onDelete={handleBulkDelete}
      />
      <DataTable
        columns={columns}
        data={data}
        pageSize={50}
        columnVisibility={columnVisibility}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        onRowClick={(entry) => setViewEntry(entry)}
      />

      <SummaryFooter
        totalKHR={activeCurrency === "KHR" ? totalCredit - totalDebit : 0}
        totalUSD={activeCurrency === "USD" ? totalCredit - totalDebit : 0}
        transactionCount={dataSummary.txCount}
      />

      <CashBookEntryDialog
        open={dialogOpen}
        onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null) }}
        currency={activeCurrency}
        editing={editing}
        initialType={initialEntryType}
      />

      <CashBookDetailDialog
        open={!!viewEntry}
        onOpenChange={(o) => { if (!o) setViewEntry(null) }}
        entry={viewEntry}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  )
}
