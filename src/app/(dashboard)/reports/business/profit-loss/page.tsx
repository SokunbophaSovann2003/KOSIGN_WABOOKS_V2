"use client"

import { useMemo, useState, useCallback } from "react"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { ChevronUp, Download, Info, Printer, Search, X } from "lucide-react"
import type { PLType, PLDetailRow } from "@/lib/mockData/reports/profitLoss.mock"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"

type Currency = "KHR" | "USD"

function fmt(val: number, currency: Currency) {
  if (val === 0) return "-"
  return currency === "USD"
    ? `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `R${Math.round(val).toLocaleString("en-US")}`
}

function fmtDate(d?: Date) {
  if (!d) return ""
  const dd = String(d.getDate()).padStart(2, "0")
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  return `${dd}-${mm}-${d.getFullYear()}`
}

export default function ProfitLossPage() {
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_profitloss_filter_date_from", new Date("2026-04-07").toISOString())
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_profitloss_filter_date_to", new Date("2026-05-07").toISOString())
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [baseCurrency, setBaseCurrency] = useState<Currency>("KHR")
  const [exchangeRate, setExchangeRate] = useState(4011)
  const [includeNoPurpose, setIncludeNoPurpose] = useState(true)
  const [includeVat, setIncludeVat] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [detailModal, setDetailModal] = useState<{ label: string; rows: PLDetailRow[] } | null>(null)

  const handleSearch = () => {
    setSubmitted(true)
    setFiltersOpen(true)
  }

  const handleBackToInquiry = () => {
    setSubmitted(false)
    setFiltersOpen(true)
  }

  const periodLabel = dateFrom && dateTo
    ? `${fmtDate(dateFrom)} ~ ${fmtDate(dateTo)}`
    : "All"
  const baseLabel = baseCurrency === "USD"
    ? `USD (USD 1 = R${exchangeRate.toLocaleString("en-US")})`
    : `KHR (USD 1 = R${exchangeRate.toLocaleString("en-US")})`

  // Build P&L tree from live invoices + bills for the selected date range
  const { livePLKhr, livePLDetails, netProfitKhr } = useMemo(() => {
    const inRange = (dateStr: string) => {
      if (!dateFrom && !dateTo) return true
      const m = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/)
      if (!m) return true
      const d = new Date(+m[3], +m[2] - 1, +m[1])
      if (dateFrom && d < new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate())) return false
      if (dateTo && d > new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate())) return false
      return true
    }
    const toKHR = (amt: number, cur: "USD" | "KHR", rate: number) => cur === "KHR" ? amt : Math.round(amt * rate)
    const filteredInv = mockInvoices.filter((inv) => inRange(inv.date))
    const filteredBill = mockBills.filter((bill) => inRange(bill.date))
    const filteredReceipts = mockReceipts.filter((r) => inRange(r.date) && r.status === "Approved")

    const details: Record<string, PLDetailRow[]> = {}
    const addDetail = (key: string, row: PLDetailRow) => { if (!details[key]) details[key] = []; details[key].push(row) }

    // ── Sales ────────────────────────────────────────────────────────────────
    const invByPurpose = new Map<string, typeof filteredInv>()
    let invNoPurposeKHR = 0
    for (const inv of filteredInv) {
      const amount = includeVat ? inv.total : inv.subtotal
      const khrAmt = toKHR(amount, inv.currency, inv.exchangeRate || exchangeRate)
      if (!inv.purposeAccount) {
        invNoPurposeKHR += khrAmt
        addDetail("no-purpose-sales", { date: inv.date, purposeAccount: "No Purpose", description: inv.description, contacts: inv.contactName, currency: inv.currency, amount })
      } else {
        const cur = invByPurpose.get(inv.purposeAccount) ?? []
        cur.push(inv)
        invByPurpose.set(inv.purposeAccount, cur)
        addDetail(inv.purposeAccount, { date: inv.date, purposeAccount: inv.purposeAccount, description: inv.description, contacts: inv.contactName, currency: inv.currency, amount })
      }
    }
    const salesItems = Array.from(invByPurpose.entries()).map(([purpose, invs]) => ({
      id: purpose, label: purpose, purposeKey: purpose,
      amount: invs.reduce((s, inv) => s + toKHR(includeVat ? inv.total : inv.subtotal, inv.currency, inv.exchangeRate || exchangeRate), 0),
    }))
    const salesGroupAmount = salesItems.reduce((s, i) => s + i.amount, 0)
    const salesTotal = invNoPurposeKHR + salesGroupAmount

    // ── Purchases ────────────────────────────────────────────────────────────
    const billByPurpose = new Map<string, typeof filteredBill>()
    let billNoPurposeKHR = 0
    for (const bill of filteredBill) {
      const amount = includeVat ? bill.total : bill.subtotal
      const khrAmt = toKHR(amount, bill.currency, bill.exchangeRate || exchangeRate)
      if (!bill.purposeAccount) {
        billNoPurposeKHR += khrAmt
        addDetail("no-purpose-purchases", { date: bill.date, purposeAccount: "No Purpose", description: bill.description, contacts: bill.name, currency: bill.currency, amount })
      } else {
        const cur = billByPurpose.get(bill.purposeAccount) ?? []
        cur.push(bill)
        billByPurpose.set(bill.purposeAccount, cur)
        addDetail(bill.purposeAccount, { date: bill.date, purposeAccount: bill.purposeAccount, description: bill.description, contacts: bill.name, currency: bill.currency, amount })
      }
    }
    const purchaseItems = Array.from(billByPurpose.entries()).map(([purpose, bills]) => ({
      id: purpose, label: purpose, purposeKey: purpose,
      amount: bills.reduce((s, b) => s + toKHR(includeVat ? b.total : b.subtotal, b.currency, b.exchangeRate || exchangeRate), 0),
    }))
    const purchaseGroupAmount = purchaseItems.reduce((s, i) => s + i.amount, 0)
    const purchasesTotal = billNoPurposeKHR + purchaseGroupAmount

    // ── Expenses (Receipts) ──────────────────────────────────────────────────
    const receiptByPurpose = new Map<string, typeof filteredReceipts>()
    let receiptNoPurposeKHR = 0
    for (const r of filteredReceipts) {
      const amount = includeVat ? r.amount + r.taxAmount : r.amount
      const khrAmt = toKHR(amount, r.currency as "USD" | "KHR", r.exchangeRate || exchangeRate)
      const purpose = r.purposeAccount && r.purposeAccount !== "None" ? r.purposeAccount : null
      if (!purpose) {
        receiptNoPurposeKHR += khrAmt
        addDetail("no-purpose-expenses", { date: r.date, purposeAccount: "No Purpose", description: r.description, contacts: r.name, currency: r.currency as "USD" | "KHR", amount })
      } else {
        const cur = receiptByPurpose.get(purpose) ?? []
        cur.push(r)
        receiptByPurpose.set(purpose, cur)
        addDetail(purpose + "-expense", { date: r.date, purposeAccount: purpose, description: r.description, contacts: r.name, currency: r.currency as "USD" | "KHR", amount })
      }
    }
    const expenseItems = Array.from(receiptByPurpose.entries()).map(([purpose, recs]) => ({
      id: purpose + "-expense", label: purpose, purposeKey: purpose + "-expense",
      amount: recs.reduce((s, r) => s + toKHR(includeVat ? r.amount + r.taxAmount : r.amount, r.currency as "USD" | "KHR", r.exchangeRate || exchangeRate), 0),
    }))
    const expenseGroupAmount = expenseItems.reduce((s, i) => s + i.amount, 0)
    const expensesTotal = receiptNoPurposeKHR + expenseGroupAmount

    const pl: PLType[] = [
      {
        id: "sales", label: "1. Sales", amount: salesTotal,
        noPurpose: { label: "Sales with No-Purpose/Account", amount: invNoPurposeKHR, purposeKey: "no-purpose-sales" },
        groups: salesItems.length > 0 ? [{ id: "sales-group", label: "Sales", amount: salesGroupAmount, purposes: [{ id: "general-sales", label: "General Sales", amount: salesGroupAmount, items: salesItems }] }] : [],
      },
      {
        id: "purchases", label: "2. Purchases", amount: purchasesTotal,
        noPurpose: { label: "Purchases with No-Purpose/Account", amount: billNoPurposeKHR, purposeKey: "no-purpose-purchases" },
        groups: purchaseItems.length > 0 ? [{ id: "purchases-group", label: "Purchases", amount: purchaseGroupAmount, purposes: [{ id: "general-purchase", label: "General Purchase", amount: purchaseGroupAmount, items: purchaseItems }] }] : [],
      },
      {
        id: "expenses", label: "3. Expenses", amount: expensesTotal,
        noPurpose: { label: "Expenses with No-Purpose/Account", amount: receiptNoPurposeKHR, purposeKey: "no-purpose-expenses" },
        groups: expenseItems.length > 0 ? [{ id: "expenses-group", label: "Expenses", amount: expenseGroupAmount, purposes: [{ id: "general-expenses", label: "General Expenses", amount: expenseGroupAmount, items: expenseItems }] }] : [],
      },
    ]
    return { livePLKhr: pl, livePLDetails: details, netProfitKhr: salesTotal - purchasesTotal - expensesTotal }
  }, [dateFrom, dateTo, includeVat, exchangeRate])

  // Convert canonical KHR amounts to display currency
  const convert = (khrAmount: number) =>
    baseCurrency === "KHR" ? khrAmount : khrAmount / exchangeRate

  const netProfit = convert(netProfitKhr ?? 0)

  const tableData = useMemo(() => livePLKhr.map((t) => ({
    ...t,
    amount: convert(t.amount),
    noPurpose: { ...t.noPurpose, amount: convert(t.noPurpose.amount) },
    groups: t.groups.map((g) => ({
      ...g,
      amount: convert(g.amount),
      purposes: g.purposes.map((p) => ({
        ...p,
        amount: convert(p.amount),
        items: p.items.map((i) => ({ ...i, amount: convert(i.amount) })),
      })),
    })),
  })), [livePLKhr, baseCurrency, exchangeRate])

  const openDetail = (label: string, purposeKey?: string) => {
    const rows = purposeKey ? livePLDetails[purposeKey] ?? [] : []
    setDetailModal({ label, rows })
  }

  const handleExport = () => {
    const rows: Record<string, unknown>[] = []
    tableData.forEach((t) => {
      rows.push({ Type: t.label, Amount: t.amount })
      if (includeNoPurpose) rows.push({ Type: `  ${t.noPurpose.label}`, Amount: t.noPurpose.amount })
      t.groups.forEach((g) => {
        rows.push({ Type: `  ${g.label}`, Amount: g.amount })
        g.purposes.forEach((p) => {
          rows.push({ Type: `    ${p.label}`, Amount: p.amount })
          p.items.forEach((i) => rows.push({ Type: `      ${i.label}`, Amount: i.amount }))
        })
      })
    })
    exportToExcel(rows, "profit_and_loss.xlsx", "P&L")
  }

  const handlePrint = () => {
    printTable("Profit & Loss", `Inquiry Period: ${periodLabel}   Base Currency: ${baseLabel}`)
  }

  return (
    <div>
      <PageHeader
        title="Profit & Loss"
        description="Revenue, expenses, and net profit summary"
        action={
          submitted ? (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 mr-1" /> Excel
              </Button>
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-1" /> Print
              </Button>
            </div>
          ) : null
        }
      />

      {/* Back to Inquiry Option link (only when results visible) */}
      {submitted && (
        <button
          onClick={handleBackToInquiry}
          className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline mb-3"
        >
          <ChevronUp className="h-4 w-4" /> Back to Inquiry Option
        </button>
      )}

      {/* Filters row */}
      {(filtersOpen || !submitted) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 whitespace-nowrap">Inquiry Period</label>
            <AdvancedDateRangePicker
              from={dateFrom}
              to={dateTo}
              onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 whitespace-nowrap">Base Currency</label>
            <Select value={baseCurrency} onValueChange={(v) => setBaseCurrency(v as Currency)}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="KHR">KHR</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600 whitespace-nowrap">1 USD =</span>
            <Input
              type="number"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(Number(e.target.value) || 0)}
              className="w-24"
            />
            <span className="text-sm text-gray-600">KHR</span>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeNoPurpose}
              onChange={(e) => setIncludeNoPurpose(e.target.checked)}
              className="rounded border-gray-300"
            />
            Include transaction(s) with no-purpose
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeVat}
              onChange={(e) => setIncludeVat(e.target.checked)}
              className="rounded border-gray-300"
            />
            Include VAT
          </label>
          <Button variant="outline" size="sm" onClick={handleSearch}>
            <Search className="h-4 w-4 mr-1" /> Search
          </Button>
        </div>
      )}

      {/* Empty / inquiry state */}
      {!submitted && (
        <div className="flex items-center justify-center py-20 text-sm text-gray-400">
          Please click the &ldquo;Search&rdquo; button.
        </div>
      )}

      {/* Populated state */}
      {submitted && (
        <>
          {/* Info banner */}
          <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500 mb-2">
            <span>Only account that is assigned as Sales or Expenses in contact group can be inquired.</span>
            <Info className="h-3.5 w-3.5 text-blue-500" />
          </div>

          {/* Big centered title */}
          <h2 className="text-2xl font-semibold text-center text-gray-800 mt-4 mb-3">Profit &amp; Loss</h2>

          {/* Summary line */}
          <div className="text-xs text-gray-500 mb-3">
            <span className="mr-4"><span className="font-bold text-gray-600">Inquiry Period</span> : {periodLabel}</span>
            <span><span className="font-bold text-gray-600">Base Currency</span> : {baseLabel}</span>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-[1fr,180px] items-center px-4 py-2.5 bg-gray-100 border-b font-semibold text-xs text-gray-700">
              <span>Type/Group/Purpose</span>
              <span className="text-right">Amount({includeVat ? "VAT Included" : "VAT Excluded"})</span>
            </div>

            {/* Tree rows + Net Profit/Loss footer */}
            {tableData.map((type) => (
              <div key={type.id}>
                {/* Type row (gray bold) */}
                <div className={`grid grid-cols-[1fr,180px] items-center px-4 py-2 border-b border-gray-100 font-bold text-sm ${type.id === "expenses" ? "bg-red-50 text-red-800" : "bg-gray-50 text-gray-800"}`}>
                  <span>{type.label}</span>
                  <span className="text-right tabular-nums">{fmt(type.amount, baseCurrency)}</span>
                </div>

                {/* No-Purpose bucket (light green) */}
                {includeNoPurpose && (
                  <div
                    className="grid grid-cols-[1fr,180px] items-center px-4 py-2 bg-green-50/60 border-b border-gray-100 text-sm text-gray-700 hover:bg-green-50 cursor-pointer"
                    onClick={() => openDetail(type.noPurpose.label, type.noPurpose.purposeKey)}
                  >
                    <span style={{ paddingLeft: 12 }}>{type.noPurpose.label}</span>
                    <span className="text-right tabular-nums">{fmt(type.noPurpose.amount, baseCurrency)}</span>
                  </div>
                )}

                {/* Groups */}
                {type.groups.map((group) => (
                  <div key={group.id}>
                    {/* Group row (yellow) */}
                    <div className="grid grid-cols-[1fr,180px] items-center px-4 py-2 bg-yellow-50 border-b border-gray-100 text-sm text-gray-800">
                      <span style={{ paddingLeft: 12 }}>{group.label}</span>
                      <span className="text-right tabular-nums">{fmt(group.amount, baseCurrency)}</span>
                    </div>

                    {/* Purposes */}
                    {group.purposes.map((purpose) => (
                      <div key={purpose.id}>
                        {/* Purpose row (yellow, indented) */}
                        <div className="grid grid-cols-[1fr,180px] items-center px-4 py-2 bg-yellow-50 border-b border-gray-100 text-sm text-gray-700">
                          <span style={{ paddingLeft: 28 }}>└ {purpose.label}</span>
                          <span className="text-right tabular-nums">{fmt(purpose.amount, baseCurrency)}</span>
                        </div>

                        {/* Items (light green, deeper indent, clickable) */}
                        {purpose.items.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => openDetail(item.label, item.purposeKey)}
                            className="grid grid-cols-[1fr,180px] items-center px-4 py-2 bg-green-50/60 border-b border-gray-100 text-sm text-gray-700 hover:bg-green-50 cursor-pointer"
                          >
                            <span className="text-blue-600 hover:underline" style={{ paddingLeft: 44 }}>└ {item.label}</span>
                            <span className="text-right tabular-nums">{fmt(item.amount, baseCurrency)}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}

            {/* Net Profit / Loss */}
            <div className={`grid grid-cols-[1fr,180px] items-center px-4 py-3 font-bold text-sm border-t-2 ${netProfit >= 0 ? "bg-green-50 text-green-800 border-green-300" : "bg-red-50 text-red-800 border-red-300"}`}>
              <span>{netProfit >= 0 ? "Net Profit" : "Net Loss"} (Sales − Purchases − Expenses)</span>
              <span className="text-right tabular-nums">{fmt(Math.abs(netProfit), baseCurrency)}</span>
            </div>
          </div>
        </>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <h3 className="text-sm font-semibold text-gray-800">{detailModal.label} — Transactions</h3>
              <button onClick={() => setDetailModal(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-5 py-4 max-h-96 overflow-y-auto">
              {detailModal.rows.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">No transactions for this purpose.</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-gray-500">
                      <th className="text-left py-2 font-bold">Date</th>
                      <th className="text-left py-2 font-bold">Purpose/Account</th>
                      <th className="text-left py-2 font-bold">Description</th>
                      <th className="text-left py-2 font-bold">Contacts</th>
                      <th className="text-left py-2 font-bold">Currency</th>
                      <th className="text-right py-2 font-bold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailModal.rows.map((r, i) => (
                      <tr key={i} className="border-b last:border-b-0 hover:bg-gray-50">
                        <td className="py-2">{r.date}</td>
                        <td className="py-2">{r.purposeAccount}</td>
                        <td className="py-2 text-gray-500">{r.description || "-"}</td>
                        <td className="py-2">{r.contacts}</td>
                        <td className="py-2">{r.currency}</td>
                        <td className="py-2 text-right tabular-nums">${r.amount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="px-5 py-3 border-t flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setDetailModal(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
