"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip"
import { HelpCircle, Lock, Maximize2, Minimize2, X } from "lucide-react"
import { mockInvoices, type Invoice } from "@/lib/mockData/invoices.mock"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { mockCreditConfirmations } from "@/lib/mockData/creditConfirmations.mock"
import type { Receipt } from "@/types/receipt.types"
import { InvoiceDetailModal } from "@/components/sales/InvoiceDetailModal"
import { ReceiptDetailModal } from "@/components/expenses/ReceiptDetailModal"
import {
  getOverride, setOverride, clearOverride, type BalanceOverride,
} from "@/lib/utils/arApBalance"
import { cn, parseDDMMYYYY } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import Link from "next/link"
import { toast } from "@/lib/ui/app-toast"

interface TxRow {
  id: string
  rawDate: Date
  date: string          // DD-MM-YYYY
  debit: number         // Sales (AR) / Expenses (AP)
  credit: number        // Received (AR) / Paid (AP)
  balance: number       // Running balance after this row
  linkRef: string       // Document number (e.g. IV..., R-...)
  linkId: string        // Source entity id for opening detail modal
  isForwarded?: boolean
}

function fmtDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0")
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const yy = d.getFullYear()
  return `${dd}-${mm}-${yy}`
}

function buildArTransactions(contactId: string, currency: string): TxRow[] {
  const txs: TxRow[] = []
  for (const inv of mockInvoices.filter(i => i.contactId === contactId && i.currency === currency)) {
    const issued = parseDDMMYYYY(inv.issueDate || inv.date)
    txs.push({
      id: `inv-${inv.id}`,
      rawDate: issued,
      date: fmtDate(issued),
      debit: inv.total,
      credit: 0,
      balance: 0,
      linkRef: inv.invoiceNo,
      linkId: inv.id,
    })
    for (const pay of inv.payments ?? []) {
      const paid = parseDDMMYYYY(pay.date)
      txs.push({
        id: `inv-${inv.id}-pay-${pay.id}`,
        rawDate: paid,
        date: fmtDate(paid),
        debit: 0,
        credit: pay.amount,
        balance: 0,
        linkRef: inv.invoiceNo,
        linkId: inv.id,
      })
    }
  }
  // Confirmed bank credits for this contact appear as received payments.
  // These represent payments against forwarded balances (invoice already closed for tax).
  for (const cc of mockCreditConfirmations.filter(
    c => c.status === "Confirmed" && c.fromContactId === contactId && c.currency === currency
  )) {
    const d = parseDDMMYYYY(cc.date)
    txs.push({
      id: `cc-${cc.id}`,
      rawDate: d,
      date: fmtDate(d),
      debit: 0,
      credit: cc.received,
      balance: 0,
      linkRef: cc.accountNickname || cc.accountNo,
      linkId: `cc-${cc.id}`,
    })
  }
  return txs
}

function buildApTransactions(contactId: string, currency: string): TxRow[] {
  const txs: TxRow[] = []
  for (const r of mockReceipts.filter(rec => rec.contactId === contactId && rec.currency === currency)) {
    const issued = parseDDMMYYYY(r.date)
    txs.push({
      id: `rec-${r.id}`,
      rawDate: issued,
      date: fmtDate(issued),
      debit: r.amount,
      credit: 0,
      balance: 0,
      linkRef: r.receiptNo,
      linkId: r.id,
    })
  }
  return txs
}

// Currencies the contact actually has activity in (for the toggle). A contact
// can transact in more than one currency (e.g. a USD-default customer with a
// KHR invoice); each currency is its own ledger, so the modal shows one at a time.
function getContactCurrencies(type: "AR" | "AP", contactId: string): ("USD" | "KHR")[] {
  const set = new Set<string>()
  if (type === "AR") {
    for (const inv of mockInvoices) if (inv.contactId === contactId) set.add(inv.currency)
    for (const cc of mockCreditConfirmations) {
      if (cc.status === "Confirmed" && cc.fromContactId === contactId) set.add(cc.currency)
    }
  } else {
    for (const r of mockReceipts) if (r.contactId === contactId) set.add(r.currency)
  }
  return Array.from(set).filter((c): c is "USD" | "KHR" => c === "USD" || c === "KHR")
}

