"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "@/hooks/useTranslation"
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
import { toast } from "sonner"
import { exportPurchaseOrdersToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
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
  const count = useMemoStore((s) => s.memos[memoKeyForPO(po.id)]?.length ?? 0)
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
    toast.success(ids.length === 1 ? "Purchase Order deleted" : `${ids.length} Purchase Order(s) deleted`)
    setPendingDeleteIds(null)
  }, [pendingDeleteIds])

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
    toast.success(`${selectedCount} PO(s) sent successfully`)
    setRowSelection({})
    setShowSendConfirm(false)
  }, [selectedCount])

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
      toast.error("No purchase orders to export")
      return
    }
    const fileName = `Purchase Order_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportPurchaseOrdersToExcel(filtered, fileName, exportPeriod)
  }, [filtered, exportPeriod])

  const handlePrint = useCallback(() => {
    printTable("Purchase Order")
  }, [])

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
        accessorKey: "total",
        header: "Amount",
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
        header: "Status",
        cell: ({ row }) => <span>{row.original.status}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <span className="text-gray-500">{row.original.description}</span>
        ),
        meta: { minWidth: "200px" },
      },
      {
        accessorKey: "poNo",
        header: ({ column }) => (
          <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
            Document No. <ArrowUpDown className="ml-1 h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => (
          <span className="font-mono text-[#0069B9]">{row.original.poNo}</span>
        ),
        meta: { minWidth: "160px" },
      },
      {
        accessorKey: "author",
        header: "Author",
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
        header: "Issue Date",
        cell: ({ row }) => <span>{row.original.issueDate}</span>,
        meta: { minWidth: "110px" },
      },
      {
        accessorKey: "dueDate",
        header: "Due Date",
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
        meta: { minWidth: "48px", sticky: "right", stickyOffset: "0px" },
      },
    ],
    []
  )

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      {/* Title row: page title (left) + View / Excel / Print / Add (right) — V1 + V2 Contacts pattern */}
      <div className="flex items-start justify-between gap-3 flex-wrap pb-3 mb-3 border-b border-gray-200">
        <h1 className="text-[20px] font-bold text-gray-800 leading-tight">Purchase Order</h1>
        <div className="flex items-center gap-1">
          <ViewSetting columns={viewColumns} storageKey="wabooks_po_view_setting_v2" defaultColumns={DEFAULT_PO_VIEW_COLUMNS} onApply={setViewColumns} />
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
            onClick={() => { setModalMode("create"); setEditTarget(null); setIsNewModalOpen(true) }}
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
            title={selectedCount > 0 && !canSendSelection ? "Selected purchase orders must be from the same contact" : undefined}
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
            setSelectedPO(row)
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
                      R{totalKHR.toLocaleString()}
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
          `Dear ${first.name},`,
          ``,
          `Purchase Order arrived from ${companyName},`,
          ``,
          `• Document Type : Purchase Order`,
          `• Document No.  : ${first.poNo}`,
          `• Issue Date    : ${first.issueDate}`,
          `• Amount        : ${first.currency === "USD" ? "$" : "R"}${first.total.toLocaleString(undefined, { minimumFractionDigits: first.currency === "USD" ? 2 : 0 })}`,
          ``,
          `Please review the attached document.`,
        ].join("\n")
        return (
          <SendEmailDialog
            open={showSendConfirm}
            onOpenChange={setShowSendConfirm}
            documentType="Purchase Order"
            documentNo={first.poNo}
            contactId={first.contactId}
            recipientName={first.name}
            defaultSubject={`Issued Purchase Order ${first.poNo} to ${first.name}.`}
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
            ? `Would you like to delete these ${pendingDeleteIds.length} Purchase Orders?`
            : "Would you like to delete this Purchase Order?"
        }
      />
    </div>
  )
}
