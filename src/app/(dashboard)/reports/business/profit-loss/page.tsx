"use client"

import { Fragment, useMemo, useState, useCallback } from "react"
import Link from "next/link"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { DEFAULT_FILTER_RANGE } from "@/lib/utils/dateRange"
import { ArrowLeft, ChevronUp, FileSpreadsheet, Info, Printer, Search, X } from "lucide-react"
import type { PLType, PLDetailRow } from "@/lib/mockData/reports/profitLoss.mock"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { useTranslation } from "@/hooks/useTranslation"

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
  const { t, locale } = useTranslation()
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_profitloss_filter_date_from", DEFAULT_FILTER_RANGE.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_profitloss_filter_date_to", DEFAULT_FILTER_RANGE.toIso)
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
    : t("reports.common.all")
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
        addDetail("no-purpose-sales", { date: inv.date, purposeAccount: t("reports.profitLoss.noPurpose"), description: inv.description, contacts: inv.contactName, currency: inv.currency, amount })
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
        addDetail("no-purpose-purchases", { date: bill.date, purposeAccount: t("reports.profitLoss.noPurpose"), description: bill.description, contacts: bill.name, currency: bill.currency, amount })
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
        addDetail("no-purpose-expenses", { date: r.date, purposeAccount: t("reports.profitLoss.noPurpose"), description: r.description, contacts: r.name, currency: r.currency as "USD" | "KHR", amount })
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
        id: "sales", label: t("reports.profitLoss.sales"), amount: salesTotal,
        noPurpose: { label: t("reports.profitLoss.salesNoPurpose"), amount: invNoPurposeKHR, purposeKey: "no-purpose-sales" },
        groups: salesItems.length > 0 ? [{ id: "sales-group", label: t("reports.profitLoss.salesGroup"), amount: salesGroupAmount, purposes: [{ id: "general-sales", label: t("reports.profitLoss.generalSales"), amount: salesGroupAmount, items: salesItems }] }] : [],
      },
      {
        id: "purchases", label: t("reports.profitLoss.purchases"), amount: purchasesTotal,
        noPurpose: { label: t("reports.profitLoss.purchasesNoPurpose"), amount: billNoPurposeKHR, purposeKey: "no-purpose-purchases" },
        groups: purchaseItems.length > 0 ? [{ id: "purchases-group", label: t("reports.profitLoss.purchasesGroup"), amount: purchaseGroupAmount, purposes: [{ id: "general-purchase", label: t("reports.profitLoss.generalPurchase"), amount: purchaseGroupAmount, items: purchaseItems }] }] : [],
      },
      {
        id: "expenses", label: t("reports.profitLoss.expenses"), amount: expensesTotal,
        noPurpose: { label: t("reports.profitLoss.expensesNoPurpose"), amount: receiptNoPurposeKHR, purposeKey: "no-purpose-expenses" },
        groups: expenseItems.length > 0 ? [{ id: "expenses-group", label: t("reports.profitLoss.expenses"), amount: expenseGroupAmount, purposes: [{ id: "general-expenses", label: t("reports.profitLoss.generalExpenses"), amount: expenseGroupAmount, items: expenseItems }] }] : [],
      },
    ]
    return { livePLKhr: pl, livePLDetails: details, netProfitKhr: salesTotal - purchasesTotal - expensesTotal }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo, includeVat, exchangeRate, locale])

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
    printTable(t("reports.profitLoss.title"), `${t("reports.common.inquiryPeriod")}: ${periodLabel}   ${t("reports.common.baseCurrency")}: ${baseLabel}`)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title={t("reports.profitLoss.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Link href="/reports">
            <Button variant="outline" size="sm" className="text-xs border-[#0069B9] !text-[#0069B9] hover:bg-[#0069B9]/5">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> {t("common.back")}
            </Button>
          </Link>
        }
      />

      {/* Back to Inquiry Option link (only when results visible) */}
      {submitted && (
        <button
          onClick={handleBackToInquiry}
          className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline mb-3"
        >
          <ChevronUp className="h-4 w-4" /> {t("reports.common.backToInquiry")}
        </button>
      )}

      {/* Filters row */}
      {(filtersOpen || !submitted) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 whitespace-nowrap">{t("reports.common.inquiryPeriod")}</label>
            <AdvancedDateRangePicker
              from={dateFrom}
              to={dateTo}
              onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
            />
          </div>
          {/* P&L-specific options + Search, grouped on the right */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 ml-auto">
          <div className="flex items-center gap-2">
            <Select value={baseCurrency} onValueChange={(v) => setBaseCurrency(v as Currency)}>
              <SelectTrigger className="w-auto">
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
              className="rounded border-gray-300 accent-[#0069B9]"
            />
            {t("reports.common.withNoPurpose")}
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeVat}
              onChange={(e) => setIncludeVat(e.target.checked)}
              className="rounded border-gray-300 accent-[#0069B9]"
            />
            {t("reports.common.includeVat")}
          </label>
          <Button
            size="sm"
            variant="outline"
            className="h-[30px] text-xs border-[#0069B9] !text-[#0069B9] hover:bg-[#0069B9]/5"
            onClick={handleSearch}
          >
            <Search className="h-3.5 w-3.5 mr-1" /> {t("reports.common.search")}
          </Button>
          </div>
        </div>
      )}

      {/* Empty / inquiry state */}
      {!submitted && (
        <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
          {t("reports.common.pleaseSearch")}
        </div>
      )}

      {/* Populated state */}
      {submitted && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Info banner + Excel / Print actions */}
          <div className="flex items-center mb-2">
            <div className="flex-1 flex items-center justify-center gap-1.5 text-[13px] text-gray-500">
              <span>{t("reports.profitLoss.note")}</span>
              <Info className="h-3.5 w-3.5 text-blue-500" />
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={handleExport} title="Excel" className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
                <FileSpreadsheet className="h-4 w-4" />
              </Button>
              <div className="h-5 w-px bg-gray-200" />
              <Button variant="ghost" size="icon" onClick={handlePrint} title="Print" className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
                <Printer className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Big centered title */}
          <h2 className="text-3xl font-semibold text-center text-gray-800 mt-4 mb-2">{t("reports.profitLoss.title")}</h2>

          {/* Summary line */}
          <div className="text-[13px] text-gray-600 mb-3">
            <span className="mr-4"><span className="text-gray-500">{t("reports.common.inquiryPeriod")}</span> : <span className="font-semibold text-gray-800">{periodLabel}</span></span>
            <span><span className="text-gray-500">{t("reports.common.baseCurrency")}</span> : <span className="font-semibold text-gray-800">{baseLabel}</span></span>
          </div>

          {/* Table — shared Table concept (matches Expense Ledger); P&L tree structure + colors preserved.
              Fixed height: only the table body scrolls, header stays pinned. */}
          <div className="flex-1 min-h-0 overflow-y-auto rounded-md border border-gray-200 [&>div]:overflow-visible">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-[#ecedef]">
                <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                  <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.profitLoss.colTypeGroupPurpose")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right pr-4 w-[200px]">{includeVat ? t("reports.profitLoss.amountVatIncluded") : t("reports.profitLoss.amountVatExcluded")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableData.map((type) => {
                  const isExpenses = type.id === "expenses"
                  const typeTone = isExpenses ? "text-red-800" : "text-gray-800"
                  return (
                    <Fragment key={type.id}>
                      {/* Type row (white bold; red for Expenses) */}
                      <TableRow className={isExpenses ? "bg-red-50 hover:bg-red-50" : "bg-white hover:bg-white"}>
                        <TableCell className={`py-2.5 text-sm font-bold ${typeTone}`} style={{ paddingLeft: 16 }}>{type.label}</TableCell>
                        <TableCell className={`py-2.5 text-sm font-bold text-right tabular-nums pr-4 ${typeTone}`}>{fmt(type.amount, baseCurrency)}</TableCell>
                      </TableRow>

                      {/* No-Purpose bucket (light green, clickable) */}
                      {includeNoPurpose && (
                        <TableRow
                          className="bg-green-50/60 hover:bg-green-50 cursor-pointer"
                          onClick={() => openDetail(type.noPurpose.label, type.noPurpose.purposeKey)}
                        >
                          <TableCell className="py-2.5 text-sm text-gray-700" style={{ paddingLeft: 28 }}>{type.noPurpose.label}</TableCell>
                          <TableCell className="py-2.5 text-sm text-gray-700 text-right tabular-nums pr-4">{fmt(type.noPurpose.amount, baseCurrency)}</TableCell>
                        </TableRow>
                      )}

                      {/* Groups */}
                      {type.groups.map((group) => (
                        <Fragment key={group.id}>
                          {/* Group row (yellow) */}
                          <TableRow className="bg-yellow-50 hover:bg-yellow-50">
                            <TableCell className="py-2.5 text-sm text-gray-800" style={{ paddingLeft: 28 }}>{group.label}</TableCell>
                            <TableCell className="py-2.5 text-sm text-gray-800 text-right tabular-nums pr-4">{fmt(group.amount, baseCurrency)}</TableCell>
                          </TableRow>

                          {/* Purposes */}
                          {group.purposes.map((purpose) => (
                            <Fragment key={purpose.id}>
                              {/* Purpose row (yellow, indented) */}
                              <TableRow className="bg-yellow-50 hover:bg-yellow-50">
                                <TableCell className="py-2.5 text-sm text-gray-700" style={{ paddingLeft: 44 }}>└ {purpose.label}</TableCell>
                                <TableCell className="py-2.5 text-sm text-gray-700 text-right tabular-nums pr-4">{fmt(purpose.amount, baseCurrency)}</TableCell>
                              </TableRow>

                              {/* Items (light green, deeper indent, clickable) */}
                              {purpose.items.map((item) => (
                                <TableRow
                                  key={item.id}
                                  onClick={() => openDetail(item.label, item.purposeKey)}
                                  className="bg-green-50/60 hover:bg-green-50 cursor-pointer"
                                >
                                  <TableCell className="py-2.5 text-sm text-gray-700" style={{ paddingLeft: 60 }}>
                                    <span className="text-blue-600 hover:underline">└ {item.label}</span>
                                  </TableCell>
                                  <TableCell className="py-2.5 text-sm text-gray-700 text-right tabular-nums pr-4">{fmt(item.amount, baseCurrency)}</TableCell>
                                </TableRow>
                              ))}
                            </Fragment>
                          ))}
                        </Fragment>
                      ))}
                    </Fragment>
                  )
                })}

                {/* Net Profit / Loss footer — gray background like the type rows */}
                <TableRow className="bg-gray-50 hover:bg-gray-50 border-t-2 border-gray-300">
                  <TableCell className={`py-3 text-sm font-bold ${netProfit >= 0 ? "text-green-800" : "text-red-800"}`} style={{ paddingLeft: 16 }}>
                    {netProfit >= 0 ? t("reports.profitLoss.netProfit") : t("reports.profitLoss.netLoss")} {t("reports.profitLoss.netFormula")}
                  </TableCell>
                  <TableCell className={`py-3 text-sm font-bold text-right tabular-nums pr-4 ${netProfit >= 0 ? "text-green-800" : "text-red-800"}`}>
                    {fmt(Math.abs(netProfit), baseCurrency)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <h3 className="text-sm font-semibold text-gray-800">{t("reports.profitLoss.transactionsTitle", { label: detailModal.label })}</h3>
              <button onClick={() => setDetailModal(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-5 py-4 max-h-96 overflow-y-auto">
              {detailModal.rows.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">{t("reports.profitLoss.noTransactions")}</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-gray-500">
                      <th className="text-left py-2 font-bold">{t("reports.common.colDate")}</th>
                      <th className="text-left py-2 font-bold">{t("reports.common.colPurposeAccount")}</th>
                      <th className="text-left py-2 font-bold">{t("reports.common.colDescription")}</th>
                      <th className="text-left py-2 font-bold">{t("reports.common.colContacts")}</th>
                      <th className="text-left py-2 font-bold">{t("reports.common.colCurrency")}</th>
                      <th className="text-right py-2 font-bold">{t("reports.common.colAmount")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailModal.rows.map((r, i) => (
                      <tr key={i} className="border-b last:border-b-0 hover:bg-[#f2f9ff]">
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
                {t("common.close")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
