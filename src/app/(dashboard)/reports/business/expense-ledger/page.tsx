"use client"

import { useState, useMemo, useCallback } from "react"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, Info, Printer } from "lucide-react"
import type { ExpenseLedgerContact } from "@/lib/mockData/reports/expenseLedger.mock"
import { listContactsSync } from "@/lib/api/contacts"
import { mockBills } from "@/lib/mockData/bills.mock"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { cn } from "@/lib/utils"

function fmt(val: number, currency: "USD" | "KHR") {
  if (val === 0) return "-"
  return currency === "USD"
    ? `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `R${val.toLocaleString("en-US", { minimumFractionDigits: 0 })}`
}

function fmtDate(d?: Date) {
  if (!d) return ""
  const dd = String(d.getDate()).padStart(2, "0")
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  return `${dd}-${mm}-${d.getFullYear()}`
}

function ContactSection({ contact }: { contact: ExpenseLedgerContact }) {
  const [groupTab, setGroupTab] = useState<"all" | "unknown">("all")
  const showRows = groupTab === "all" ? true : Boolean(contact.isUnknown)

  const txTotals = contact.transactions.reduce(
    (acc, tx) => ({
      supplyPrice: acc.supplyPrice + tx.supplyPrice,
      vat: acc.vat + tx.vat,
      expensesAmt: acc.expensesAmt + tx.expensesAmt,
      paidAmt: acc.paidAmt + tx.paidAmt,
      apBalance: acc.apBalance + tx.apBalance,
    }),
    { supplyPrice: 0, vat: 0, expensesAmt: 0, paidAmt: 0, apBalance: 0 }
  )

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* Contact header */}
      <div className="px-4 pt-3">
        <div className="text-xs text-gray-600 mb-2">
          <span className="mr-4"><span className="text-gray-500">Name</span> : <span className="font-semibold text-gray-800">{contact.name}</span></span>
          <span className="mr-4"><span className="text-gray-500">Tax ID</span> : <span className="font-medium">{contact.taxId || "-"}</span></span>
          <span className="mr-4"><span className="text-gray-500">Currency</span> : <span className="font-medium">{contact.currency}</span></span>
          <span><span className="text-gray-500">Project/Site</span> : <span className="font-medium">{contact.projectSite}</span></span>
        </div>
        {/* All | Unknown tab strip */}
        <div className="flex items-center gap-3 text-xs">
          <button
            onClick={() => setGroupTab("all")}
            className={cn(
              "py-1 px-1 transition-colors",
              groupTab === "all" ? "text-blue-600 font-semibold" : "text-gray-500 hover:text-gray-700"
            )}
          >
            All
          </button>
          <span className="text-gray-300">|</span>
          <button
            onClick={() => setGroupTab("unknown")}
            className={cn(
              "py-1 px-1 transition-colors",
              groupTab === "unknown" ? "text-blue-600 font-semibold" : "text-gray-500 hover:text-gray-700"
            )}
          >
            Unknown
          </button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50/50">
            <TableHead className="text-sm font-bold">Date</TableHead>
            <TableHead className="text-sm font-bold">Doc No.</TableHead>
            <TableHead className="text-sm font-bold">Type</TableHead>
            <TableHead className="text-sm font-bold text-right">Supply Value</TableHead>
            <TableHead className="text-sm font-bold text-right">VAT</TableHead>
            <TableHead className="text-sm font-bold text-right">Expenses Amt</TableHead>
            <TableHead className="text-sm font-bold text-right">Paid Amt</TableHead>
            <TableHead className="text-sm font-bold text-right">AP Balance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* Balance Forwarding row (V1 wording) */}
          <TableRow className="bg-yellow-50/60">
            <TableCell className="text-sm" colSpan={7}>Balance Forwarding</TableCell>
            <TableCell className="text-sm text-right font-medium">
              {fmt(contact.openingBalance, contact.currency)}
            </TableCell>
          </TableRow>

          {!showRows || contact.transactions.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center text-sm text-gray-400 py-4">
                No transactions in this period
              </TableCell>
            </TableRow>
          ) : (
            contact.transactions.map((tx) => (
              <TableRow key={tx.id} className="hover:bg-gray-50">
                <TableCell className="text-sm">{tx.date}</TableCell>
                <TableCell className="text-sm text-blue-600">{tx.docNo}</TableCell>
                <TableCell className="text-sm">{tx.type}</TableCell>
                <TableCell className="text-sm text-right">{fmt(tx.supplyPrice, contact.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(tx.vat, contact.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(tx.expensesAmt, contact.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(tx.paidAmt, contact.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(tx.apBalance, contact.currency)}</TableCell>
              </TableRow>
            ))
          )}

          {/* Contact Total Row */}
          <TableRow className="bg-blue-50/60 font-semibold border-t">
            <TableCell className="text-sm" colSpan={3}>Total</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.supplyPrice, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.vat, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.expensesAmt, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.paidAmt, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">
              {fmt(contact.openingBalance + txTotals.apBalance, contact.currency)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

export default function ExpenseLedgerPage() {
  const [search, setSearch] = useState("")
  const [allNames, setAllNames] = useState(true)
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_expenseledger_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_expenseledger_filter_date_to", null)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const apBalanceForwardingEnabled = useInvoiceSettingsStore((s) => s.apBalanceForwardingEnabled)
  const apBalances = useInvoiceSettingsStore((s) => s.apBalances)

  const inDateRange = useCallback((dateStr: string) => {
    if (!dateFrom && !dateTo) return true
    const m = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/)
    if (!m) return true
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
    if (dateFrom) { const f = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate()); if (d < f) return false }
    if (dateTo) { const t = new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate()); if (d > t) return false }
    return true
  }, [dateFrom, dateTo])

  // Build live contact ledger from contacts + bills
  const allLedgerContacts = useMemo<ExpenseLedgerContact[]>(() => {
    return listContactsSync({ includeDeleted: false })
      .map((c) => {
        const opening = apBalanceForwardingEnabled ? Number(apBalances[c.id] ?? 0) || 0 : 0
        const parse = (s: string) => { const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/); return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : 0 }
        const transactions = mockBills
          .filter((b) => b.contactId === c.id)
          .sort((a, b) => parse(a.date) - parse(b.date))
          .map((b) => ({
            id: b.id,
            date: b.date,
            supplyPrice: b.subtotal,
            vat: b.vat ?? b.tax ?? 0,
            expensesAmt: b.total,
            paidAmt: b.paidAmount ?? 0,
            apBalance: b.total - (b.paidAmount ?? 0),
            docNo: b.billNo,
            type: "Bill",
          }))
        return { id: c.id, name: c.displayName, taxId: c.taxId ?? "", currency: c.currency as "USD" | "KHR", projectSite: "All", openingBalance: opening, transactions }
      })
      .filter((c) => c.transactions.length > 0 || c.openingBalance !== 0)
  }, [apBalanceForwardingEnabled, apBalances])

  const contacts = useMemo(() => allLedgerContacts.filter((c) => {
    const nameMatch = allNames || !search || c.name.toLowerCase().includes(search.toLowerCase())
    if (!nameMatch) return false
    if (dateFrom || dateTo) return c.transactions.some((tx) => inDateRange(tx.date))
    return true
  }), [allLedgerContacts, allNames, search, dateFrom, dateTo, inDateRange])

  const grandTotalUsd = contacts
    .filter((c) => c.currency === "USD")
    .reduce(
      (acc, c) => {
        const totals = c.transactions.reduce(
          (t, tx) => ({
            expensesAmt: t.expensesAmt + tx.expensesAmt,
            paidAmt: t.paidAmt + tx.paidAmt,
            apBalance: t.apBalance + tx.apBalance,
          }),
          { expensesAmt: 0, paidAmt: 0, apBalance: 0 }
        )
        return {
          expensesAmt: acc.expensesAmt + totals.expensesAmt,
          paidAmt: acc.paidAmt + totals.paidAmt,
          apBalance: acc.apBalance + totals.apBalance + c.openingBalance,
        }
      },
      { expensesAmt: 0, paidAmt: 0, apBalance: 0 }
    )

  const grandTotalKhr = contacts
    .filter((c) => c.currency === "KHR")
    .reduce(
      (acc, c) => {
        const totals = c.transactions.reduce(
          (t, tx) => ({
            expensesAmt: t.expensesAmt + tx.expensesAmt,
            paidAmt: t.paidAmt + tx.paidAmt,
            apBalance: t.apBalance + tx.apBalance,
          }),
          { expensesAmt: 0, paidAmt: 0, apBalance: 0 }
        )
        return {
          expensesAmt: acc.expensesAmt + totals.expensesAmt,
          paidAmt: acc.paidAmt + totals.paidAmt,
          apBalance: acc.apBalance + totals.apBalance + c.openingBalance,
        }
      },
      { expensesAmt: 0, paidAmt: 0, apBalance: 0 }
    )

  const periodLabel = dateFrom && dateTo
    ? `${fmtDate(dateFrom)} ~ ${fmtDate(dateTo)}`
    : "All"

  const handleExport = () => {
    const rows: Record<string, unknown>[] = []
    contacts.forEach((c) => {
      rows.push({ Section: c.name, Date: "Balance Forwarding", "AP Balance": c.openingBalance })
      c.transactions.forEach((tx) => {
        rows.push({
          Section: c.name,
          Date: tx.date,
          "Doc No.": tx.docNo,
          Type: tx.type,
          "Supply Value": tx.supplyPrice,
          VAT: tx.vat,
          "Expenses Amt": tx.expensesAmt,
          "Paid Amt": tx.paidAmt,
          "AP Balance": tx.apBalance,
        })
      })
    })
    exportToExcel(rows, "expense_ledger.xlsx", "Expense Ledger")
  }

  const handlePrint = () => {
    printTable("Expense Ledger", `Period: ${periodLabel}`)
  }

  return (
    <div>
      <PageHeader
        title="Expense Ledger"
        description="Detailed expense transactions by contact"
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-1" /> Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1" /> Print
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex items-center gap-3 mb-3">
        <AdvancedDateRangePicker
          from={dateFrom}
          to={dateTo}
          onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
        />
        <label className="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={allNames}
            onChange={(e) => setAllNames(e.target.checked)}
            className="rounded border-gray-300"
          />
          All
        </label>
        <Input
          placeholder="Search by contact name..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); if (e.target.value) setAllNames(false) }}
          className="w-60"
          disabled={allNames}
        />
      </div>

      {/* Info banner */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500 mb-2">
        <span>※ Only account that is assigned as Sales or Expenses in contact group can be inquired.</span>
        <Info className="h-3.5 w-3.5 text-blue-500" />
      </div>

      {/* Big centered heading + period subtitle */}
      <h2 className="text-2xl font-semibold text-center text-gray-800 mt-4">Expense Ledger</h2>
      <p className="text-xs text-center text-gray-500 mb-4">Period ({periodLabel})</p>

      {/* Grouped Contact Sections */}
      <div className="space-y-6">
        {contacts.map((contact) => (
          <ContactSection key={contact.id} contact={contact} />
        ))}
      </div>

      {/* Grand Totals */}
      <div className="mt-6 bg-white rounded-lg border border-gray-200 overflow-hidden">
        <Table>
          <TableBody>
            <TableRow className="bg-blue-100/60 font-bold">
              <TableCell className="text-sm" colSpan={5}>Grand Total (USD)</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalUsd.expensesAmt, "USD")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalUsd.paidAmt, "USD")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalUsd.apBalance, "USD")}</TableCell>
            </TableRow>
            <TableRow className="bg-blue-100/60 font-bold">
              <TableCell className="text-sm" colSpan={5}>Grand Total (KHR)</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalKhr.expensesAmt, "KHR")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalKhr.paidAmt, "KHR")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalKhr.apBalance, "KHR")}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
