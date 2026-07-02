"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { NewPurchaseOrderModal } from "@/components/purchases/NewPurchaseOrderModal"
import { PODetailModal } from "@/components/purchases/PODetailModal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FileSpreadsheet, Printer, Mail, Copy, ArrowUpDown, StickyNote } from "lucide-react"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { useMemoStore } from "@/stores/memoStore"
import { mockPurchaseOrders, savePurchaseOrders, type PurchaseOrder } from "@/lib/mockData/purchaseOrders.mock"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { PageHeader } from "@/components/layout/PageHeader"
import { toast } from "@/lib/ui/app-toast"
import { exportPurchaseOrdersToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { formatKHR, formatUSD } from "@/lib/utils/currency"
import { generatePurchaseOrderNo } from "@/lib/utils/docNumber"
import { SendEmailDialog } from "@/components/shared/SendEmailDialog"
import { PurchaseOrderPreview } from "@/components/purchases/PurchaseOrderPreview"
import { ConfirmDeleteModal } from "@/components/shared/ConfirmDeleteModal"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

function memoKeyForPO(id: string): string {
  return `po-${id}`
}

function POMemoButton({
  po,
  onOpen,
}: {
  po: PurchaseOrder
  onOpen: () => void
}) {
  const { t } = useTranslation()
  const count = useMemoStore((s) => s.memos[memoKeyForPO(po.id)]?.length ?? 0)
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onOpen() }}
      aria-label={t("purchaseOrder.memo")}
      title={t("purchaseOrder.memo")}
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

const DEFAULT_PO_VIEW_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "name", label: "Name", visible: true },
  { id: "currency", label: "Currency", visible: true },
  { id: "total", label: "Amount", visible: true },
  { id: "status", label: "Status", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "poNo", label: "Document No.", visible: true },
  { id: "author", label: "Author", visible: true },
  { id: "lastModifiedDate", label: "Last modified date", visible: true },
  { id: "lastModifiedBy", label: "Last modified by", visible: true },
  { id: "issueDate", label: "Issue Date", visible: false },
  { id: "dueDate", label: "Due Date", visible: false },
]

