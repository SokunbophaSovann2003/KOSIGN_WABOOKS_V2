"use client"

import { useState, useMemo, useCallback } from "react"
import Link from "next/link"
import { useTranslation } from "@/hooks/useTranslation"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { DEFAULT_FILTER_RANGE } from "@/lib/utils/dateRange"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, FileSpreadsheet, Info, Printer, Search } from "lucide-react"
import { NameAutocomplete, type NameOption } from "@/components/reports/NameAutocomplete"
import type { SalesLedgerContact } from "@/lib/mockData/reports/salesLedger.mock"
import { listContactsSync } from "@/lib/api/contacts"
import { getOverride } from "@/lib/utils/arApBalance"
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
  const { t } = useTranslation()
  const [groupTab, setGroupTab] = useState<"all" | "unknown">("all")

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
    <div className="bg-white overflow-hidden">
      {/* Contact header */}
      <div className="pt-3">
        <div className="text-[13px] text-gray-600 mb-2">
          <span className="mr-4"><span className="text-gray-500">{t("reports.salesLedger.name")}</span> : <span className="font-semibold text-gray-800">{contact.name}</span></span>
          <span className="mr-4"><span className="text-gray-500">{t("reports.salesLedger.taxId")}</span> : <span className="font-medium">{contact.taxId || "-"}</span></span>
          <span className="mr-4"><span className="text-gray-500">{t("reports.common.colCurrency")}</span> : <span className="font-medium">{contact.currency}</span></span>
          <span><span className="text-gray-500">{t("reports.salesLedger.projectSite")}</span> : <span className="font-medium">{contact.projectSite}</span></span>
        </div>
        {/* All | Unknown tab strip — matches Business Status */}
        <div className="flex items-center gap-3 text-[13px] mb-3">
          <button
            onClick={() => setGroupTab("all")}
            className={cn(
              "py-1.5 px-1 transition-colors",
              groupTab === "all" ? "cBlue font-medium" : "text-gray-500 hover:text-gray-700"
            )}
          >
            {t("reports.common.all")}
          </button>
          <span className="text-gray-300">|</span>
          <button
            onClick={() => setGroupTab("unknown")}
            className={cn(
              "py-1.5 px-1 transition-colors",
              groupTab === "unknown" ? "cBlue font-medium" : "text-gray-500 hover:text-gray-700"
            )}
          >
            {t("reports.salesLedger.unknown")}
          </button>
        </div>
      </div>

      <div className="mt-2 rounded-md border border-gray-200 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
            <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.common.colDate")}</TableHead>
            <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.salesLedger.colSupplyPrice")}</TableHead>
            <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.salesLedger.colVat")}</TableHead>
            <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.salesLedger.colSalesAmt")}</TableHead>
            <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.salesLedger.colReceivedAmt")}</TableHead>
            <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.salesLedger.colArBalance")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* Opening Balance row (carried forward) */}
          <TableRow className="border-b border-gray-100 hover:bg-[#f2f9ff]">
            <TableCell className="py-3 text-xs text-gray-700" colSpan={5}>{t("reports.salesLedger.openingBalance")}</TableCell>
            <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">
              {fmt(contact.openingBalance, contact.currency)}
            </TableCell>
          </TableRow>

          {/* Contact Total Row — period transaction totals */}
          <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] border-t border-gray-200">
            <TableCell className="py-3 text-sm font-medium text-gray-500">{t("reports.salesLedger.total")}</TableCell>
            <TableCell className="py-3 text-sm text-right font-semibold text-gray-900 font-mono">{fmt(txTotals.supplyPrice, contact.currency)}</TableCell>
            <TableCell className="py-3 text-sm text-right font-semibold text-gray-900 font-mono">{fmt(txTotals.vat, contact.currency)}</TableCell>
            <TableCell className="py-3 text-sm text-right font-semibold text-gray-900 font-mono">{fmt(txTotals.salesAmt, contact.currency)}</TableCell>
            <TableCell className="py-3 text-sm text-right font-semibold text-gray-900 font-mono">{fmt(txTotals.receivedAmt, contact.currency)}</TableCell>
            <TableCell className="py-3 text-sm text-right font-semibold text-gray-900 font-mono">{fmt(txTotals.arBalance, contact.currency)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      </div>
    </div>
  )
}

