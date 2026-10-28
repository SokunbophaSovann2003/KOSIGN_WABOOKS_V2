"use client"

import { useState, useMemo, useCallback } from "react"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, Info, Printer } from "lucide-react"
import type { SalesLedgerContact } from "@/lib/mockData/reports/salesLedger.mock"
import { listContactsSync } from "@/lib/api/contacts"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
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

function ContactSection({ contact }: { contact: SalesLedgerContact }) {
  const [groupTab, setGroupTab] = useState<"all" | "unknown">("all")
  const showRows = groupTab === "all" ? true : Boolean(contact.isUnknown)

  const txTotals = contact.transactions.reduce(
    (acc, tx) => ({
      supplyPrice: acc.supplyPrice + tx.supplyPrice,
      vat: acc.vat + tx.vat,
      salesAmt: acc.salesAmt + tx.salesAmt,
      receivedAmt: acc.receivedAmt + tx.receivedAmt,
      arBalance: acc.arBalance + tx.arBalance,
    }),
    { supplyPrice: 0, vat: 0, salesAmt: 0, receivedAmt: 0, arBalance: 0 }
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
            <TableHead className="text-sm font-bold text-right">Supply Price</TableHead>
            <TableHead className="text-sm font-bold text-right">VAT</TableHead>
            <TableHead className="text-sm font-bold text-right">Sales Amt</TableHead>
            <TableHead className="text-sm font-bold text-right">Received Amt</TableHead>
            <TableHead className="text-sm font-bold text-right">AR Balance</TableHead>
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
                <TableCell className="text-sm text-right">{fmt(tx.salesAmt, contact.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(tx.receivedAmt, contact.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(tx.arBalance, contact.currency)}</TableCell>
              </TableRow>
            ))
          )}

          {/* Contact Total Row */}
          <TableRow className="bg-blue-50/60 font-semibold border-t">
            <TableCell className="text-sm" colSpan={3}>Total</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.supplyPrice, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.vat, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.salesAmt, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">{fmt(txTotals.receivedAmt, contact.currency)}</TableCell>
            <TableCell className="text-sm text-right">
              {fmt(contact.openingBalance + txTotals.arBalance, contact.currency)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

export default function SalesLedgerPage() {
  const [search, setSearch] = useState("")
  const [allNames, setAllNames] = useState(true)
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_salesledger_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_salesledger_filter_date_to", null)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const arBalanceForwardingEnabled = useInvoiceSettingsStore((s) => s.arBalanceForwardingEnabled)
  const arBalances = useInvoiceSettingsStore((s) => s.arBalances)

  const inDateRange = useCallback((dateStr: string) => {
    if (!dateFrom && !dateTo) return true
    const m = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/)
    if (!m) return true
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
    if (dateFrom) { const f = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate()); if (d < f) return false }
    if (dateTo) { const t = new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate()); if (d > t) return false }
    return true
  }, [dateFrom, dateTo])

  // Build live contact ledger from contacts + invoices
  const allLedgerContacts = useMemo<SalesLedgerContact[]>(() => {
    return listContactsSync({ includeDeleted: false })
      .map((c) => {
        const opening = arBalanceForwardingEnabled ? Number(arBalances[c.id] ?? 0) || 0 : 0
        const transactions = mockInvoices
          .filter((inv) => inv.contactId === c.id)
          .sort((a, b) => {
            const parse = (s: string) => { const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/); return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : 0 }
            return parse(a.date) - parse(b.date)
          })
          .map((inv) => ({
            id: inv.id,
            date: inv.date,
            supplyPrice: inv.subtotal,
            vat: inv.tax,
            salesAmt: inv.total,
            receivedAmt: inv.paidAmount ?? 0,
            arBalance: inv.total - (inv.paidAmount ?? 0),
            docNo: inv.invoiceNo,
            type: inv.type === "tax" ? "Tax Invoice" : "Commercial Invoice",
          }))
        return { id: c.id, name: c.displayName, taxId: c.taxId ?? "", currency: c.currency as "USD" | "KHR", projectSite: "All", openingBalance: opening, transactions }
      })
      .filter((c) => c.transactions.length > 0 || c.openingBalance !== 0)
  }, [arBalanceForwardingEnabled, arBalances])

  const contacts = useMemo(() => allLedgerContacts.filter((c) => {
    const nameMatch = allNames || !search || c.name.toLowerCase().includes(search.toLowerCase())
    if (!nameMatch) return false
    if (dateFrom || dateTo) return c.transactions.some((tx) => inDateRange(tx.date))
    return true
  }), [allLedgerContacts, allNames, search, dateFrom, dateTo, inDateRange])

  // Grand totals
  const grandTotalUsd = contacts
    .filter((c) => c.currency === "USD")
    .reduce(
      (acc, c) => {
        const totals = c.transactions.reduce(
          (t, tx) => ({
            salesAmt: t.salesAmt + tx.salesAmt,
            receivedAmt: t.receivedAmt + tx.receivedAmt,
            arBalance: t.arBalance + tx.arBalance,
          }),
          { salesAmt: 0, receivedAmt: 0, arBalance: 0 }
        )
        return {
          salesAmt: acc.salesAmt + totals.salesAmt,
          receivedAmt: acc.receivedAmt + totals.receivedAmt,
          arBalance: acc.arBalance + totals.arBalance + c.openingBalance,
        }
      },
      { salesAmt: 0, receivedAmt: 0, arBalance: 0 }
    )

  const grandTotalKhr = contacts
    .filter((c) => c.currency === "KHR")
    .reduce(
      (acc, c) => {
        const totals = c.transactions.reduce(
          (t, tx) => ({ salesAmt: t.salesAmt + tx.salesAmt, receivedAmt: t.receivedAmt + tx.receivedAmt }),
          { salesAmt: 0, receivedAmt: 0 }
        )
        return {
          salesAmt: acc.salesAmt + totals.salesAmt,
          receivedAmt: acc.receivedAmt + totals.receivedAmt,
          arBalance: acc.arBalance + c.openingBalance,
        }
      },
      { salesAmt: 0, receivedAmt: 0, arBalance: 0 }
    )

  const periodLabel = dateFrom && dateTo
    ? `${fmtDate(dateFrom)} ~ ${fmtDate(dateTo)}`
    : "All"

  const handleExport = () => {
    const rows: Record<string, unknown>[] = []
    contacts.forEach((c) => {
      rows.push({ Section: c.name, Date: "Balance Forwarding", "AR Balance": c.openingBalance })
      c.transactions.forEach((tx) => {
        rows.push({
          Section: c.name,
          Date: tx.date,
          "Doc No.": tx.docNo,
          Type: tx.type,
          "Supply Price": tx.supplyPrice,
          VAT: tx.vat,
          "Sales Amt": tx.salesAmt,
          "Received Amt": tx.receivedAmt,
          "AR Balance": tx.arBalance,
        })
      })
    })
    exportToExcel(rows, "sales_ledger.xlsx", "Sales Ledger")
  }

  const handlePrint = () => {
    printTable("Sales Ledger", `Period: ${periodLabel}`)
  }

  return (
    <div>
      <PageHeader
        title="Sales Ledger"
        description="Detailed sales transactions by contact"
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
      <h2 className="text-2xl font-semibold text-center text-gray-800 mt-4">Sales Ledger</h2>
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
              <TableCell className="text-sm text-right">{fmt(grandTotalUsd.salesAmt, "USD")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalUsd.receivedAmt, "USD")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalUsd.arBalance, "USD")}</TableCell>
            </TableRow>
            <TableRow className="bg-blue-100/60 font-bold">
              <TableCell className="text-sm" colSpan={5}>Grand Total (KHR)</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalKhr.salesAmt, "KHR")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalKhr.receivedAmt, "KHR")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(grandTotalKhr.arBalance, "KHR")}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
