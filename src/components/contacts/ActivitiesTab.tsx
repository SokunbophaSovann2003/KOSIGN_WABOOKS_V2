"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Search, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, ArrowUpDown, ArrowUp, ArrowDown, Plus, Receipt as ReceiptIcon, ReceiptText, Briefcase, FileText, ClipboardList } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuCheckboxItem, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { mockInvoices, saveInvoices, type Invoice } from "@/lib/mockData/invoices.mock"
import { mockBills, saveBills, type Bill } from "@/lib/mockData/bills.mock"
import { mockQuotations, saveQuotations, type Quotation } from "@/lib/mockData/quotations.mock"
import { mockPurchaseOrders, savePurchaseOrders, type PurchaseOrder } from "@/lib/mockData/purchaseOrders.mock"
import { mockReceipts, saveReceipts, type Receipt } from "@/lib/mockData/receipts.mock"
import { NewQuotationModal } from "@/components/sales/NewQuotationModal"
import { NewPurchaseOrderModal } from "@/components/purchases/NewPurchaseOrderModal"
import { NewBillModal } from "@/components/purchases/NewBillModal"
import { InvoiceForm } from "@/components/sales/InvoiceForm"
import { NewReceiptModal } from "@/components/expenses/NewReceiptModal"
import { InvoiceDetailModal } from "@/components/sales/InvoiceDetailModal"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { QuotationDetailModal } from "@/components/sales/QuotationDetailModal"
import { PODetailModal } from "@/components/purchases/PODetailModal"
import { ReceiptDetailModal } from "@/components/expenses/ReceiptDetailModal"

type ActivityKind = "Quotation" | "Purchase Order" | "Sales" | "Expenses" | "Paid"

type PreviewTarget =
  | { type: "invoice"; id: string }
  | { type: "bill"; id: string }
  | { type: "quotation"; id: string }
  | { type: "po"; id: string }
  | { type: "receipt"; id: string }

interface ActivityRow {
  id: string
  dateTime: string
  sortKey: number
  kind: ActivityKind
  log: string
  memo: string
  href?: string
  preview?: PreviewTarget
}

function toTs(d: string): number {
  const [dd, mm, yyyy] = d.split("-")
  const ts = new Date(`${yyyy}-${mm}-${dd}`).getTime()
  return Number.isFinite(ts) ? ts : 0
}

/** Format DD-MM-YYYY date as DD-MM-YYYY HH:MM:SS using a deterministic time from `id`. */
function fmtDateTime(date: string, id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0
  const total = Math.abs(h) % 86400
  const hh = String(Math.floor(total / 3600)).padStart(2, "0")
  const mm = String(Math.floor((total % 3600) / 60)).padStart(2, "0")
  const ss = String(total % 60).padStart(2, "0")
  return `${date} ${hh}:${mm}:${ss}`
}

function fmtMoney(currency: "USD" | "KHR", amount: number): string {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  return `${sym}${amount.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}`
}