export default function PurchaseOrderPage() {
  const router = useRouter()
  const companyName = useCompanyProfileStore((s) => s.form.nameEn)
  const { t } = useTranslation()
  const [orders, setOrdersRaw] = useState<PurchaseOrder[]>([])
  useEffect(() => {
    setOrdersRaw([...mockPurchaseOrders])
  }, [])
  const setOrders = useCallback((updater: React.SetStateAction<PurchaseOrder[]>) => {
    setOrdersRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: PurchaseOrder[]) => PurchaseOrder[])(prev) : updater
      mockPurchaseOrders.length = 0
      mockPurchaseOrders.push(...next)
      savePurchaseOrders()
      return next
    })
  }, [])
  const [search, setSearch] = usePersistedState<string>("wabooks_po_filter_search", "")
  const [page, setPage] = usePersistedState<number>("wabooks_po_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_po_filter_page_size", 15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<PurchaseOrder | null>(null)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "copy">("create")
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [memoOrder, setMemoOrder] = useState<PurchaseOrder | null>(null)
  const defaultDateTo = new Date().toISOString()
  const defaultDateFrom = (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString() })()
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_po_filter_date_from_v2", defaultDateFrom)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_po_filter_date_to_v2", defaultDateTo)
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
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_po_filter_sorting", [])
  const [showSendConfirm, setShowSendConfirm] = useState(false)
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null)
  const [viewColumns, setViewColumns] = useState<ViewColumn[]>(() =>
    loadViewColumns("wabooks_po_view_setting_v2", DEFAULT_PO_VIEW_COLUMNS)
  )

  const columnVisibility = useMemo(() => {
    const vis: Record<string, boolean> = {}
    viewColumns.forEach(col => { vis[col.id] = col.visible })
    return vis
  }, [viewColumns])

  const viewColumnLabelKey: Record<string, string> = {
    date: "purchaseOrder.columns.date",
    name: "purchaseOrder.columns.nameLabel",
    currency: "purchaseOrder.columns.currency",
    total: "purchaseOrder.columns.amount",
    status: "purchaseOrder.columns.status",
    description: "purchaseOrder.columns.description",
    poNo: "purchaseOrder.columns.poNo",
    author: "purchaseOrder.columns.author",
    lastModifiedDate: "purchaseOrder.columns.lastModifiedDate",
    lastModifiedBy: "purchaseOrder.columns.lastModifiedBy",
    issueDate: "purchaseOrder.columns.issueDate",
    dueDate: "purchaseOrder.columns.dueDate",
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

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length

  const dateScoped = useMemo(() => orders.filter((o) => inDateRange(o.date)), [orders, inDateRange])

  const filtered = useMemo(() => {
    if (!search) return dateScoped
    const q = search.toLowerCase()
    return dateScoped.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.poNo.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    )
  }, [dateScoped, search])

  const totalKHR = filtered
    .filter((o) => o.currency === "KHR")
    .reduce((sum, o) => sum + o.total, 0)
  const totalUSD = filtered
    .filter((o) => o.currency === "USD")
    .reduce((sum, o) => sum + o.total, 0)
  const khrCount = filtered.filter((o) => o.currency === "KHR").length
  const usdCount = filtered.filter((o) => o.currency === "USD").length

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

  const handleSave = useCallback((po: PurchaseOrder) => {
    setOrders((prev) => {
      const idx = prev.findIndex((x) => x.id === po.id)
      if (idx >= 0) { const next = [...prev]; next[idx] = po; return next }
      return [po, ...prev]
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
    setOrders((prev) => prev.filter((o) => !ids.includes(o.id)))
    setSelectedPO(null)
    setRowSelection({})
    toast.success(ids.length === 1 ? t("purchaseOrder.deletedOne") : t("purchaseOrder.deletedMany", { n: ids.length }))
    setPendingDeleteIds(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingDeleteIds, t])

  const handleEdit = useCallback((id: string) => {
    const po = orders.find((x) => x.id === id)
    if (!po) return
    setEditTarget(po)
    setModalMode("edit")
    setSelectedPO(null)
    setIsNewModalOpen(true)
  }, [orders])

  const copyPO = useCallback((original: PurchaseOrder) => {
    const copied: PurchaseOrder = {
      ...original,
      id: `po-copy-${Date.now()}`,
      poNo: generatePurchaseOrderNo(),
      status: "Pending",
    }
    setEditTarget(copied)
    setModalMode("copy")
    setSelectedPO(null)
    setIsNewModalOpen(true)
  }, [])

  const handleCopy = useCallback(() => {
    if (selectedCount !== 1) return
    const selectedIdx = Object.keys(rowSelection).find((k) => rowSelection[k])
    if (!selectedIdx) return
    const original = filtered[Number(selectedIdx)]
    if (!original) return
    copyPO(original)
    setRowSelection({})
  }, [selectedCount, rowSelection, filtered, copyPO])

  const handleSend = useCallback(() => {
    if (selectedCount === 0) return
    setShowSendConfirm(true)
  }, [selectedCount])

  const confirmSend = useCallback(() => {
    toast.success(t("purchaseOrder.sentSuccess", { n: selectedCount }))
    setRowSelection({})
    setShowSendConfirm(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCount, t])

  const handleConvertToBill = useCallback((po: PurchaseOrder) => {
    const today = new Date().toISOString().split("T")[0]
    function toIso(d: string) {
      const m = d.match(/^(\d{2})-(\d{2})-(\d{4})$/)
      return m ? `${m[3]}-${m[2]}-${m[1]}` : d
    }
    const draft = {
      id: "",
      billNo: "",
      date: today,
      name: po.name,
      contactId: po.contactId,
      taxId: po.taxId,
      representative: po.representative,
      currency: po.currency,
      exchangeRate: po.exchangeRate,
      issuerInfo: po.billingInfo,
      paymentTerms: po.paymentTerms ?? "",
      issueDate: today,
      dueDate: toIso(po.dueDate),
      purposeAccount: "",
      projectSite: "",
      description: po.description,
      items: po.items.map((item) => ({
        id: item.id,
        item: item.item,
        specification: item.specification,
        quantity: item.quantity,
        uom: item.uom,
        unitPrice: item.unitPrice,
        amount: item.amount,
        taxation: "",
        taxAmount: item.taxAmount,
        remarks: item.remarks,
      })),
      notes: po.notes,
      subtotal: po.subtotal,
      tax: po.tax,
      total: po.total,
      totalKHR: po.totalKHR,
      vat: po.tax,
      status: "Open",
      user: "",
      approvalRef: "",
    }
    sessionStorage.setItem("wabooks_convert_to_bill", JSON.stringify(draft))
    router.push("/purchases/bill")
  }, [router])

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
      toast.error(t("purchaseOrder.nothingToExport"))
      return
    }
    const fileName = `Purchase Order_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportPurchaseOrdersToExcel(filtered, fileName, exportPeriod)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, exportPeriod, t])

  const handlePrint = useCallback(() => {
    printTable(t("purchaseOrder.title"))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t])

  const columns: ColumnDef<PurchaseOrder>[] = useMemo(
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
            aria-label={t("purchaseOrder.selectAll")}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label={t("purchaseOrder.selectRow")}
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
        header: t("purchaseOrder.columns.date"),
        cell: ({ row }) => <span>{row.original.date}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
            {t("purchaseOrder.columns.nameLabel")} <ArrowUpDown className="ml-1 h-3 w-3" />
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
        header: t("purchaseOrder.columns.currency"),
        cell: ({ row }) => <span>{row.original.currency}</span>,
        meta: { minWidth: "90px" },
      },
      {
        accessorKey: "total",
        header: t("purchaseOrder.columns.amount"),
        cell: ({ row }) => {
          const cur = row.original.currency === "USD" ? "$" : "R"
          const dec = row.original.currency === "USD" ? 2 : 0
          return (
            <span>
              {cur}
              {row.original.total.toLocaleString(undefined, { minimumFractionDigits: dec })}
            </span>
          )
        },
        meta: { minWidth: "120px" },
      },
      {
        accessorKey: "status",
        header: t("purchaseOrder.columns.status"),
        cell: ({ row }) => <span>{row.original.status}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "description",
        header: t("purchaseOrder.columns.description"),
        cell: ({ row }) => (
          <span className="text-gray-500">{row.original.description}</span>
        ),
        meta: { minWidth: "200px" },
      },
      {
        accessorKey: "poNo",
        header: ({ column }) => (
          <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
            {t("purchaseOrder.columns.poNo")} <ArrowUpDown className="ml-1 h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => (
          <span className="font-mono text-[#0069B9]">{row.original.poNo}</span>
        ),
        meta: { minWidth: "160px" },
      },
      {
        accessorKey: "author",
        header: t("purchaseOrder.columns.author"),
        cell: ({ row }) => <span className="text-gray-500">{row.original.author}</span>,
        meta: { minWidth: "120px" },
      },
      {
        accessorKey: "lastModifiedDate",
        header: t("purchaseOrder.columns.lastModifiedDate"),
        cell: ({ row }) => <span className="text-gray-500">{row.original.lastModifiedDate}</span>,
        meta: { minWidth: "140px" },
      },
      {
        accessorKey: "lastModifiedBy",
        header: t("purchaseOrder.columns.lastModifiedBy"),
        cell: ({ row }) => <span className="text-gray-500">{row.original.lastModifiedBy}</span>,
        meta: { minWidth: "140px" },
      },
      {
        accessorKey: "issueDate",
        header: t("purchaseOrder.columns.issueDate"),
        cell: ({ row }) => <span>{row.original.issueDate}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "dueDate",
        header: t("purchaseOrder.columns.dueDate"),
        cell: ({ row }) => <span>{row.original.dueDate}</span>,
        meta: { minWidth: "110px" },
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            <POMemoButton
              po={row.original}
              onOpen={() => setMemoOrder(row.original)}
            />
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { minWidth: "48px" },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  )

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title={t("purchaseOrder.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <ViewSetting columns={localizedViewColumns} storageKey="wabooks_po_view_setting_v2" defaultColumns={DEFAULT_PO_VIEW_COLUMNS} onApply={setViewColumns} />
            <Button variant="ghost" size="icon" onClick={handleExport} title={t("purchaseOrder.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => { setModalMode("create"); setEditTarget(null); setIsNewModalOpen(true) }}>
              {t("purchaseOrder.add")}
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
            title={selectedCount > 0 && !canSendSelection ? t("purchaseOrder.sameContactRequired") : undefined}
          >
            <Mail className="h-3.5 w-3.5" /> {t("purchaseOrder.send")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
            onClick={handleCopy}
            disabled={selectedCount !== 1}
          >
            <Copy className="h-3.5 w-3.5" /> {t("purchaseOrder.copy")}
          </Button>
          <span className="mx-1 h-4 w-px bg-gray-300" />
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <SearchInput placeholder={t("purchaseOrder.searchPlaceholder")} onSearch={handleSearch} className="w-64" initialValue={search} />
      </div>

      {/* V1: table + totals + pagination share a single bordered container */}
      <div className="rounded-md border bg-white overflow-hidden flex-1 min-h-0 flex flex-col">
        <ContactsDataTable
          columns={columns}
          data={filtered}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onRowClick={(row) => {
            setSelectedPO(row)
          }}
          columnVisibility={columnVisibility}
          pageSize={pageSize}
          sorting={sorting}
          onSortingChange={setSorting}
          borderless
          emptyState={
            <div className="leading-relaxed">
              {t("purchaseOrder.emptyTitle")}
              <br />
              {t("purchaseOrder.emptyHintBefore")} <span className="text-[#0069B9]">{t("purchaseOrder.add")}</span> {t("purchaseOrder.emptyHintAfter")}
            </div>
          }
          footerData={{
            firstAmountColId: "total",
            labelColId: "date",
            countColId: "name",
            amountAlign: "left",
            labelSticky: false,
            stickyBottom: true,
            khr: { count: khrCount, cells: [{ colId: "total", value: formatKHR(totalKHR) }] },
            usd: { count: usdCount, cells: [{ colId: "total", value: formatUSD(totalUSD) }] },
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

      {/* New Purchase Order Modal */}
      <NewPurchaseOrderModal
        open={isNewModalOpen}
        onOpenChange={(o) => { setIsNewModalOpen(o); if (!o) { setEditTarget(null); setModalMode("create") } }}
        onSave={handleSave}
        editTarget={editTarget}
        mode={modalMode}
      />

      {/* Detail Modal */}
      {selectedPO && (
        <PODetailModal
          open={!!selectedPO}
          onOpenChange={(open) => !open && setSelectedPO(null)}
          po={selectedPO}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onConvertToBill={handleConvertToBill}
          onUpdate={(updated) => {
            setOrders((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
            setSelectedPO(updated)
          }}
        />
      )}

      {(() => {
        const sel = filtered.filter((_, idx) => rowSelection[String(idx)])
        const first = sel[0]
        if (!first) return null
        const bodyLines = [
          t("purchaseOrder.email.greeting", { name: first.name }),
          ``,
          t("purchaseOrder.email.intro", { company: companyName }),
          ``,
          `• ${t("purchaseOrder.email.documentType")} : ${t("purchaseOrder.title")}`,
          `• ${t("purchaseOrder.email.documentNo")}  : ${first.poNo}`,
          `• ${t("purchaseOrder.email.issueDate")}    : ${first.issueDate}`,
          `• ${t("purchaseOrder.email.amount")}        : ${first.currency === "USD" ? "$" : "R"}${first.total.toLocaleString(undefined, { minimumFractionDigits: first.currency === "USD" ? 2 : 0 })}`,
          ``,
          t("purchaseOrder.email.reviewPrompt"),
        ].join("\n")
        return (
          <SendEmailDialog
            open={showSendConfirm}
            onOpenChange={setShowSendConfirm}
            documentType={t("purchaseOrder.title")}
            documentNo={first.poNo}
            contactId={first.contactId}
            recipientName={first.name}
            defaultSubject={t("purchaseOrder.email.subject", { no: first.poNo, name: first.name })}
            defaultBody={bodyLines}
            previewContent={<PurchaseOrderPreview po={first} />}
            onSend={() => confirmSend()}
          />
        )
      })()}

      <MemoPanel
        open={!!memoOrder}
        onOpenChange={(o) => !o && setMemoOrder(null)}
        contactId={memoOrder ? memoKeyForPO(memoOrder.id) : ""}
      />

      <ConfirmDeleteModal
        open={!!pendingDeleteIds}
        onOpenChange={(o) => { if (!o) setPendingDeleteIds(null) }}
        onConfirm={confirmDelete}
        description={
          pendingDeleteIds && pendingDeleteIds.length > 1
            ? t("purchaseOrder.confirmDeleteMany", { n: pendingDeleteIds.length })
            : t("purchaseOrder.confirmDeleteOne")
        }
      />
    </div>
  )
}
