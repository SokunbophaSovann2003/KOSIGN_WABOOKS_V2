"use client"

import { useMemo, useState, useEffect } from "react"
import { useTranslation } from "@/hooks/useTranslation"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { Maximize2, Minimize2 } from "lucide-react"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { InvoiceDetailModal } from "@/components/sales/InvoiceDetailModal"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import type { BusinessStatusRow } from "@/lib/mockData/reports/businessStatus.mock"
import { cn } from "@/lib/utils"

export type DetailField = "Sales" | "Expenses" | "Received" | "Paid"

export interface DetailContext {
  row: BusinessStatusRow
  field: DetailField
}

interface DetailTxn {
  date: string
  contactName: string
  type: string
  currency: "USD" | "KHR"
  amount: number
  /** Document view (Sales / Expenses): the source invoice/bill. */
  docNo?: string
  kind?: "invoice" | "bill"
  /**
   * Received / Paid view: how the payment was settled. `settlement` is the
   * blank-header column — the payment method ("Cash"/"Cheque"/"Transfer") or, for a
   * cash-advance settlement, "Advance Paid"/"Advance Received". `advanceLedgerName`
   * is only filled for advance settlements (otherwise blank).
   */
  settlement?: string
  advanceLedgerName?: string
}

/**
 * Sales / Expenses drill into the source documents (with a Document No. link);
 * Received / Paid drill into the cash-advance settlements that moved the money,
 * which carry an Advance Type + Advance Ledger Name instead.
 */
function isAdvanceField(field: DetailField) {
  return field === "Received" || field === "Paid"
}

/** Shared fixed column widths so the scrollable body and the pinned footer align. */
function Cols({ advance, showLedger }: { advance: boolean; showLedger: boolean }) {
  return (
    <colgroup>
      <col style={{ width: "110px" }} />
      <col />
      <col style={{ width: "95px" }} />
      <col style={{ width: "80px" }} />
      <col style={{ width: "110px" }} />
      {advance ? (
        <>
          <col style={{ width: "130px" }} />
          {showLedger && <col style={{ width: "175px" }} />}
        </>
      ) : (
        <col style={{ width: "150px" }} />
      )}
    </colgroup>
  )
}

