"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { NewQuotationModal } from "@/components/sales/NewQuotationModal"
import { QuotationDetailModal } from "@/components/sales/QuotationDetailModal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FileSpreadsheet, Printer, Mail, Copy, ArrowUpDown, StickyNote } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { useMemoStore } from "@/stores/memoStore"
import { mockQuotations, saveQuotations, type Quotation } from "@/lib/mockData/quotations.mock"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { exportQuotationsToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { formatKHR, formatUSD } from "@/lib/utils/currency"
import { generateQuotationNo } from "@/lib/utils/docNumber"
import { SendEmailDialog } from "@/components/shared/SendEmailDialog"
import { QuotationPreview } from "@/components/sales/QuotationPreview"
import { ConfirmDeleteModal } from "@/components/shared/ConfirmDeleteModal"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

function memoKeyForQuotation(id: string): string {
  return `q-${id}`
}

function QuotationMemoButton({
  quotation,
  onOpen,
}: {
  quotation: Quotation
  onOpen: () => void
}) {
  const { t } = useTranslation()
  const count = useMemoStore((s) => s.memos[memoKeyForQuotation(quotation.id)]?.length ?? 0)
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onOpen() }}
      aria-label={t("quotation.memo")}
      title={t("quotation.memo")}
      className="relative inline-flex items-center justify-center text-gray-400 hover:text-[#0069B9] transition-colors"
    >
      <StickyNote className={count > 0 ? "h-4 w-4 text-pink-500" : "h-4 w-4"} strokeWidth={1.5} />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 h-3.5 min-w-[14px] rounded-full bg-pink-500 px-1 text-[9px] font-medium text-white flex items-center justify-center leading-none">
          {count}
        </span>
      )}
    </button>
  )
}

const DEFAULT_QUOTATION_VIEW_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "name", label: "Name", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "amount", label: "Amount", visible: true },
  { id: "status", label: "Status", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "documentNo", label: "Document No.", visible: true },
  { id: "author", label: "Author", visible: true },
  { id: "lastModifiedDate", label: "Last modified date", visible: true },
  { id: "lastModifiedBy", label: "Last modified by", visible: true },
  { id: "issueDate", label: "Issue Date", visible: false },
  { id: "dueDate", label: "Due Date", visible: false },
]