interface ArApHistoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: "AR" | "AP"
  contactId: string
  contactName: string
  currency: "USD" | "KHR"
}

export function ArApHistoryModal({
  open, onOpenChange, type, contactId, contactName, currency,
}: ArApHistoryModalProps) {
  const { t } = useTranslation()
  // `currency` is the contact's primary; `activeCurrency` is the ledger being viewed.
  // A contact may have activity in several currencies — each is a separate ledger.
  const [activeCurrency, setActiveCurrency] = useState<"USD" | "KHR">(currency)
  const availableCurrencies = useMemo(() => {
    const found = getContactCurrencies(type, contactId)
    return Array.from(new Set([currency, ...found])) as ("USD" | "KHR")[]
  }, [type, contactId, currency])
  const sym = activeCurrency === "USD" ? "$" : "R"
  const today = new Date().toISOString().split("T")[0]
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

  const [from, setFrom] = useState(monthAgo)
  const [to, setTo] = useState(today)
  const [appliedFrom, setAppliedFrom] = useState(monthAgo)
  const [appliedTo, setAppliedTo] = useState(today)
  const [isMaximized, setIsMaximized] = useState(false)
  const [bfOpen, setBfOpen] = useState(false)
  const [bfDate, setBfDate] = useState(today)
  const [bfAmount, setBfAmount] = useState("")
  const [override, setOverrideState] = useState<BalanceOverride | null>(null)
  const [detailInvoice, setDetailInvoice] = useState<Invoice | null>(null)
  const [detailReceipt, setDetailReceipt] = useState<Receipt | null>(null)
  const dataVersion = useRef(0)

  // Load the opening-balance anchor when the modal opens / contact changes.
  // The opening balance can be entered here (legacy trco_0004 parity) AND in
  // Settings → Environment → Balance Forwarding (two entry points, like legacy).
  // The date is the as-of cut-off (forw_dt), not just a label.
  // Reset to the contact's primary currency whenever the modal (re)opens.
  useEffect(() => {
    if (open) setActiveCurrency(currency)
  }, [open, contactId, type, currency])

  useEffect(() => {
    if (!open) return
    const ov = getOverride(type, contactId, activeCurrency)
    setOverrideState(ov)
    setBfDate(ov?.date ?? today)
    setBfAmount(ov ? String(ov.amount) : "")
    setBfOpen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type, contactId, activeCurrency])

  const allTxs = useMemo(
    () => (type === "AR"
      ? buildArTransactions(contactId, activeCurrency)
      : buildApTransactions(contactId, activeCurrency)),
    // dataVersion in deps to refetch after detail-modal mutations
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [type, contactId, activeCurrency, dataVersion.current]
  )

  const { rows, forwardedDate, forwardedBalance, totalDebit, totalCredit, finalBalance, displayBalance } = useMemo(() => {
    const fromD = new Date(appliedFrom)
    const toD = new Date(appliedTo)
    toD.setHours(23, 59, 59, 999)

    const sorted = [...allTxs].sort((a, b) => a.rawDate.getTime() - b.rawDate.getTime())

    let cutoff: Date | null = null
    let baseBalance = 0
    let fwdDate = ""

    if (override) {
      // Manual opening balance: hide everything before override date,
      // start running balance from override.amount on that date.
      cutoff = parseDDMMYYYY(override.date)
      baseBalance = override.amount
      fwdDate = fmtDate(cutoff)
    } else {
      // Auto carry-forward: sum debit-credit before fromD
      let auto = 0
      for (const t of sorted) {
        if (t.rawDate < fromD) auto += t.debit - t.credit
      }
      baseBalance = auto
      fwdDate = "" // shown as just "Balance Forwarded" without date
    }

    const inRange = sorted.filter(t => {
      if (cutoff && t.rawDate < cutoff) return false
      return t.rawDate >= fromD && t.rawDate <= toD
    })

    let running = baseBalance
    const computedRows: TxRow[] = inRange.map(t => {
      running = running + t.debit - t.credit
      return { ...t, balance: running }
    })

    const tDebit = computedRows.reduce((s, r) => s + r.debit, 0)
    const tCredit = computedRows.reduce((s, r) => s + r.credit, 0)

    // All-time balance shown in the identity row (must equal the contact badge).
    // With a manual override: start from override.amount and add txs on/after the cutoff.
    // Without one: sum every transaction from zero — do NOT add baseBalance, since the
    // auto baseBalance is the pre-range slice and is already included in this full sum
    // (adding it would double-count the pre-range transactions).
    let display = override ? baseBalance : 0
    for (const t of sorted) {
      if (cutoff && t.rawDate < cutoff) continue
      display += t.debit - t.credit
    }

    return {
      rows: computedRows,
      forwardedDate: fwdDate,
      forwardedBalance: baseBalance,
      totalDebit: tDebit,
      totalCredit: tCredit,
      finalBalance: running,
      displayBalance: display,
    }
  }, [allTxs, appliedFrom, appliedTo, override])

  function fmt(n: number) {
    return `${sym}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  function handleSearch() {
    setAppliedFrom(from)
    setAppliedTo(to)
  }

  function handleSaveBf() {
    const amt = Number(bfAmount)
    if (!bfDate) { toast.error(t("arApHistory.toast.bfDateRequired")); return }
    if (Number.isNaN(amt)) { toast.error(t("arApHistory.toast.validAmount", { label: type === "AR" ? "A/R" : "A/P" })); return }
    const ov: BalanceOverride = { date: bfDate, amount: amt }
    setOverride(type, contactId, activeCurrency, ov)
    setOverrideState(ov)
    setBfOpen(false)
    toast.success(t("arApHistory.toast.openingBalanceSaved", { type }))
  }

  function handleClearBf() {
    clearOverride(type, contactId, activeCurrency)
    setOverrideState(null)
    setBfAmount("")
    setBfOpen(false)
    toast.success(t("arApHistory.toast.openingBalanceCleared", { type }))
  }

  function handleLinkClick(row: TxRow) {
    if (row.linkId.startsWith("cc-")) return // credit confirmation — no detail modal yet
    if (type === "AR") {
      const inv = mockInvoices.find(i => i.id === row.linkId)
      if (inv) setDetailInvoice(inv)
    } else {
      const rec = mockReceipts.find(r => r.id === row.linkId)
      if (rec) setDetailReceipt(rec)
    }
  }

  const debitLabel = type === "AR" ? t("arApHistory.sales") : t("arApHistory.expenses")
  const creditLabel = type === "AR" ? t("arApHistory.received") : t("arApHistory.paid")
  const balanceLabel = type === "AR" ? t("arApHistory.arBalance") : t("arApHistory.apBalance")
  const linkColumnLabel = type === "AR" ? t("arApHistory.invoice") : t("arApHistory.expense")
  const apLabel = type === "AR" ? "A/R" : "A/P"
  const helpText = type === "AR" ? t("arApHistory.helpAr") : t("arApHistory.helpAp")
  // Balance Forwarding Date is a one-time anchor (legacy forw_dt): once set it
  // locks, but the opening amount can still be updated afterward.
  const dateLocked = !!override

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          hideClose
          className={cn(
            "overflow-hidden flex flex-col",
            isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-[860px] max-h-[80vh]"
          )}
        >
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>{t("arApHistory.title", { type })}</DialogTitle>
            <div className="absolute right-4 top-4 flex items-center gap-1">
              <button
                className="h-6 w-6 inline-flex items-center justify-center rounded opacity-70 hover:opacity-100 hover:bg-accent transition-opacity"
                onClick={() => setIsMaximized(v => !v)}
              >
                {isMaximized
                  ? <Minimize2 className="h-4 w-4" />
                  : <Maximize2 className="h-4 w-4" />}
              </button>
              <DialogClose className="h-6 w-6 inline-flex items-center justify-center rounded opacity-70 hover:opacity-100 hover:bg-accent transition-opacity">
                <X className="h-4 w-4" />
                <span className="sr-only">{t("common.close")}</span>
              </DialogClose>
            </div>
          </DialogHeader>

          {/* Subtitle row + Balance Forwarding + Help on the right */}
          <div className="flex items-center justify-between flex-shrink-0 -mt-2">
            <p className="text-xs text-gray-500">{t("arApHistory.transactionHistory")}</p>
            <div className="flex items-center gap-2 relative">
              <Button
                variant="outline"
                size="sm"
                className="h-[30px] text-xs"
                onClick={() => setBfOpen(v => !v)}
              >
                {t("arApHistory.balanceForwarding")}
              </Button>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="h-[30px] w-7 inline-flex items-center justify-center rounded hover:bg-gray-100">
                      <HelpCircle className="h-4 w-4 text-gray-400" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs">
                    <p className="text-xs">{helpText}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {/* Editable Balance Forwarding panel (legacy trco_0004 parity).
                  Date = the as-of cut-off (forw_dt); A/R/P = the opening amount.
                  The same value can also be set in Settings → Environment → Balance
                  Forwarding, so a quick link is offered below. */}
              {bfOpen && (
                <div className="absolute right-0 top-9 z-10 bg-white border rounded-md shadow-lg p-3 w-[420px]">
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="text-[11px] text-gray-600 mb-0.5 flex items-center gap-1">
                        {t("arApHistory.balanceForwardingDate")} <span className="text-red-500">*</span>
                        {dateLocked && <Lock className="h-3 w-3 text-gray-400" />}
                      </label>
                      <DatePicker
                        value={bfDate}
                        onChange={setBfDate}
                        disabled={dateLocked}
                        clearable={false}
                      />
                    </div>
                    <div className="w-32">
                      <label className="text-[11px] text-gray-600 mb-0.5 block">
                        {apLabel} <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        value={bfAmount}
                        onChange={e => setBfAmount(e.target.value)}
                        className="h-[30px] text-xs text-right"
                      />
                    </div>
                    <div className="flex flex-col gap-1 pt-4">
                      <Button
                        size="sm"
                        className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0] text-xs px-4 !text-white hover:!text-white"
                        onClick={handleSaveBf}
                      >
                        {t("arApHistory.save")}
                      </Button>
                    </div>
                  </div>
                  {dateLocked && (
                    <p className="text-[10px] text-gray-500 mt-2 leading-snug flex items-start gap-1">
                      <Lock className="h-3 w-3 mt-0.5 flex-shrink-0 text-gray-400" />
                      {t("arApHistory.dateLockedNote", { type })}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    {override ? (
                      <button
                        className="text-[11px] text-red-500 hover:underline"
                        onClick={handleClearBf}
                      >
                        {t("arApHistory.clearOpeningBalance")}
                      </button>
                    ) : <span />}
                    <Link
                      href="/settings/environment"
                      className="text-[11px] text-blue-600 hover:underline"
                    >
                      {t("arApHistory.goToBalanceForwarding")} →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Identity + filter row */}
          <div className="flex flex-wrap items-center gap-3 text-sm flex-shrink-0">
            <span className="text-gray-600 truncate max-w-[280px]">
              {t("arApHistory.contacts")} <span className="font-medium text-gray-800">{contactName}</span>
            </span>
            <span className="text-gray-300">|</span>
            <span className="text-gray-600">
              {type} :{" "}
              <span className={cn(
                "font-semibold",
                displayBalance > 0 ? (type === "AR" ? "text-primary" : "text-orange-600") : "text-gray-800"
              )}>
                {fmt(displayBalance)}
              </span>
            </span>
            {availableCurrencies.length > 1 && (
              <>
                <span className="text-gray-300">|</span>
                <div className="flex items-center gap-1">
                  {availableCurrencies.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setActiveCurrency(c)}
                      className={cn(
                        "h-[24px] px-2.5 rounded text-xs border transition-colors",
                        activeCurrency === c
                          ? "bg-[#0069B9] text-white border-[#0069B9]"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}
            <span className="text-gray-300">|</span>
            <div className="flex items-center gap-1.5 ml-auto">
              <DatePicker value={from} onChange={setFrom} max={to || undefined} className="w-[120px]" clearable={false} />
              <span className="text-gray-400">~</span>
              <DatePicker value={to} onChange={setTo} min={from || undefined} className="w-[120px]" clearable={false} />
              <Button size="sm" className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0] text-xs px-4 !text-white hover:!text-white" onClick={handleSearch}>
                {t("arApHistory.search")}
              </Button>
            </div>
          </div>

          {/* Table */}
          <div className="border rounded-md overflow-auto flex-1 min-h-[200px]">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b sticky top-0">
                <tr>
                  <th className="text-left px-3 py-2 text-sm font-bold text-gray-600 w-32">{t("arApHistory.colDate")}</th>
                  <th className="text-right px-3 py-2 text-sm font-bold text-gray-600">{debitLabel}</th>
                  <th className="text-right px-3 py-2 text-sm font-bold text-gray-600">{creditLabel}</th>
                  <th className="text-right px-3 py-2 text-sm font-bold text-gray-600">{balanceLabel}</th>
                  <th className="px-3 py-2 w-28"></th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="px-3 py-2 text-xs text-gray-600">
                    {forwardedDate || (
                      <span className="font-medium text-amber-700">{t("arApHistory.balanceForwarded")}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right text-xs text-gray-500">—</td>
                  <td className="px-3 py-2 text-right text-xs text-gray-500">—</td>
                  <td className="px-3 py-2 text-right text-xs font-medium text-gray-800">{fmt(forwardedBalance)}</td>
                  <td className="px-3 py-2 text-xs text-amber-600 italic">{t("arApHistory.balanceForwardedNote")}</td>
                </tr>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-gray-400 text-xs">
                      <div className="flex items-center justify-center h-[200px]">{type === "AR" ? t("arApHistory.noRowsAr") : t("arApHistory.noRowsAp")}</div>
                    </td>
                  </tr>
                ) : (
                  rows.map(row => (
                    <tr key={row.id} className="border-b last:border-b-0 hover:bg-[#f2f9ff]">
                      <td className="px-3 py-2 text-xs text-gray-600">{row.date}</td>
                      <td className="px-3 py-2 text-right text-xs text-gray-800">
                        {row.debit > 0 ? fmt(row.debit) : "—"}
                      </td>
                      <td className="px-3 py-2 text-right text-xs text-gray-800">
                        {row.credit > 0 ? fmt(row.credit) : "—"}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-medium text-gray-800">
                        {fmt(row.balance)}
                      </td>
                      <td className="px-3 py-2">
                        {row.linkId.startsWith("cc-") ? (
                          <span className="text-xs text-emerald-600 font-medium">{t("arApHistory.creditConf")}</span>
                        ) : (
                          <button
                            className="text-xs text-blue-600 hover:underline"
                            onClick={() => handleLinkClick(row)}
                          >
                            {linkColumnLabel}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-gray-50 border-t sticky bottom-0">
                <tr>
                  <td className="px-3 py-2 text-xs font-semibold text-gray-700">{t("arApHistory.total")}</td>
                  <td className="px-3 py-2 text-right text-xs font-semibold text-gray-800">{fmt(totalDebit)}</td>
                  <td className="px-3 py-2 text-right text-xs font-semibold text-gray-800">
                    {totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-3 py-2 text-right text-xs font-semibold text-gray-800">{fmt(finalBalance)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Nested Invoice Detail (AR) */}
      {detailInvoice && (
        <InvoiceDetailModal
          open={!!detailInvoice}
          onOpenChange={(o) => !o && setDetailInvoice(null)}
          invoice={detailInvoice}
          onDelete={() => setDetailInvoice(null)}
          onEdit={() => {}}
          readOnly
          onUpdate={(updated) => {
            const idx = mockInvoices.findIndex(i => i.id === updated.id)
            if (idx >= 0) mockInvoices[idx] = updated
            setDetailInvoice(updated)
            dataVersion.current++
          }}
        />
      )}

      {/* Nested Receipt Detail (AP) */}
      {detailReceipt && (
        <ReceiptDetailModal
          open={!!detailReceipt}
          onOpenChange={(o) => !o && setDetailReceipt(null)}
          receipt={detailReceipt}
          onDelete={() => setDetailReceipt(null)}
        />
      )}
    </>
  )
}
