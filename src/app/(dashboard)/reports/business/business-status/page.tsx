"use client"

import { useState, useMemo, useCallback } from "react"
import { usePersistedState } from "@/hooks/usePersistedState"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, Info, Printer } from "lucide-react"
import type { BusinessStatusRow } from "@/lib/mockData/reports/businessStatus.mock"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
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

export default function BusinessStatusPage() {
  const [search, setSearch] = useState("")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_businessstatus_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_businessstatus_filter_date_to", null)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [groupTab, setGroupTab] = useState<"all" | "unknown">("all")

  const inDateRange = useCallback((dateStr: string) => {
    if (!dateFrom && !dateTo) return true
    const m = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/)
    if (!m) return true
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
    if (dateFrom) { const f = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate()); if (d < f) return false }
    if (dateTo) { const t = new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate()); if (d > t) return false }
    return true
  }, [dateFrom, dateTo])

  // Build live business status rows from invoices + bills
  const allRows = useMemo<BusinessStatusRow[]>(() => {
    const map = new Map<string, BusinessStatusRow>()
    for (const inv of mockInvoices) {
      const key = `${inv.date}__${inv.contactId}__${inv.currency}`
      const r = map.get(key) ?? { id: key, date: inv.date, name: inv.contactName, taxId: inv.taxId, currency: inv.currency as "USD" | "KHR", sales: 0, expenses: 0, received: 0, paid: 0 }
      r.sales += inv.total
      r.received += inv.paidAmount ?? 0
      map.set(key, r)
    }
    for (const bill of mockBills) {
      const key = `${bill.date}__${bill.contactId}__${bill.currency}`
      const r = map.get(key) ?? { id: key, date: bill.date, name: bill.name, taxId: bill.taxId, currency: bill.currency as "USD" | "KHR", sales: 0, expenses: 0, received: 0, paid: 0 }
      r.expenses += bill.total
      r.paid += bill.paidAmount ?? 0
      map.set(key, r)
    }
    return Array.from(map.values()).sort((a, b) => {
      const parse = (s: string) => { const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/); return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : 0 }
      return parse(b.date) - parse(a.date)
    })
  }, [])

  const filtered = useMemo(() => {
    return allRows.filter((row) => {
      const matchSearch = !search || row.name.toLowerCase().includes(search.toLowerCase())
      const matchTab = groupTab === "all" ? true : Boolean(row.isUnknown)
      return matchSearch && matchTab && inDateRange(row.date)
    })
  }, [allRows, search, groupTab, inDateRange])

  const usdRows = filtered.filter((r) => r.currency === "USD")
  const khrRows = filtered.filter((r) => r.currency === "KHR")

  const sumUsd = usdRows.reduce(
    (acc, r) => ({ sales: acc.sales + r.sales, expenses: acc.expenses + r.expenses, received: acc.received + r.received, paid: acc.paid + r.paid }),
    { sales: 0, expenses: 0, received: 0, paid: 0 }
  )
  const sumKhr = khrRows.reduce(
    (acc, r) => ({ sales: acc.sales + r.sales, expenses: acc.expenses + r.expenses, received: acc.received + r.received, paid: acc.paid + r.paid }),
    { sales: 0, expenses: 0, received: 0, paid: 0 }
  )

  const periodLabel = dateFrom && dateTo
    ? `${fmtDate(dateFrom)} ~ ${fmtDate(dateTo)}`
    : "All"

  const handleExport = () => {
    const rows = filtered.map((r) => ({
      Date: r.date,
      Name: r.name,
      "Tax ID": r.taxId || "",
      Currency: r.currency,
      Sales: r.sales,
      Expenses: r.expenses,
      Received: r.received,
      Paid: r.paid,
    }))
    exportToExcel(rows, "business_status.xlsx", "Business Status")
  }

  const handlePrint = () => {
    printTable("Business Status", `Period: ${periodLabel}`)
  }

  return (
    <div>
      <PageHeader
        title="Business Status"
        description="Sales & Expense and A/R & A/P Payment Status"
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
        <Input placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-60" />
      </div>

      {/* Info banner (V1 parity) */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500 mb-2">
        <span>※Only account that is assigned as Sales or Expenses in contact group can be inquired.</span>
        <Info className="h-3.5 w-3.5 text-blue-500" />
      </div>

      {/* Big centered report title */}
      <h2 className="text-2xl font-semibold text-center text-gray-800 mt-4 mb-3">Business Status</h2>

      {/* Filter summary line */}
      <div className="text-xs text-gray-500 mb-2">
        <span className="mr-4"><span className="font-medium text-gray-600">Period</span> : {periodLabel}</span>
        <span className="mr-4"><span className="font-medium text-gray-600">Name</span> : {search || "All"}</span>
        <span className="mr-4"><span className="font-medium text-gray-600">Currency</span> : All</span>
        <span><span className="font-medium text-gray-600">Project/Site</span> : All</span>
      </div>

      {/* All | Unknown tab strip */}
      <div className="flex items-center gap-3 text-sm border-b mb-3">
        <button
          onClick={() => setGroupTab("all")}
          className={cn(
            "py-1.5 px-1 -mb-px border-b-2 transition-colors",
            groupTab === "all" ? "text-blue-600 border-blue-600 font-medium" : "text-gray-500 border-transparent hover:text-gray-700"
          )}
        >
          All
        </button>
        <span className="text-gray-300">|</span>
        <button
          onClick={() => setGroupTab("unknown")}
          className={cn(
            "py-1.5 px-1 -mb-px border-b-2 transition-colors",
            groupTab === "unknown" ? "text-blue-600 border-blue-600 font-medium" : "text-gray-500 border-transparent hover:text-gray-700"
          )}
        >
          Unknown
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">Date</TableHead>
              <TableHead className="text-sm font-bold">Name</TableHead>
              <TableHead className="text-sm font-bold">Tax ID</TableHead>
              <TableHead className="text-sm font-bold">Currency</TableHead>
              <TableHead className="text-sm font-bold text-right">Sales</TableHead>
              <TableHead className="text-sm font-bold text-right">Expenses</TableHead>
              <TableHead className="text-sm font-bold text-right">Received</TableHead>
              <TableHead className="text-sm font-bold text-right">Paid</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((row) => (
              <TableRow key={row.id} className="hover:bg-gray-50">
                <TableCell className="text-sm">{row.date}</TableCell>
                <TableCell className="text-sm font-medium">{row.name}</TableCell>
                <TableCell className="text-sm text-gray-500">{row.taxId || "-"}</TableCell>
                <TableCell className="text-sm">{row.currency}</TableCell>
                <TableCell className="text-sm text-right">{fmt(row.sales, row.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(row.expenses, row.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(row.received, row.currency)}</TableCell>
                <TableCell className="text-sm text-right">{fmt(row.paid, row.currency)}</TableCell>
              </TableRow>
            ))}

            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-sm text-gray-400 py-8">No data found</TableCell>
              </TableRow>
            )}

            {/* USD Total */}
            <TableRow className="bg-blue-50 font-semibold border-t-2">
              <TableCell className="text-sm" colSpan={3}>Total (USD)</TableCell>
              <TableCell className="text-sm">USD</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumUsd.sales, "USD")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumUsd.expenses, "USD")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumUsd.received, "USD")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumUsd.paid, "USD")}</TableCell>
            </TableRow>

            {/* KHR Total */}
            <TableRow className="bg-blue-50 font-semibold">
              <TableCell className="text-sm" colSpan={3}>Total (KHR)</TableCell>
              <TableCell className="text-sm">KHR</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumKhr.sales, "KHR")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumKhr.expenses, "KHR")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumKhr.received, "KHR")}</TableCell>
              <TableCell className="text-sm text-right">{fmt(sumKhr.paid, "KHR")}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