export default function SalesLedgerPage() {
  const { t } = useTranslation()
  const [searchDraft, setSearchDraft] = useState("")
  const [search, setSearch] = useState("")
  // Report is gated behind Search — show a prompt until the user runs the first inquiry.
  const [hasSearched, setHasSearched] = useState(false)
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_salesledger_filter_date_from", DEFAULT_FILTER_RANGE.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_salesledger_filter_date_to", DEFAULT_FILTER_RANGE.toIso)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const arBalanceForwardingEnabled = useInvoiceSettingsStore((s) => s.arBalanceForwardingEnabled)

  // Autocomplete source — contacts in the Sales or Expenses group (matches Business Status).
  const nameOptions = useMemo<NameOption[]>(() => {
    return listContactsSync({ includeDeleted: false })
      .filter((c) => c.categories.includes("sales") || c.categories.includes("expenses"))
      .map((c) => ({ name: c.displayName, currency: c.currency }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [])

  // Selecting a name only fills the field; the report applies it on Search (matches Business Status).
  const applySearch = useCallback((value?: string) => {
    const v = (value ?? searchDraft).trim()
    // "All" is the no-filter sentinel — keep it in the field but inquire across every name.
    setSearch(v.toLowerCase() === "all" ? "" : v)
    setHasSearched(true)
  }, [searchDraft])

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
        const opening = arBalanceForwardingEnabled ? (getOverride("AR", c.id, c.currency)?.amount ?? 0) : 0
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
  }, [arBalanceForwardingEnabled])

  const contacts = useMemo(() => allLedgerContacts.filter((c) => {
    const nameMatch = !search || c.name.toLowerCase().includes(search.toLowerCase())
    if (!nameMatch) return false
    if (dateFrom || dateTo) return c.transactions.some((tx) => inDateRange(tx.date))
    return true
  }), [allLedgerContacts, search, dateFrom, dateTo, inDateRange])

  const periodLabel = dateFrom && dateTo
    ? `${fmtDate(dateFrom)} ~ ${fmtDate(dateTo)}`
    : t("reports.common.all")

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
    printTable(t("reports.salesLedger.title"), `${t("reports.salesLedger.period")}: ${periodLabel}`)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title={t("reports.salesLedger.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Link href="/reports">
            <Button variant="outline" size="sm" className="text-xs border-[#0069B9] !text-[#0069B9] hover:bg-[#0069B9]/5">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> {t("common.back")}
            </Button>
          </Link>
        }
      />

      {/* Filters: Inquiry Period (left) + Name search (right) — matches Business Status */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
        <div className="flex items-center gap-2">
          <Label className="text-sm text-gray-600 whitespace-nowrap">{t("reports.common.inquiryPeriod")}</Label>
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
          />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Label className="text-sm text-gray-600">{t("reports.salesLedger.name")}</Label>
          <NameAutocomplete
            value={searchDraft}
            onChange={setSearchDraft}
            onApply={applySearch}
            options={nameOptions}
          />
          <Button
            size="sm"
            variant="outline"
            className="h-[30px] text-xs border-[#0069B9] !text-[#0069B9] hover:bg-[#0069B9]/5"
            onClick={() => applySearch()}
          >
            <Search className="h-3.5 w-3.5 mr-1" /> {t("reports.common.search")}
          </Button>
        </div>
      </div>

      {!hasSearched ? (
        <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
          {t("reports.salesLedger.pleaseSearch")}
        </div>
      ) : (
      <div className="flex-1 flex flex-col min-h-0">
      {/* Info banner + Excel / Print actions */}
      <div className="flex items-center mb-2">
        <div className="flex-1 flex items-center justify-center gap-1.5 text-[13px] text-gray-500">
          <span>{t("reports.salesLedger.infoBanner")}</span>
          <Info className="h-3.5 w-3.5 text-blue-500" />
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleExport} title={t("reports.salesLedger.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
          <div className="h-5 w-px bg-gray-200" />
          <Button variant="ghost" size="icon" onClick={handlePrint} title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Big centered heading + period subtitle */}
      <h2 className="text-3xl font-semibold text-center text-gray-800 mt-4 mb-2">{t("reports.salesLedger.title")}</h2>
      <p className="text-[13px] text-center text-gray-500 mb-4">{t("reports.salesLedger.period")} ({periodLabel})</p>

      {/* Scroll region — only the contact sections + grand totals scroll */}
      <div className="flex-1 overflow-y-auto min-h-0">
      {/* Grouped Contact Sections */}
      <div className="space-y-6">
        {contacts.map((contact) => (
          <ContactSection key={contact.id} contact={contact} />
        ))}
      </div>
      </div>
      </div>
      )}
    </div>
  )
}
