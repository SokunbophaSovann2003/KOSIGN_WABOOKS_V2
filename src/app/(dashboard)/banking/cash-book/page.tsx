"use client"

import { useState, useCallback, useMemo, useEffect } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { DataTable } from "@/components/shared/DataTable"
import { KpiCard } from "@/components/shared/KpiCard"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { getCashBookColumns } from "@/components/cash-book/CashBookTable"
import { CashBookEntryDialog } from "@/components/cash-book/CashBookEntryDialog"
import { CashBookDetailDialog } from "@/components/cash-book/CashBookDetailDialog"
import { useCashBookStore } from "@/stores/cashBookStore"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { FileSpreadsheet, Printer, Eye, EyeOff, ChevronDown, Trash2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { exportCashBookToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { format, parseISO, isWithinInterval } from "date-fns"
import { toast } from "@/lib/ui/app-toast"
import { applyCashBookContactBalance, applyExpenseAttachmentStatus } from "@/lib/utils/cashFlowLink"
import { formatKHR, formatUSD } from "@/lib/utils/currency"
import { DEFAULT_FILTER_RANGE } from "@/lib/utils/dateRange"
import type { CashBookEntry } from "@/types/cashBook.types"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"

const DEFAULT_CASHBOOK_VIEW_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "contactName", label: "Name", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "debit", label: "Debit", visible: true },
  { id: "credit", label: "Credit", visible: true },
  { id: "balance", label: "Balance", visible: true },
  { id: "purposeAccount", label: "Purpose/Account", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "referenceNo", label: "Reference", visible: true },
  { id: "projectSite", label: "Project/Site", visible: true },
  { id: "author", label: "Author", visible: true },
  { id: "lastModifiedDate", label: "Last modified date", visible: true },
  { id: "lastModifiedBy", label: "Last modified by", visible: true },
  { id: "actions", label: "Actions", visible: true },
]

const viewColumnLabelKey: Record<string, string> = {
  date: "cashBook.columns.date",
  contactName: "cashBook.columns.name",
  currency: "cashBook.columns.currency",
  debit: "cashBook.columns.debit",
  credit: "cashBook.columns.credit",
  balance: "cashBook.columns.balance",
  purposeAccount: "cashBook.columns.purposeAccount",
  description: "cashBook.columns.description",
  referenceNo: "cashBook.columns.referenceNo",
  projectSite: "cashBook.columns.projectSite",
  author: "cashBook.columns.author",
  lastModifiedDate: "cashBook.columns.lastModifiedDate",
  lastModifiedBy: "cashBook.columns.lastModifiedBy",
  actions: "cashBook.columns.actions",
}

