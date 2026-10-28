"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useTranslation } from "@/hooks/useTranslation"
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
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { useMemoStore } from "@/stores/memoStore"
import { mockQuotations, saveQuotations, type Quotation } from "@/lib/mockData/quotations.mock"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { exportQuotationsToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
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
  const count = useMemoStore((s) => s.memos[memoKeyForQuotation(quotation.id)]?.length ?? 0)
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onOpen() }}
      aria-label="Memo"
      title="Memo"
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
    toast.success(ids.length === 1 ? "Quotation deleted" : `${ids.length} quotation(s) deleted`)
    setPendingDeleteIds(null)
  }, [pendingDeleteIds])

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
    toast.success(`${selectedCount} quotation(s) sent successfully`)
    setRowSelection({})
    setShowSendConfirm(false)
  }, [selectedCount])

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
      toast.error("No quotations to export")
      return
    }
    const fileName = `Quotation_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportQuotationsToExcel(filtered, fileName, exportPeriod)
  }, [filtered, exportPeriod])

  const handleDownloadSelected = useCallback(() => {
    if (selectedQuotations.length === 0) return
    const fileName = `Quotation_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportQuotationsToExcel(selectedQuotations, fileName, exportPeriod)
  }, [selectedQuotations, exportPeriod])

  const handlePrint = useCallback(() => {
    printTable("Quotation")
  }, [])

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
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
            onClick={(e) => e.stopPropagation()}
          />
        ),
        enableSorting: false,
        enableHiding: false,
        size: 40,
        meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
      },
      {
        accessorKey: "date",
        header: "Date",
        cell: ({ row }) => <span>{row.original.date}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
            Name <ArrowUpDown className="ml-1 h-3 w-3" />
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
        header: "Currency",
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
        header: "Status",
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
            Document No. <ArrowUpDown className="ml-1 h-3 w-3" />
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
        header: "Last modified date",
        cell: ({ row }) => <span className="text-gray-500">{row.original.lastModifiedDate}</span>,
        meta: { minWidth: "140px" },
      },
      {
        accessorKey: "lastModifiedBy",
        header: "Last modified by",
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
        meta: { minWidth: "48px", sticky: "right", stickyOffset: "0px" },
      },
    ],
    [t, handleEdit, handleDelete, copyQuotation]
  )

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      {/* Title row: page title (left) + View / Excel / Print / Add (right) — matches V1 + V2 Contacts pattern */}
      <div className="flex items-start justify-between gap-3 flex-wrap pb-3 mb-3 border-b border-gray-200">
        <h1 className="text-[20px] font-bold text-gray-800 leading-tight">Quotation</h1>
        <div className="flex items-center gap-1">
          <ViewSetting columns={viewColumns} storageKey="wabooks_quotation_view_setting_v2" defaultColumns={DEFAULT_QUOTATION_VIEW_COLUMNS} onApply={setViewColumns} />
          <span className="mx-1 h-5 w-px bg-gray-300" />
          <Button variant="ghost" size="icon" className="h-[30px] w-8 text-[#494949] hover:text-[#107C41] hover:bg-transparent" onClick={handleExport} title="Export Excel">
            <FileSpreadsheet className="h-5 w-5 text-[#107C41]" />
          </Button>
          <span className="mx-1 h-5 w-px bg-gray-300" />
          <Button variant="ghost" size="icon" className="h-[30px] w-8 text-[#494949] hover:text-[#0069B9] hover:bg-transparent" onClick={handlePrint} title="Print">
            <Printer className="h-5 w-5" />
          </Button>
          <Button
            size="sm"
            className="bg-primary hover:bg-primary/90 h-[30px] px-7 ml-3 rounded-md text-[15px] font-bold text-white"
            onClick={() => setIsNewModalOpen(true)}
          >
            Add
          </Button>
        </div>
      </div>

      {/* Toolbar row: bulk actions + date range (left) + search (right) — V1 */}
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap py-1.5 px-1">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-[30px] pl-2 pr-[15px] gap-1.5 rounded-md text-[15px] font-semibold bg-white text-[#333] border border-[#d6d6d6] hover:bg-gray-50 hover:text-[#333] disabled:opacity-100 disabled:bg-[#E6E6E6] disabled:text-[#9a9a9a] disabled:border-transparent"
            onClick={handleSend}
            disabled={!canSendSelection}
            title={selectedCount > 0 && !canSendSelection ? "Selected quotations must be from the same contact" : undefined}
          >
            <Mail className="h-3.5 w-3.5" /> Send
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-[30px] pl-2 pr-[15px] gap-1.5 rounded-md text-[15px] font-semibold bg-white text-[#333] border border-[#d6d6d6] hover:bg-gray-50 hover:text-[#333] disabled:opacity-100 disabled:bg-[#E6E6E6] disabled:text-[#9a9a9a] disabled:border-transparent"
            onClick={handleCopy}
            disabled={selectedCount !== 1}
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </Button>
          <span className="mx-1 h-4 w-px bg-gray-300" />
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <SearchInput placeholder="Name,Memo" onSearch={handleSearch} className="w-64" initialValue={search} />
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
          tableFooter={
            (khrCount > 0 || usdCount > 0) ? (
              <>
                {khrCount > 0 && (
                  <tr
                    className="sort tot-foot border-t border-gray-100"
                    style={{
                      color: "#494949",
                      fontSize: "13px",
                      fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                    }}
                  >
                    <td style={{ padding: "12px 7px" }} />
                    <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>Total(KHR)</td>
                    <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{khrCount} transaction(s)</td>
                    <td style={{ padding: "12px 7px" }} />
                    <td style={{ padding: "12px 7px", fontWeight: 700, textAlign: "left", whiteSpace: "nowrap" }}>
                      ៛{totalKHR.toLocaleString()}
                    </td>
                    <td colSpan={999} />
                  </tr>
                )}
                {usdCount > 0 && (
                  <tr
                    className="sort tot-foot border-t border-gray-100"
                    style={{
                      color: "#494949",
                      fontSize: "13px",
                      fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                    }}
                  >
                    <td style={{ padding: "12px 7px" }} />
                    <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>Total(USD)</td>
                    <td style={{ padding: "12px 7px", fontWeight: 700, whiteSpace: "nowrap" }}>{usdCount} transaction(s)</td>
                    <td style={{ padding: "12px 7px" }} />
                    <td style={{ padding: "12px 7px", fontWeight: 700, textAlign: "left", whiteSpace: "nowrap" }}>
                      ${totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td colSpan={999} />
                  </tr>
                )}
              </>
            ) : null
          }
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
          `Dear ${first.name},`,
          ``,
          `Quotation arrived from ${companyName},`,
          ``,
          `• Document Type : Quotation`,
          `• Document No.  : ${first.documentNo}`,
          `• Issue Date    : ${first.issueDate}`,
          `• Amount        : ${first.currency === "USD" ? "$" : "R"}${first.amount.toLocaleString(undefined, { minimumFractionDigits: first.currency === "USD" ? 2 : 0 })}`,
          ``,
          `Please review the attached document.`,
        ].join("\n")
        return (
          <SendEmailDialog
            open={showSendConfirm}
            onOpenChange={setShowSendConfirm}
            documentType="Quotation"
            documentNo={first.documentNo}
            contactId={first.contactId}
            recipientName={first.name}
            defaultSubject={`Issued Quotation ${first.documentNo} to ${first.name}.`}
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
            ? `Would you like to delete these ${pendingDeleteIds.length} Quotations?`
            : "Would you like to delete this Quotation?"
        }
      />
    </div>
  )
}
