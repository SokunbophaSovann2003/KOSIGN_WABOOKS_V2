"use client"

import { useEffect, useState, useMemo } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, Info, Printer, Search } from "lucide-react"
import { listContactsSync } from "@/lib/api/contacts"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"

interface ARRow {
  id: string
  name: string
  taxId: string
  currency: "USD" | "KHR"
  openingBalance: number
  arBalance: number
}

function fmt(val: number, currency: "USD" | "KHR") {
  if (val === 0) return "-"
  return currency === "USD"
    ? `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `R${val.toLocaleString("en-US", { minimumFractionDigits: 0 })}`
}

function fmtDateInput(s: string) {
  if (!s) return ""
  // s is yyyy-mm-dd from <input type="date">
  const [y, m, d] = s.split("-")
  return `${d}-${m}-${y}`
}

export default function AccountReceivablesPage() {
  const [asOfDate, setAsOfDate] = useState("")
  const [nameSearch, setNameSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [showOnlyWithBalance, setShowOnlyWithBalance] = useState(false)
  const arBalanceForwardingEnabled = useInvoiceSettingsStore((s) => s.arBalanceForwardingEnabled)
  const arBalances = useInvoiceSettingsStore((s) => s.arBalances)
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const rows: ARRow[] = useMemo(() => {
    if (!mounted) return []
    return listContactsSync({ includeDeleted: false }).map((c) => {
      const opening = arBalanceForwardingEnabled ? Number(arBalances[c.id] ?? 0) || 0 : 0
      const invoiceOutstanding = mockInvoices
        .filter((inv) => inv.contactId === c.id && inv.status !== "Paid")
        .reduce((sum, inv) => sum + inv.total - (inv.paidAmount ?? 0), 0)
      return {
        id: c.id,
        name: c.displayName,
        taxId: c.taxId ?? "",
        currency: c.currency as "USD" | "KHR",
        openingBalance: opening,
        arBalance: opening + invoiceOutstanding,
      }
    })
  }, [mounted, arBalanceForwardingEnabled, arBalances])

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (showOnlyWithBalance && row.arBalance === 0) return false
      if (appliedSearch && !row.name.toLowerCase().includes(appliedSearch.toLowerCase())) return false
      return true
    })
  }, [rows, showOnlyWithBalance, appliedSearch])

  const totalUsd = filtered.filter((r) => r.currency === "USD").reduce((sum, r) => sum + r.arBalance, 0)
  const totalKhr = filtered.filter((r) => r.currency === "KHR").reduce((sum, r) => sum + r.arBalance, 0)

  const asOfLabel = asOfDate ? fmtDateInput(asOfDate) : "Today"

  const handleSearch = () => setAppliedSearch(nameSearch)

  const handleExport = () => {
    const exportRows = filtered.map((r, i) => ({
      "No.": i + 1,
      "Name": r.name,
      "Tax ID": r.taxId,
      "Currency": r.currency,
      ...(arBalanceForwardingEnabled ? { "Opening Balance": r.openingBalance } : {}),
      "AR Balance": r.arBalance,
    }))
    exportToExcel(exportRows, "account_receivables.xlsx", "AR")
  }

  const handlePrint = () => {
    printTable("Account Receivables", `As of ${asOfLabel}`)
  }

  return (
    <div>
      <PageHeader
        title="Account Receivables"
        description="Outstanding amounts owed to you by customers"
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600 whitespace-nowrap">As of</label>
          <Input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} className="w-40" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600 whitespace-nowrap">Name</label>
          <Input
            placeholder="Search by name..."
            value={nameSearch}
            onChange={(e) => setNameSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSearch() }}
            className="w-56"
          />
          <Button variant="outline" size="sm" onClick={handleSearch}>
            <Search className="h-4 w-4 mr-1" /> Search
          </Button>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={showOnlyWithBalance}
            onChange={(e) => setShowOnlyWithBalance(e.target.checked)}
            className="rounded border-gray-300"
          />
          Show only company with balance
        </label>
      </div>

      {/* Info banner */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500 mb-2">
        <span>※ Only account that is assigned as Sales or Expenses in contact group can be inquired.</span>
        <Info className="h-3.5 w-3.5 text-blue-500" />
      </div>

      {/* Big centered title */}
      <h2 className="text-2xl font-semibold text-center text-gray-800 mt-4 mb-3">Account Receivables</h2>

      {/* Filter summary line w/ inline totals (V1 parity) */}
      <div className="text-xs text-gray-500 mb-3">
        <span className="mr-4"><span className="font-medium text-gray-600">As of</span> : {asOfLabel}</span>
        <span className="mr-4"><span className="font-medium text-gray-600">Name</span> : {appliedSearch || "All"}</span>
        <span className="mr-4"><span className="font-medium text-gray-600">Total (KHR)</span> : {fmt(totalKhr, "KHR")}</span>
        <span><span className="font-medium text-gray-600">Total (USD)</span> : {fmt(totalUsd, "USD")}</span>
      </div>

      {!arBalanceForwardingEnabled && (
        <p className="text-xs text-gray-400 mb-2">
          A/R Balance Forwarding is disabled in Environment Settings — opening balances are not applied.
        </p>
      )}

      {/* Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold w-12">#</TableHead>
              <TableHead className="text-sm font-bold">Name</TableHead>
              <TableHead className="text-sm font-bold">Tax ID</TableHead>
              <TableHead className="text-sm font-bold">Currency</TableHead>
              {arBalanceForwardingEnabled && (
                <TableHead className="text-sm font-bold text-right">Opening Balance</TableHead>
              )}
              <TableHead className="text-sm font-bold text-right">AR Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((row, idx) => (
              <TableRow key={row.id} className="hover:bg-gray-50">
                <TableCell className="text-sm text-gray-400">{idx + 1}</TableCell>
                <TableCell className="text-sm font-medium">{row.name}</TableCell>
                <TableCell className="text-sm text-gray-500">{row.taxId || "-"}</TableCell>
                <TableCell className="text-sm">{row.currency}</TableCell>
                {arBalanceForwardingEnabled && (
                  <TableCell className="text-sm text-right text-gray-600">{fmt(row.openingBalance, row.currency)}</TableCell>
                )}
                <TableCell className="text-sm text-right font-medium">{fmt(row.arBalance, row.currency)}</TableCell>
              </TableRow>
            ))}

            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={arBalanceForwardingEnabled ? 6 : 5} className="text-center text-sm text-gray-400 py-8">No data found</TableCell>
              </TableRow>
            )}

            <TableRow className="bg-blue-50 font-semibold border-t-2">
              <TableCell className="text-sm" colSpan={arBalanceForwardingEnabled ? 4 : 3}>Total (USD)</TableCell>
              <TableCell className="text-sm">USD</TableCell>
              {arBalanceForwardingEnabled && <TableCell />}
              <TableCell className="text-sm text-right">{fmt(totalUsd, "USD")}</TableCell>
            </TableRow>

            <TableRow className="bg-blue-50 font-semibold">
              <TableCell className="text-sm" colSpan={arBalanceForwardingEnabled ? 4 : 3}>Total (KHR)</TableCell>
              <TableCell className="text-sm">KHR</TableCell>
              {arBalanceForwardingEnabled && <TableCell />}
              <TableCell className="text-sm text-right">{fmt(totalKhr, "KHR")}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