function buildActivitiesForContact(contactId: string): ActivityRow[] {
  const rows: ActivityRow[] = []

  mockQuotations.filter(q => q.contactId === contactId).forEach(q => {
    rows.push({
      id: `q-${q.id}`,
      dateTime: fmtDateTime(q.date, `q-${q.id}`),
      sortKey: toTs(q.date),
      kind: "Quotation",
      log: `Issued Quotation ${q.documentNo} of ${fmtMoney(q.currency, q.amount)}`,
      memo: `${q.documentNo} ${q.description ?? ""} ${q.notes ?? ""}`.trim(),
      preview: { type: "quotation", id: q.id },
    })
  })

  mockPurchaseOrders.filter(p => p.contactId === contactId).forEach(p => {
    rows.push({
      id: `po-${p.id}`,
      dateTime: fmtDateTime(p.date, `po-${p.id}`),
      sortKey: toTs(p.date),
      kind: "Purchase Order",
      log: `Created Purchase Order ${p.poNo} of ${fmtMoney(p.currency, p.total)}`,
      memo: `${p.poNo} ${p.description ?? ""} ${p.notes ?? ""}`.trim(),
      preview: { type: "po", id: p.id },
    })
  })

  mockInvoices.filter(i => i.contactId === contactId).forEach(i => {
    rows.push({
      id: `inv-${i.id}`,
      dateTime: fmtDateTime(i.issueDate || i.date, `inv-${i.id}`),
      sortKey: toTs(i.issueDate || i.date),
      kind: "Sales",
      log: `Issued Invoice ${i.invoiceNo} of ${fmtMoney(i.currency, i.total)}`,
      memo: `${i.invoiceNo} ${i.description ?? ""} ${i.notes ?? ""}`.trim(),
      preview: { type: "invoice", id: i.id },
    })
    const pays = i.payments ?? []
    if (pays.length > 0) {
      pays.forEach(p => {
        rows.push({
          id: `inv-paid-${i.id}-${p.id}`,
          dateTime: fmtDateTime(p.date, `inv-paid-${i.id}-${p.id}`),
          sortKey: toTs(p.date),
          kind: "Sales",
          log: `Received payment (${p.method}) for Invoice ${i.invoiceNo} of ${fmtMoney(i.currency, p.amount)}`,
          memo: `${i.invoiceNo}`,
          preview: { type: "invoice", id: i.id },
        })
      })
    } else if (i.status === "Paid") {
      rows.push({
        id: `inv-paid-${i.id}`,
        dateTime: fmtDateTime(i.lastModifiedDate || i.issueDate || i.date, `inv-paid-${i.id}`),
        sortKey: toTs(i.lastModifiedDate || i.issueDate || i.date),
        kind: "Sales",
        log: `Received payment for Invoice ${i.invoiceNo} of ${fmtMoney(i.currency, i.total)}`,
        memo: `${i.invoiceNo}`,
        preview: { type: "invoice", id: i.id },
      })
    }
  })

  mockBills.filter(b => b.contactId === contactId).forEach(b => {
    rows.push({
      id: `bill-${b.id}`,
      dateTime: fmtDateTime(b.issueDate || b.date, `bill-${b.id}`),
      sortKey: toTs(b.issueDate || b.date),
      kind: "Expenses",
      log: `Received Bill ${b.billNo} of ${fmtMoney(b.currency, b.total)}`,
      memo: `${b.billNo} ${b.description ?? ""} ${b.notes ?? ""}`.trim(),
      preview: { type: "bill", id: b.id },
    })
    if (b.status === "Paid") {
      rows.push({
        id: `bill-paid-${b.id}`,
        dateTime: fmtDateTime(b.date, `bill-paid-${b.id}`),
        sortKey: toTs(b.date),
        kind: "Paid",
        log: `Paid Bill ${b.billNo} of ${fmtMoney(b.currency, b.total)}`,
        memo: `${b.billNo}`,
        preview: { type: "bill", id: b.id },
      })
    }
  })

  mockReceipts.filter(r => r.contactId === contactId).forEach(r => {
    rows.push({
      id: `rcpt-${r.id}`,
      dateTime: fmtDateTime(r.date, `rcpt-${r.id}`),
      sortKey: toTs(r.date),
      kind: "Paid",
      log: `Paid Receipt ${r.receiptNo} of ${fmtMoney(r.currency, r.amount)}`,
      memo: `${r.receiptNo} ${r.description ?? ""}`.trim(),
      preview: { type: "receipt", id: r.id },
    })
  })

  return rows
}

const KIND_COLORS: Record<ActivityKind, string> = {
  "Quotation": "bg-purple-50 text-purple-700 border-purple-200",
  "Purchase Order": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Sales": "bg-green-50 text-green-700 border-green-200",
  "Expenses": "bg-orange-50 text-orange-700 border-orange-200",
  "Paid": "bg-red-50 text-red-700 border-red-200",
}

type SortDir = "asc" | "desc" | null
type SortKey = "dateTime" | "kind"

interface ActivitiesTabProps {
  contactId: string
  /** When true, hides "New Activity" and disables clicking activity rows. Used in Trash. */
  readOnly?: boolean
}