export default function CashBookPage() {
  const { t } = useTranslation()
  const [activeCurrency, setActiveCurrency] = useState<"USD" | "KHR">("USD")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_cashbook_filter_date_from", DEFAULT_FILTER_RANGE.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_cashbook_filter_date_to", DEFAULT_FILTER_RANGE.toIso)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_cashbook_view_setting", DEFAULT_CASHBOOK_VIEW_COLUMNS)
  )
  const localizedViewColumns = useMemo(
    () => viewColumns.map((col) => ({ ...col, label: viewColumnLabelKey[col.id] ? t(viewColumnLabelKey[col.id] as TranslationKey) : col.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewColumns, t]
  )
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CashBookEntry | null>(null)
  const [initialEntryType, setInitialEntryType] = useState<"credit" | "debit">("credit")
  const [viewEntry, setViewEntry] = useState<CashBookEntry | null>(null)
  const [kpiFilter, setKpiFilter] = useState<"all" | "debit" | "credit">("all")
  const [search, setSearch] = useState("")
  const [dashboardVisible, setDashboardVisible] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_cashbook_page_size", 15)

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
    if (!e.date) return true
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
        if (a.date !== b.date) return (a.date ?? "").localeCompare(b.date ?? "")
        return a.createdAt.localeCompare(b.createdAt)
      })

    const dateFiltered = all.filter(inDateRange)

    const kpiFiltered = kpiFilter === "all"
      ? dateFiltered
      : dateFiltered.filter((e) => {
          if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return true
          return kpiFilter === "debit" ? e.debit > 0 : e.credit > 0
        })

    const q = search.trim().toLowerCase()
    if (!q) return kpiFiltered
    return kpiFiltered.filter((e) => {
      if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return true
      return [e.contactName, e.purposeAccount, e.description, e.referenceNo, e.author]
        .some((field) => field?.toLowerCase().includes(q))
    })
  }, [allEntries, activeCurrency, inDateRange, kpiFilter, search])

  // Reset to first page whenever the filter set changes the result list.
  useEffect(() => {
    setPage(1)
  }, [search, activeCurrency, kpiFilter, dateFrom, dateTo, pageSize])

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
      <PageHeader
        title={t("cashBook.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              className="border-[#0069B9] hover:bg-[#0069B9]/5"
              onClick={() => setDashboardVisible((v) => !v)}
            >
              Dashboard
              {dashboardVisible
                ? <Eye className="h-4 w-4 ml-1" />
                : <EyeOff className="h-4 w-4 ml-1" />}
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <ViewSetting
              columns={localizedViewColumns}
              storageKey="wabooks_cashbook_view_setting"
              defaultColumns={DEFAULT_CASHBOOK_VIEW_COLUMNS}
              onApply={setViewColumns}
            />
            <Button variant="ghost" size="icon" onClick={handleExport} title="Excel" className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title="Print" className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white">
                  New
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
          </>
        }
      />

      {dashboardVisible && (
      <div className="flex flex-wrap gap-4 mb-4">
        <div className="w-[274px]">
          <KpiCard
            label="Total Transactions"
            count={kpiData.totalCount}
            variant="info"
            khr={formatKHR(kpiData.totals.khr)}
            usd={formatUSD(kpiData.totals.usd)}
            active={kpiFilter === "all"}
            onClick={() => setKpiFilter("all")}
          />
        </div>
        <div className="w-[274px]">
          <KpiCard
            label="Total Debit"
            count={kpiData.debitCount}
            variant="danger"
            khr={formatKHR(kpiData.debits.khr)}
            usd={formatUSD(kpiData.debits.usd)}
            active={kpiFilter === "debit"}
            onClick={() => setKpiFilter("debit")}
          />
        </div>
        <div className="w-[274px]">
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
      </div>
      )}

      {/* Filter + Bulk Actions — single row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={selectedCount === 0} onClick={handleBulkDelete} className="h-8 px-3 text-sm font-semibold border-[#CB0D0D] !text-[#CB0D0D] hover:bg-red-50 hover:!text-[#CB0D0D] disabled:opacity-40 disabled:!border-gray-300 disabled:!text-gray-800">
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
          <div className="h-5 w-px bg-gray-200" />
          <RadioGroup
            value={activeCurrency}
            onValueChange={(v) => setActiveCurrency(v as "USD" | "KHR")}
            className="flex items-center gap-4"
          >
            <div className="flex items-center gap-1.5">
              <RadioGroupItem value="USD" id="currency-usd" />
              <Label htmlFor="currency-usd" className="text-sm font-medium cursor-pointer">USD ($)</Label>
            </div>
            <div className="flex items-center gap-1.5">
              <RadioGroupItem value="KHR" id="currency-khr" />
              <Label htmlFor="currency-khr" className="text-sm font-medium cursor-pointer">KHR (R)</Label>
            </div>
          </RadioGroup>
          {selectedCount > 0 && (
            <span className="text-[15px] font-bold text-gray-800">{selectedCount} {t("common.selected")}</span>
          )}
          <div className="h-5 w-px bg-gray-200" />
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, to) => { setDateFrom(f); setDateTo(to) }}
          />
        </div>
        <SearchInput
          placeholder="Name, Purpose, Description, ..."
          onSearch={setSearch}
          initialValue={search}
          className="w-72"
        />
      </div>
      <DataTable
        columns={columns}
        data={data}
        pageSize={pageSize}
        columnVisibility={columnVisibility}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        onRowClick={(entry) => setViewEntry(entry)}
        getRowClassName={(entry) => {
          // Legacy WABOOKS colour rule: Opening/Closing keep their blue/red; a
          // transaction whose Reference came from "Attach from Expenses" shows
          // black, all other (manual) entries show green. Arbitrary variants
          // target the row's cells + their children to beat the global !important.
          if (entry.entryType === "opening_balance" || entry.entryType === "closing_balance") return undefined
          return entry.attachedExpense
            ? "[&_td]:!text-[#1f2937] [&_td_*]:!text-[#1f2937]"
            : "[&_td]:!text-[#16a34a] [&_td_*]:!text-[#16a34a]"
        }}
        emptyState={
          <div className="leading-relaxed">
            No cash book entries found.
            <br />
            Click <span className="text-[#0069B9]">New</span> button in the upper right to create a new entry.
          </div>
        }
        footerData={{
          firstAmountColId: "debit",
          labelColId: "date",
          countColId: "referenceNo",
          amountAlign: "left",
            labelSticky: false,
          stickyBottom: true,
          bottomOffset: 56,
          khr: activeCurrency === "KHR" ? { count: dataSummary.txCount, cells: [{ colId: "debit", value: formatKHR(totalDebit) }, { colId: "credit", value: formatKHR(totalCredit) }] } : undefined,
          usd: activeCurrency === "USD" ? { count: dataSummary.txCount, cells: [{ colId: "debit", value: formatUSD(totalDebit) }, { colId: "credit", value: formatUSD(totalCredit) }] } : undefined,
        }}
      />

      <V1Pagination
        page={page}
        pageSize={pageSize}
        totalItems={data.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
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