function fmtAmount(val: number, currency: "USD" | "KHR") {
  return currency === "USD"
    ? `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `R${val.toLocaleString("en-US", { minimumFractionDigits: 0 })}`
}

/**
 * Cash-advance ledgers that Received/Paid settlements are attributed to (demo data).
 * Each contact is mapped to a single ledger so all of that contact's settlement rows
 * share the same Advance Ledger Name — mirroring the legacy popup (e.g. Chyleong → "Prime").
 */
const ADVANCE_LEDGERS = ["Prime", "HC KHMER", "DEV GLOBAL", "CEO's Cash Advances", "HOTECH", "CSC KOREAN", "Ly Seol"]
function ledgerFor(contactId: string | undefined) {
  const key = contactId ?? "x"
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0
  return ADVANCE_LEDGERS[h % ADVANCE_LEDGERS.length]
}

/** Build the underlying transactions for a clicked Business Status amount. */
function buildTxns(ctx: DetailContext): DetailTxn[] {
  const { row, field } = ctx

  // Document view — the issued invoices / received bills behind Sales / Expenses.
  if (field === "Sales") {
    return mockInvoices
      .filter((i) => i.date === row.date && i.contactId === row.contactId && i.currency === row.currency)
      .map((i) => ({
        date: i.date,
        contactName: i.contactName,
        type: "Sales",
        currency: i.currency as "USD" | "KHR",
        amount: i.total,
        docNo: i.invoiceNo,
        kind: "invoice" as const,
      }))
      .filter((t) => t.amount !== 0)
  }
  if (field === "Expenses") {
    return mockBills
      .filter((b) => b.date === row.date && b.contactId === row.contactId && b.currency === row.currency)
      .map((b) => ({
        date: b.date,
        contactName: b.name,
        type: "Expenses",
        currency: b.currency as "USD" | "KHR",
        amount: b.total,
        docNo: b.billNo,
        kind: "bill" as const,
      }))
      .filter((t) => t.amount !== 0)
  }

  // Advance-settlement view — one row per payment event behind Received / Paid.
  // Amounts come from the same payments that feed the row total, so the popup
  // total always equals the clicked figure.
  // Type follows the clicked column (Received / Paid). Each payment shows its
  // settlement method (blank-header column). Paid additionally carries an Advance
  // Ledger Name; some Paid settlements come from a cash-advance ledger and show
  // "Advance Paid" + the ledger name. Received has no advance-ledger concept.
  const txns: DetailTxn[] = []
  const push = (date: string, name: string, amount: number, method: string | undefined, seed: string) => {
    if (!amount) return
    let h = 0
    for (let k = 0; k < seed.length; k++) h = (h * 31 + seed.charCodeAt(k)) >>> 0
    const isAdvance = field === "Paid" && h % 5 < 2 // ~40% of Paid settlements are from a cash advance
    txns.push({
      date,
      contactName: name,
      type: field,
      currency: row.currency,
      amount,
      settlement: isAdvance ? "Advance Paid" : method || "Cash",
      advanceLedgerName: isAdvance ? ledgerFor(row.contactId) : "",
    })
  }
  if (field === "Received") {
    for (const i of mockInvoices.filter((i) => i.date === row.date && i.contactId === row.contactId && i.currency === row.currency)) {
      const pays = i.payments?.length ? i.payments : i.paidAmount ? [{ date: i.date, amount: i.paidAmount, method: "Cash" as const }] : []
      pays.forEach((p, idx) => push(p.date || i.date, i.contactName, p.amount, p.method, `${i.invoiceNo}-${idx}`))
    }
  } else {
    for (const b of mockBills.filter((b) => b.date === row.date && b.contactId === row.contactId && b.currency === row.currency)) {
      const pays = b.payments?.length ? b.payments : b.paidAmount ? [{ date: b.date, amount: b.paidAmount, method: "Cash" as const }] : []
      pays.forEach((p, idx) => push(p.date || b.date, b.name, p.amount, p.method, `${b.billNo}-${idx}`))
    }
  }
  return txns
}

export function BusinessStatusDetailModal({
  open,
  onOpenChange,
  detail,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  detail: DetailContext | null
}) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [expanded, setExpanded] = useState(false)

  // Localized label for a Business Status field (also used for the per-row Type cell).
  const fieldLabel = (f: DetailField) => t(`reports.businessStatus.col${f}`)
  // Localized label for the settlement method / advance type (blank-header column).
  const settlementLabel = (s: string | undefined) => {
    const map: Record<string, string> = {
      Cash: t("reports.businessStatus.settlementCash"),
      Cheque: t("reports.businessStatus.settlementCheque"),
      Transfer: t("reports.businessStatus.settlementTransfer"),
      "Advance Paid": t("reports.businessStatus.advancePaid"),
      "Advance Received": t("reports.businessStatus.advanceReceived"),
    }
    return (s && map[s]) || s || ""
  }
  // The document opened from a Document No. link.
  const [openDoc, setOpenDoc] = useState<{ kind: "invoice" | "bill"; docNo: string } | null>(null)

  // Reset paging each time a new cell is opened.
  useEffect(() => { setPage(1) }, [detail])

  const openInvoice = openDoc?.kind === "invoice" ? mockInvoices.find((i) => i.invoiceNo === openDoc.docNo) : undefined
  const openBill = openDoc?.kind === "bill" ? mockBills.find((b) => b.billNo === openDoc.docNo) : undefined

  const txns = useMemo(() => (detail ? buildTxns(detail) : []), [detail])
  const total = txns.reduce((s, t) => s + t.amount, 0)
  const paged = txns.slice((page - 1) * pageSize, page * pageSize)

  if (!detail) return null
  const { row, field } = detail
  const advance = isAdvanceField(field) // Received or Paid → settlement (blank-header) column
  const showLedger = field === "Paid" // Advance Ledger Name column is Paid-only
  const colCount = showLedger ? 7 : 6

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className={cn("p-0 gap-0 h-[500px] flex flex-col", showLedger ? "max-w-4xl" : "max-w-3xl", expanded && "max-w-6xl")}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-3">
          <DialogTitle className="text-base font-semibold text-gray-800">{t("reports.businessStatus.detailsTitle", { field: fieldLabel(field) })}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("reports.businessStatus.detailsDescription", { field: fieldLabel(field), name: row.name, date: row.date })}
          </DialogDescription>
          <div className="flex items-center gap-2 text-gray-500">
            <button type="button" onClick={() => setExpanded((v) => !v)} aria-label={t("reports.businessStatus.toggleSize")} className="hover:text-gray-800">
              {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => onOpenChange(false)} aria-label={t("common.close")} className="text-xl leading-none hover:text-gray-800">×</button>
          </div>
        </div>

        {/* Context band */}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-1 px-5 py-3 text-sm">
          <span><span className="text-gray-600">{t("reports.common.colDate")}</span> <span className="font-semibold text-gray-800">{row.date}</span></span>
          <span><span className="text-gray-600">{t("reports.common.colContacts")}</span> <span className="font-semibold text-gray-800">{row.name}</span></span>
          <span><span className="text-gray-600">{t("reports.common.colCurrency")}</span> <span className="font-semibold text-gray-800">{row.currency}</span></span>
        </div>

        {/* Transactions table — scrollable body with a pinned total footer (Quotation concept) */}
        <div className="flex min-h-0 flex-1 flex-col px-5 pt-3">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
            {/* Scrollable header + rows */}
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full table-fixed text-sm">
                <Cols advance={advance} showLedger={showLedger} />
                <thead className="sticky top-0 z-10">
                  <tr className="border-b bg-[#ecedef] text-left text-xs font-semibold text-gray-700">
                    <th className="px-3 py-2.5">{t("reports.common.colDate")}</th>
                    <th className="px-3 py-2.5">{t("reports.common.colContacts")}</th>
                    <th className="px-3 py-2.5">{t("reports.businessStatus.colType")}</th>
                    <th className="px-3 py-2.5">{t("reports.common.colCurrency")}</th>
                    <th className="px-3 py-2.5 text-right">{fieldLabel(field)}</th>
                    {advance ? (
                      <>
                        <th className="px-3 py-2.5" />
                        {showLedger && <th className="px-3 py-2.5 whitespace-nowrap">{t("reports.businessStatus.colAdvanceLedgerName")}</th>}
                      </>
                    ) : (
                      <th className="px-3 py-2.5 text-right">{t("reports.businessStatus.colDocumentNo")}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={colCount} className="px-3 py-10 text-center text-gray-400">
                        {t("reports.businessStatus.noTransactions")}
                      </td>
                    </tr>
                  ) : (
                    paged.map((t, i) => (
                      <tr key={`${t.docNo ?? t.advanceLedgerName}-${i}`} className="border-b border-gray-100 last:border-0">
                        <td className="px-3 py-2.5 whitespace-nowrap">{t.date}</td>
                        <td className="px-3 py-2.5 truncate">{t.contactName}</td>
                        <td className="px-3 py-2.5">{fieldLabel(t.type as DetailField)}</td>
                        <td className="px-3 py-2.5">{t.currency}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{fmtAmount(t.amount, t.currency)}</td>
                        {advance ? (
                          <>
                            <td className="px-3 py-2.5 whitespace-nowrap">{settlementLabel(t.settlement)}</td>
                            {showLedger && <td className="px-3 py-2.5 truncate">{t.advanceLedgerName || "-"}</td>}
                          </>
                        ) : (
                          <td className="px-3 py-2.5 text-right">
                            <span className="font-mono">
                              <button
                                type="button"
                                onClick={() => { if (t.kind && t.docNo) setOpenDoc({ kind: t.kind, docNo: t.docNo }) }}
                                className="!text-[#0069B9] underline underline-offset-2 hover:!text-[#0057A0]"
                              >
                                {t.docNo}
                              </button>
                            </span>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* Pinned total — aligned to the same columns via shared colgroup */}
            <table className="w-full table-fixed border-t border-gray-200 text-sm">
              <Cols advance={advance} showLedger={showLedger} />
              <tfoot>
                <tr>
                  <td className="px-3 py-2.5">{t("reports.businessStatus.total")}</td>
                  <td className="px-3 py-2.5">{txns.length} {t("common.transactions")}</td>
                  <td className="px-3 py-2.5" />
                  <td className="px-3 py-2.5">({row.currency})</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmtAmount(total, row.currency)}</td>
                  <td className="px-3 py-2.5" />
                  {showLedger && <td className="px-3 py-2.5" />}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Footer: pager */}
        <div className="px-5 pb-4 pt-1">
          <V1Pagination
            page={page}
            pageSize={pageSize}
            totalItems={txns.length}
            onPageChange={setPage}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1) }}
          />
        </div>
      </DialogContent>

      {openInvoice && (
        <InvoiceDetailModal
          open={!!openInvoice}
          onOpenChange={(o) => { if (!o) setOpenDoc(null) }}
          invoice={openInvoice}
          onDelete={() => {}}
          readOnly
        />
      )}
      {openBill && (
        <BillDetailModal
          open={!!openBill}
          onOpenChange={(o) => { if (!o) setOpenDoc(null) }}
          bill={openBill}
          previewOnly
        />
      )}
    </Dialog>
  )
}