export function ActivitiesTab({ contactId, readOnly = false }: ActivitiesTabProps) {
  const { t } = useTranslation()
  const kindLabel = (kind: ActivityKind) => t(`activities.kind.${kind}` as TranslationKey)
  const [activeModal, setActiveModal] = useState<ActivityKind | null>(null)
  const [invoiceType, setInvoiceType] = useState<"tax" | "commercial">("tax")
  const [refreshKey, setRefreshKey] = useState(0)
  const [filterKinds, setFilterKinds] = useState<Set<ActivityKind>>(new Set())
  const [memo, setMemo] = useState("")
  const [pageSize, setPageSize] = useState(15)
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey>("dateTime")
  const [sortDir, setSortDir] = useState<SortDir>("desc")
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null)
  const [editTarget, setEditTarget] = useState<
    | { type: "invoice"; data: Invoice }
    | { type: "bill"; data: Bill }
    | { type: "quotation"; data: Quotation }
    | { type: "po"; data: PurchaseOrder }
    | { type: "receipt"; data: Receipt }
    | null
  >(null)

  const previewInvoice = previewTarget?.type === "invoice" ? mockInvoices.find(i => i.id === previewTarget.id) : null
  const previewBill = previewTarget?.type === "bill" ? mockBills.find(b => b.id === previewTarget.id) : null
  const previewQuotation = previewTarget?.type === "quotation" ? mockQuotations.find(q => q.id === previewTarget.id) : null
  const previewPO = previewTarget?.type === "po" ? mockPurchaseOrders.find(p => p.id === previewTarget.id) : null
  const previewReceipt = previewTarget?.type === "receipt" ? mockReceipts.find(r => r.id === previewTarget.id) : null

  const allRows = useMemo(() => buildActivitiesForContact(contactId), [contactId, refreshKey])

  const filtered = useMemo(() => {
    const rows = allRows.filter(r => {
      if (filterKinds.size > 0 && !filterKinds.has(r.kind)) return false
      if (memo.trim() && !r.memo.toLowerCase().includes(memo.trim().toLowerCase())) return false
      return true
    })
    if (!sortDir) return rows
    return [...rows].sort((a, b) => {
      let cmp = 0
      if (sortKey === "dateTime") cmp = a.sortKey - b.sortKey
      else cmp = a.kind.localeCompare(b.kind)
      return sortDir === "asc" ? cmp : -cmp
    })
  }, [allRows, filterKinds, memo, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  function toggleSort(key: SortKey) {
    if (sortKey !== key) {
      setSortKey(key)
      setSortDir("asc")
      return
    }
    if (sortDir === "asc") setSortDir("desc")
    else if (sortDir === "desc") { setSortDir(null) }
    else setSortDir("asc")
  }

  function SortIcon({ keyName }: { keyName: SortKey }) {
    if (sortKey !== keyName || !sortDir) return <ArrowUpDown className="h-3 w-3 text-gray-400" />
    return sortDir === "asc"
      ? <ArrowUp className="h-3 w-3 text-gray-600" />
      : <ArrowDown className="h-3 w-3 text-gray-600" />
  }

  return (
    <div className="flex flex-col">
      {/* Toolbar — tight to V1 section bar above */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2 flex-shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-[30px] w-40 justify-between text-xs bg-gray-100 border-gray-300 !text-gray-500 hover:bg-gray-200 hover:!text-gray-600">
              <span className="truncate">
                {filterKinds.size === 0
                  ? t("common.all")
                  : filterKinds.size === 1
                    ? kindLabel(Array.from(filterKinds)[0])
                    : t("activities.typesSelected", { count: filterKinds.size })}
              </span>
              <ChevronDown className="h-3.5 w-3.5 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            <DropdownMenuItem
              onClick={() => { setFilterKinds(new Set()); setPage(1) }}
              className="cursor-pointer"
            >
              {t("common.all")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {(["Quotation", "Purchase Order", "Expenses", "Sales", "Paid"] as ActivityKind[]).map(kind => (
              <DropdownMenuCheckboxItem
                key={kind}
                checked={filterKinds.has(kind)}
                onCheckedChange={(checked) => {
                  setFilterKinds(prev => {
                    const next = new Set(prev)
                    if (checked) next.add(kind)
                    else next.delete(kind)
                    return next
                  })
                  setPage(1)
                }}
                onSelect={(e) => e.preventDefault()}
              >
                {kindLabel(kind)}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex items-center gap-2">
          <div className="relative w-48">
            <Input
              value={memo}
              onChange={(e) => { setMemo(e.target.value); setPage(1) }}
              placeholder={t("activities.memoPlaceholder")}
              className="h-[30px] pr-8"
            />
            <Search className="h-3.5 w-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
          {!readOnly && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0] hidden !text-white hover:!text-white">
                  <Plus className="h-4 w-4 mr-1" /> {t("activities.newActivity")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem className="cursor-pointer" onClick={() => { setInvoiceType("commercial"); setActiveModal("Sales") }}>
                  <ReceiptIcon className="mr-2 h-4 w-4" /> {t("activities.commercialInvoice")}
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer" onClick={() => { setInvoiceType("tax"); setActiveModal("Sales") }}>
                  <ReceiptText className="mr-2 h-4 w-4" /> {t("activities.taxInvoice")}
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer" onClick={() => setActiveModal("Expenses")}>
                  <Briefcase className="mr-2 h-4 w-4" /> {t("activities.newBill")}
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer" onClick={() => setActiveModal("Quotation")}>
                  <FileText className="mr-2 h-4 w-4" /> {t("activities.newQuotation")}
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer" onClick={() => setActiveModal("Purchase Order")}>
                  <ClipboardList className="mr-2 h-4 w-4" /> {t("activities.newPurchaseOrder")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Table (scrollable body, sticky header) */}
      <div className="rounded-md border bg-white overflow-hidden">
        <div className="overflow-y-auto h-[360px]">
        <table className="w-full caption-bottom text-sm">
          <thead>
            <tr className="border-b">
              <th className="h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] w-44 sticky top-0 z-10">
                <button
                  onClick={() => toggleSort("dateTime")}
                  className="inline-flex items-center gap-1.5 hover:text-gray-900"
                >
                  {t("activities.colDateTime")} <SortIcon keyName="dateTime" />
                </button>
              </th>
              <th className="h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] w-36 sticky top-0 z-10">
                <button
                  onClick={() => toggleSort("kind")}
                  className="inline-flex items-center gap-1.5 hover:text-gray-900"
                >
                  {t("activities.colType")} <SortIcon keyName="kind" />
                </button>
              </th>
              <th className="h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] sticky top-0 z-10">
                {t("activities.colActivityLog")}
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={3} className="text-center text-sm text-gray-400">
                  <div className="flex items-center justify-center h-[200px]">{t("activities.noActivities")}</div>
                </td>
              </tr>
            ) : paged.map(r => (
              <tr
                key={r.id}
                className="border-b transition-colors cursor-pointer group"
                onClick={() => r.preview && setPreviewTarget(r.preview)}
              >
                <td className="p-2 align-middle text-sm text-gray-700 whitespace-nowrap group-hover:bg-[#f2f9ff]">{r.dateTime}</td>
                <td className="p-2 align-middle text-sm text-gray-700 group-hover:bg-[#f2f9ff]">{kindLabel(r.kind)}</td>
                <td className="p-2 align-middle text-sm text-gray-700 group-hover:bg-[#f2f9ff]">{r.log}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* Footer: transaction count */}
      <div className="flex items-center justify-between pt-3 text-sm flex-shrink-0">
        <span className="text-gray-500">{filtered.length} {t("common.transactions")}</span>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-2 text-sm flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">{t("common.rowsPerPage")}</span>
          <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(1) }}>
            <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[7, 15, 30, 50].map(s => <SelectItem key={s} value={String(s)}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <span className="text-gray-500 ml-2">
            {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, filtered.length)} {t("common.of")} {filtered.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-[30px] w-8" disabled={safePage === 1} onClick={() => setPage(1)}>
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-[30px] w-8" disabled={safePage === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="px-2 text-gray-600">{t("common.page")} {safePage} {t("common.of")} {totalPages}</span>
          <Button variant="outline" size="icon" className="h-[30px] w-8" disabled={safePage === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-[30px] w-8" disabled={safePage === totalPages} onClick={() => setPage(totalPages)}>
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Inline creation modals */}
      <NewQuotationModal
        open={activeModal === "Quotation"}
        onOpenChange={(o) => !o && setActiveModal(null)}
        initialContactId={contactId}
        onSave={(q: Quotation) => {
          mockQuotations.unshift({ ...q, contactId })
          saveQuotations()
          setRefreshKey(k => k + 1)
          setActiveModal(null)
          toast.success(t("activities.toast.quotationCreated"))
        }}
      />
      <NewPurchaseOrderModal
        open={activeModal === "Purchase Order"}
        onOpenChange={(o) => !o && setActiveModal(null)}
        initialContactId={contactId}
        onSave={(po: PurchaseOrder) => {
          mockPurchaseOrders.unshift({ ...po, contactId })
          savePurchaseOrders()
          setRefreshKey(k => k + 1)
          setActiveModal(null)
          toast.success(t("activities.toast.purchaseOrderCreated"))
        }}
      />
      <NewBillModal
        open={activeModal === "Expenses"}
        onOpenChange={(o) => !o && setActiveModal(null)}
        initialContactId={contactId}
        onSave={(b: Bill) => {
          mockBills.unshift({ ...b, contactId })
          saveBills()
          setRefreshKey(k => k + 1)
          setActiveModal(null)
          toast.success(t("activities.toast.billCreated"))
        }}
      />
      {activeModal === "Sales" && (
        <InvoiceForm
          type={invoiceType}
          open
          onOpenChange={(o) => !o && setActiveModal(null)}
          initialContactId={contactId}
          onSave={(inv: Invoice) => {
            mockInvoices.unshift({ ...inv, contactId })
            saveInvoices()
            setRefreshKey(k => k + 1)
            setActiveModal(null)
            toast.success(t("activities.toast.invoiceCreated"))
          }}
        />
      )}
      {previewInvoice && (
        <InvoiceDetailModal
          open
          onOpenChange={(o) => !o && setPreviewTarget(null)}
          invoice={previewInvoice}
          onDelete={(id) => {
            const idx = mockInvoices.findIndex(i => i.id === id)
            if (idx >= 0) mockInvoices.splice(idx, 1)
            saveInvoices()
            setPreviewTarget(null)
            setRefreshKey(k => k + 1)
          }}
          onEdit={() => {
            setEditTarget({ type: "invoice", data: previewInvoice })
            setPreviewTarget(null)
          }}
          onUpdate={(updated: Invoice) => {
            const idx = mockInvoices.findIndex(i => i.id === updated.id)
            if (idx >= 0) mockInvoices[idx] = updated
            saveInvoices()
            setRefreshKey(k => k + 1)
          }}
        />
      )}
      {previewBill && (
        <BillDetailModal
          open
          onOpenChange={(o) => !o && setPreviewTarget(null)}
          bill={previewBill}
          onDelete={(id) => {
            const idx = mockBills.findIndex(b => b.id === id)
            if (idx >= 0) mockBills.splice(idx, 1)
            saveBills()
            setPreviewTarget(null)
            setRefreshKey(k => k + 1)
          }}
          onEdit={() => {
            setEditTarget({ type: "bill", data: previewBill })
            setPreviewTarget(null)
          }}
        />
      )}
      {previewQuotation && (
        <QuotationDetailModal
          open
          onOpenChange={(o) => !o && setPreviewTarget(null)}
          quotation={previewQuotation}
          onDelete={(id) => {
            const idx = mockQuotations.findIndex(q => q.id === id)
            if (idx >= 0) mockQuotations.splice(idx, 1)
            saveQuotations()
            setPreviewTarget(null)
            setRefreshKey(k => k + 1)
          }}
          onEdit={() => {
            setEditTarget({ type: "quotation", data: previewQuotation })
            setPreviewTarget(null)
          }}
        />
      )}
      {previewPO && (
        <PODetailModal
          open
          onOpenChange={(o) => !o && setPreviewTarget(null)}
          po={previewPO}
          onDelete={(id) => {
            const idx = mockPurchaseOrders.findIndex(p => p.id === id)
            if (idx >= 0) {
              mockPurchaseOrders.splice(idx, 1)
              savePurchaseOrders()
            }
            setPreviewTarget(null)
            setRefreshKey(k => k + 1)
          }}
          onEdit={() => {
            setEditTarget({ type: "po", data: previewPO })
            setPreviewTarget(null)
          }}
        />
      )}
      {previewReceipt && (
        <ReceiptDetailModal
          open
          onOpenChange={(o) => !o && setPreviewTarget(null)}
          receipt={previewReceipt}
          onDelete={(id) => {
            const idx = mockReceipts.findIndex(r => r.id === id)
            if (idx >= 0) mockReceipts.splice(idx, 1)
            setPreviewTarget(null)
            setRefreshKey(k => k + 1)
          }}
          onEdit={() => {
            setEditTarget({ type: "receipt", data: previewReceipt })
            setPreviewTarget(null)
          }}
        />
      )}

      {/* Edit modals — opened from detail modal's Edit button */}
      {editTarget?.type === "invoice" && (
        <InvoiceForm
          type={editTarget.data.type}
          open
          onOpenChange={(o) => !o && setEditTarget(null)}
          initialContactId={contactId}
          editTarget={editTarget.data}
          mode="edit"
          onSave={(updated: Invoice) => {
            const idx = mockInvoices.findIndex(i => i.id === updated.id)
            if (idx >= 0) mockInvoices[idx] = updated
            else mockInvoices.unshift(updated)
            saveInvoices()
            setRefreshKey(k => k + 1)
            setEditTarget(null)
            toast.success(t("activities.toast.invoiceUpdated"))
          }}
        />
      )}
      {editTarget?.type === "bill" && (
        <NewBillModal
          open
          onOpenChange={(o) => !o && setEditTarget(null)}
          initialContactId={contactId}
          editTarget={editTarget.data}
          mode="edit"
          onSave={(updated: Bill) => {
            const idx = mockBills.findIndex(b => b.id === updated.id)
            if (idx >= 0) mockBills[idx] = updated
            else mockBills.unshift(updated)
            saveBills()
            setRefreshKey(k => k + 1)
            setEditTarget(null)
            toast.success(t("activities.toast.billUpdated"))
          }}
        />
      )}
      {editTarget?.type === "quotation" && (
        <NewQuotationModal
          open
          onOpenChange={(o) => !o && setEditTarget(null)}
          initialContactId={contactId}
          editTarget={editTarget.data}
          mode="edit"
          onSave={(updated: Quotation) => {
            const idx = mockQuotations.findIndex(q => q.id === updated.id)
            if (idx >= 0) mockQuotations[idx] = updated
            else mockQuotations.unshift(updated)
            saveQuotations()
            setRefreshKey(k => k + 1)
            setEditTarget(null)
            toast.success(t("activities.toast.quotationUpdated"))
          }}
        />
      )}
      {editTarget?.type === "po" && (
        <NewPurchaseOrderModal
          open
          onOpenChange={(o) => !o && setEditTarget(null)}
          initialContactId={contactId}
          editTarget={editTarget.data}
          mode="edit"
          onSave={(updated: PurchaseOrder) => {
            const idx = mockPurchaseOrders.findIndex(p => p.id === updated.id)
            if (idx >= 0) mockPurchaseOrders[idx] = updated
            else mockPurchaseOrders.unshift(updated)
            savePurchaseOrders()
            setRefreshKey(k => k + 1)
            setEditTarget(null)
            toast.success(t("activities.toast.purchaseOrderUpdated"))
          }}
        />
      )}
      {editTarget?.type === "receipt" && (
        <NewReceiptModal
          open
          onOpenChange={(o) => !o && setEditTarget(null)}
          initialContactId={contactId}
          editTarget={editTarget.data}
          mode="edit"
          onSave={(updated: Receipt) => {
            const idx = mockReceipts.findIndex(r => r.id === updated.id)
            if (idx >= 0) mockReceipts[idx] = updated
            else mockReceipts.unshift(updated)
            saveReceipts()
            setRefreshKey(k => k + 1)
            setEditTarget(null)
            toast.success(t("activities.toast.receiptUpdated"))
          }}
        />
      )}
    </div>
  )
}