export default function QuotationPage() {
  const companyName = useCompanyProfileStore((s) => s.form.nameEn)
  const { t } = useTranslation()
  const [quotations, setQuotationsRaw] = useState<Quotation[]>([])
  useEffect(() => {
    setQuotationsRaw([...mockQuotations])
  }, [])
  const setQuotations = useCallback((updater: React.SetStateAction<Quotation[]>) => {
    setQuotationsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Quotation[]) => Quotation[])(prev) : updater
      mockQuotations.length = 0
      mockQuotations.push(...next)
      saveQuotations()
      return next
    })
  }, [])
  const [search, setSearch] = usePersistedState<string>("wabooks_quotation_filter_search", "")
  const [page, setPage] = usePersistedState<number>("wabooks_quotation_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_quotation_filter_page_size", 15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Quotation | null>(null)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "copy">("create")
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null)
  const [memoQuotation, setMemoQuotation] = useState<Quotation | null>(null)
  // Default to the last 30 days on first open so the picker shows actual values (V1 behavior).
  const defaultDateTo = new Date().toISOString()
  const defaultDateFrom = (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString() })()
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_quotation_filter_date_from", defaultDateFrom)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_quotation_filter_date_to", defaultDateTo)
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
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_quotation_filter_sorting", [])
  const [showSendConfirm, setShowSendConfirm] = useState(false)
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null)
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_quotation_view_setting_v2", DEFAULT_QUOTATION_VIEW_COLUMNS)
  )

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  // ViewSetting renders col.label directly, so localize the labels for display.
  const localizeColumns = useCallback(
    (cols: ViewColumn[]) => cols.map((c) => ({ ...c, label: t(`quotation.columns.${c.id}` as TranslationKey) })),
    [t]
  )
  const localizedViewColumns = useMemo(() => localizeColumns(viewColumns), [viewColumns, localizeColumns])
  const localizedDefaultColumns = useMemo(() => localizeColumns(DEFAULT_QUOTATION_VIEW_COLUMNS), [localizeColumns])

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length

  const dateScoped = useMemo(() => quotations.filter((q) => inDateRange(q.date)), [quotations, inDateRange])

  const filtered = useMemo(() => {
    if (!search) return dateScoped
    const q = search.toLowerCase()
    return dateScoped.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.documentNo.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    )
  }, [dateScoped, search])

  const totalKHR = filtered
    .filter((q) => q.currency === "KHR")
    .reduce((sum, q) => sum + q.amount, 0)
  const totalUSD = filtered
    .filter((q) => q.currency === "USD")
    .reduce((sum, q) => sum + q.amount, 0)
  const khrCount = filtered.filter((q) => q.currency === "KHR").length
  const usdCount = filtered.filter((q) => q.currency === "USD").length

  // Send is allowed only when every selected row shares the same contactId
  // (so the recipient is unambiguous). Falls back to false when nothing is selected.
  const canSendSelection = useMemo(() => {
    const indices = Object.keys(rowSelection).filter((k) => rowSelection[k])
    if (indices.length === 0) return false
    const rows = indices.map((i) => filtered[Number(i)]).filter(Boolean)
    if (rows.length === 0) return false
    const firstContact = rows[0]?.contactId
    return rows.every((r) => r.contactId === firstContact)
  }, [rowSelection, filtered])

  const handleSearch = useCallback((value: string) => {
    setSearch(value)
    setPage(1)
  }, [])

  const handleSave = useCallback((newQ: Quotation) => {
    setQuotations((prev) => {
      const idx = prev.findIndex((x) => x.id === newQ.id)
      if (idx >= 0) { const next = [...prev]; next[idx] = newQ; return next }
      return [newQ, ...prev]
    })
    setIsNewModalOpen(false)
    setEditTarget(null)
  }, [])

  const handleDelete = useCallback((id: string) => {
    setPendingDeleteIds([id])
  }, [])

  const confirmDelete = useCallback(() => {
    if (!pendingDeleteIds || pendingDeleteIds.length === 0) return
    const ids = pendingDeleteIds
    setQuotations((prev) => prev.filter((q) => !ids.includes(q.id)))
    setSelectedQuotation(null)
    setRowSelection({})
    toast.success(ids.length === 1 ? t("quotation.toast.deleted") : t("quotation.toast.deletedMany", { n: ids.length }))
    setPendingDeleteIds(null)
  }, [pendingDeleteIds, t])

  const handleEdit = useCallback((id: string) => {
    const q = quotations.find((x) => x.id === id)
    if (!q) return
    setEditTarget(q)
    setModalMode("edit")
    setSelectedQuotation(null)
    setIsNewModalOpen(true)
  }, [quotations])

  const copyQuotation = useCallback((original: Quotation) => {
    const copied: Quotation = {
      ...original,
      id: `q-copy-${Date.now()}`,
      documentNo: generateQuotationNo(),
      status: "Pending",
    }
    setEditTarget(copied)
    setModalMode("copy")
    setSelectedQuotation(null)
    setIsNewModalOpen(true)
  }, [])

  const handleCopy = useCallback(() => {
    if (selectedCount !== 1) return
    const selectedIdx = Object.keys(rowSelection).find((k) => rowSelection[k])
    if (!selectedIdx) return
    const original = filtered[Number(selectedIdx)]
    if (!original) return
    copyQuotation(original)
    setRowSelection({})
  }, [selectedCount, rowSelection, filtered, copyQuotation])

  const handleEditSelected = useCallback(() => {
    if (selectedCount !== 1) return
    const selectedIdx = Object.keys(rowSelection).find((k) => rowSelection[k])
    if (!selectedIdx) return
    const original = filtered[Number(selectedIdx)]
    if (!original) return
    handleEdit(original.id)
    setRowSelection({})
  }, [selectedCount, rowSelection, filtered, handleEdit])

  const handleDeleteSelected = useCallback(() => {
    const selectedIds = Object.keys(rowSelection)
      .filter((k) => rowSelection[k])
      .map((k) => filtered[Number(k)]?.id)
      .filter(Boolean) as string[]
    if (selectedIds.length === 0) return
    setPendingDeleteIds(selectedIds)
  }, [rowSelection, filtered])

  const handleSend = useCallback(() => {
    if (selectedCount === 0) return
    setShowSendConfirm(true)
  }, [selectedCount])

  const confirmSend = useCallback(() => {
    toast.success(t("quotation.toast.sent", { n: selectedCount }))
    setRowSelection({})
    setShowSendConfirm(false)
  }, [selectedCount, t])

  const exportPeriod = useMemo(() => {
    const to = dateTo ?? new Date()
    const from = dateFrom ?? (() => {
      const d = new Date(to)
      d.setFullYear(d.getFullYear() - 1)
      return d
    })()
    return { from, to }
  }, [dateFrom, dateTo])

  const selectedQuotations = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]),
    [filtered, rowSelection]
  )

  const handleExport = useCallback(() => {
    if (filtered.length === 0) {
      toast.error(t("quotation.toast.noneToExport"))
      return
    }
    const fileName = `Quotation_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportQuotationsToExcel(filtered, fileName, exportPeriod)
  }, [filtered, exportPeriod, t])

  const handleDownloadSelected = useCallback(() => {
    if (selectedQuotations.length === 0) return
    const fileName = `Quotation_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportQuotationsToExcel(selectedQuotations, fileName, exportPeriod)
  }, [selectedQuotations, exportPeriod])

  const handlePrint = useCallback(() => {
    printTable(t("quotation.title"))
  }, [t])

  const columns: ColumnDef<Quotation>[] = useMemo(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label={t("quotation.selectAll")}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label={t("quotation.selectRow")}
            onClick={(e) => e.stopPropagation()}
          />
        ),
        enableSorting: false,
        enableHiding: false,
        size: 40,
        meta: { minWidth: "40px" },
      },
      {
        accessorKey: "date",
        header: t("quotation.columns.date"),
        cell: ({ row }) => <span>{row.original.date}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
            {t("quotation.columns.name")} <ArrowUpDown className="ml-1 h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => (
          <span>
            <span className="text-gray-500 mr-1">[{row.original.currency}]</span>
            {row.original.name}
          </span>
        ),
        meta: { minWidth: "200px" },
      },
      {
        accessorKey: "currency",
        header: t("quotation.columns.currency"),
        cell: ({ row }) => <span>{row.original.currency}</span>,
        meta: { minWidth: "90px" },
      },
      {
        accessorKey: "amount",
        header: t("quotation.columns.amount"),
        cell: ({ row }) => {
          const cur = row.original.currency === "USD" ? "$" : "R"
          const dec = row.original.currency === "USD" ? 2 : 0
          return (
            <span>
              {cur}
              {row.original.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}
            </span>
          )
        },
        meta: { minWidth: "120px" },
      },
      {
        accessorKey: "status",
        header: t("quotation.columns.status"),
        cell: ({ row }) => <span>{row.original.status}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "description",
        header: t("quotation.columns.description"),
        cell: ({ row }) => (
          <span className="text-gray-500">{row.original.description}</span>
        ),
        meta: { minWidth: "200px" },
      },
      {
        accessorKey: "documentNo",
        header: ({ column }) => (
          <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
            {t("quotation.columns.documentNo")} <ArrowUpDown className="ml-1 h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => (
          <span className="font-mono text-[#0069B9]">{row.original.documentNo}</span>
        ),
        meta: { minWidth: "160px" },
      },
      {
        accessorKey: "author",
        header: t("quotation.columns.author"),
        cell: ({ row }) => <span className="text-gray-500">{row.original.author}</span>,
        meta: { minWidth: "120px" },
      },
      {
        accessorKey: "lastModifiedDate",
        header: t("quotation.columns.lastModifiedDate"),
        cell: ({ row }) => <span className="text-gray-500">{row.original.lastModifiedDate}</span>,
        meta: { minWidth: "140px" },
      },
      {
        accessorKey: "lastModifiedBy",
        header: t("quotation.columns.lastModifiedBy"),
        cell: ({ row }) => <span className="text-gray-500">{row.original.lastModifiedBy}</span>,
        meta: { minWidth: "140px" },
      },
      {
        accessorKey: "issueDate",
        header: t("quotation.columns.issueDate"),
        cell: ({ row }) => <span>{row.original.issueDate}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "dueDate",
        header: t("quotation.columns.dueDate"),
        cell: ({ row }) => <span>{row.original.dueDate}</span>,
        meta: { minWidth: "110px" },
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            <QuotationMemoButton
              quotation={row.original}
              onOpen={() => setMemoQuotation(row.original)}
            />
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { minWidth: "48px" },
      },
    ],
    [t, handleEdit, handleDelete, copyQuotation]
  )

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title={t("quotation.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <ViewSetting columns={localizedViewColumns} storageKey="wabooks_quotation_view_setting_v2" defaultColumns={localizedDefaultColumns} onApply={setViewColumns} />
            <Button variant="ghost" size="icon" onClick={handleExport} title={t("quotation.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title={t("quotation.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => setIsNewModalOpen(true)}>
              {t("quotation.add")}
            </Button>
          </>
        }
      />

      {/* Toolbar row: bulk actions + date range (left) + search (right) — V1 */}
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap py-1.5 px-1">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
            onClick={handleSend}
            disabled={!canSendSelection}
            title={selectedCount > 0 && !canSendSelection ? t("quotation.sameContactRequired") : undefined}
          >
            <Mail className="h-3.5 w-3.5" /> {t("quotation.send")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
            onClick={handleCopy}
            disabled={selectedCount !== 1}
          >
            <Copy className="h-3.5 w-3.5" /> {t("quotation.copy")}
          </Button>
          <span className="mx-1 h-4 w-px bg-gray-300" />
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <SearchInput placeholder={t("quotation.search")} onSearch={handleSearch} className="w-64" initialValue={search} />
      </div>

      {/* V1: table + totals + pagination share a single bordered container */}
      <div className="rounded-md border bg-white overflow-hidden flex-1 min-h-0 flex flex-col">
        <ContactsDataTable
          columns={columns}
          data={filtered}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onRowClick={(row) => {
            setSelectedQuotation(row)
          }}
          columnVisibility={columnVisibility}
          pageSize={pageSize}
          sorting={sorting}
          onSortingChange={setSorting}
          borderless
          emptyState={
            <div className="leading-relaxed">
              {t("quotation.emptyTitle")}
              <br />
              {t("quotation.emptyHintBefore")} <span className="text-[#0069B9]">{t("quotation.add")}</span> {t("quotation.emptyHintAfter")}
            </div>
          }
          footerData={{
            firstAmountColId: "amount",
            labelSticky: false,
            labelColId: "date",
            countColId: "name",
            amountAlign: "left",
            stickyBottom: true,
            khr: { count: khrCount, cells: [{ colId: "amount", value: formatKHR(totalKHR) }] },
            usd: { count: usdCount, cells: [{ colId: "amount", value: formatUSD(totalUSD) }] },
          }}
        />
      </div>

      <V1Pagination
        page={page}
        pageSize={pageSize}
        totalItems={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />

      {/* New Quotation Modal */}
      <NewQuotationModal
        open={isNewModalOpen}
        onOpenChange={(o) => { setIsNewModalOpen(o); if (!o) { setEditTarget(null); setModalMode("create") } }}
        onSave={handleSave}
        editTarget={editTarget}
        mode={modalMode}
      />

      {/* Detail Modal */}
      {selectedQuotation && (
        <QuotationDetailModal
          open={!!selectedQuotation}
          onOpenChange={(open) => !open && setSelectedQuotation(null)}
          quotation={selectedQuotation}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onUpdate={(updated) => {
            setQuotations((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
            setSelectedQuotation(updated)
          }}
        />
      )}

      {(() => {
        const sel = filtered.filter((_, idx) => rowSelection[String(idx)])
        const first = sel[0]
        if (!first) return null
        const bodyLines = [
          t("quotation.email.greeting", { name: first.name }),
          ``,
          t("quotation.email.intro", { company: companyName }),
          ``,
          `• ${t("quotation.email.documentType")} : ${t("quotation.title")}`,
          `• ${t("quotation.email.documentNo")}  : ${first.documentNo}`,
          `• ${t("quotation.email.issueDate")}    : ${first.issueDate}`,
          `• ${t("quotation.email.amount")}        : ${first.currency === "USD" ? "$" : "R"}${first.amount.toLocaleString(undefined, { minimumFractionDigits: first.currency === "USD" ? 2 : 0 })}`,
          ``,
          t("quotation.email.footer"),
        ].join("\n")
        return (
          <SendEmailDialog
            open={showSendConfirm}
            onOpenChange={setShowSendConfirm}
            documentType={t("quotation.title")}
            documentNo={first.documentNo}
            contactId={first.contactId}
            recipientName={first.name}
            defaultSubject={t("quotation.email.subject", { documentNo: first.documentNo, name: first.name })}
            defaultBody={bodyLines}
            previewContent={<QuotationPreview quotation={first} />}
            onSend={() => confirmSend()}
          />
        )
      })()}

      <MemoPanel
        open={!!memoQuotation}
        onOpenChange={(o) => !o && setMemoQuotation(null)}
        contactId={memoQuotation ? memoKeyForQuotation(memoQuotation.id) : ""}
      />

      <ConfirmDeleteModal
        open={!!pendingDeleteIds}
        onOpenChange={(o) => { if (!o) setPendingDeleteIds(null) }}
        onConfirm={confirmDelete}
        description={
          pendingDeleteIds && pendingDeleteIds.length > 1
            ? t("quotation.deleteConfirmMany", { n: pendingDeleteIds.length })
            : t("quotation.deleteConfirmOne")
        }
      />
    </div>
  )
}
