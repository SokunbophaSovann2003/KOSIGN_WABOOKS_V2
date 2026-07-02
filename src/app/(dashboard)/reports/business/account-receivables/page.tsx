"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { DatePicker } from "@/components/shared/DatePicker"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, FileSpreadsheet, Info, Printer, Search } from "lucide-react"
import { NameAutocomplete, type NameOption } from "@/components/reports/NameAutocomplete"
import { useTranslation } from "@/hooks/useTranslation"
import { listContactsSync } from "@/lib/api/contacts"
import { getOverride } from "@/lib/utils/arApBalance"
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
  const { t } = useTranslation()
  const [asOfDate, setAsOfDate] = useState("")
  const [nameSearch, setNameSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  // Report is gated behind Search — show a prompt until the user runs the first inquiry.
  const [hasSearched, setHasSearched] = useState(false)
  const [showOnlyWithBalance, setShowOnlyWithBalance] = useState(false)
  const arBalanceForwardingEnabled = useInvoiceSettingsStore((s) => s.arBalanceForwardingEnabled)
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  // Autocomplete source — contacts in the Sales or Expenses group (matches Expense Ledger / Business Status).
  const nameOptions = useMemo<NameOption[]>(() => {
    return listContactsSync({ includeDeleted: false })
      .filter((c) => c.categories.includes("sales") || c.categories.includes("expenses"))
      .map((c) => ({ name: c.displayName, currency: c.currency as "USD" | "KHR" }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [])

  const rows: ARRow[] = useMemo(() => {
    if (!mounted) return []
    return listContactsSync({ includeDeleted: false }).map((c) => {
      const opening = arBalanceForwardingEnabled ? (getOverride("AR", c.id, c.currency)?.amount ?? 0) : 0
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
  }, [mounted, arBalanceForwardingEnabled])

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (showOnlyWithBalance && row.arBalance === 0) return false
      if (appliedSearch && !row.name.toLowerCase().includes(appliedSearch.toLowerCase())) return false
      return true
    })
  }, [rows, showOnlyWithBalance, appliedSearch])

  const totalUsd = filtered.filter((r) => r.currency === "USD").reduce((sum, r) => sum + r.arBalance, 0)
  const totalKhr = filtered.filter((r) => r.currency === "KHR").reduce((sum, r) => sum + r.arBalance, 0)

  const asOfLabel = asOfDate ? fmtDateInput(asOfDate) : t("common.today")

  // Selecting a name only fills the field; the report applies it on Search (matches Expense Ledger).
  // "All" is the no-filter sentinel — inquire across every name.
  const handleSearch = (value?: string) => {
    const v = (value ?? nameSearch).trim()
    setAppliedSearch(v.toLowerCase() === "all" ? "" : v)
    setHasSearched(true)
  }

  const handleExport = () => {
    const exportRows = filtered.map((r, i) => ({
      [t("reports.accountReceivables.colNo")]: i + 1,
      [t("reports.accountReceivables.colName")]: r.name,
      [t("reports.accountReceivables.colTaxId")]: r.taxId,
      [t("reports.common.colCurrency")]: r.currency,
      ...(arBalanceForwardingEnabled ? { [t("reports.accountReceivables.colOpeningBalance")]: r.openingBalance } : {}),
      [t("reports.accountReceivables.colArBalance")]: r.arBalance,
    }))
    exportToExcel(exportRows, "account_receivables.xlsx", "AR")
  }

  const handlePrint = () => {
    printTable(t("reports.accountReceivables.title"), `${t("reports.accountReceivables.asOf")} ${asOfLabel}`)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title={t("reports.accountReceivables.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Link href="/reports">
            <Button variant="outline" size="sm" className="text-xs border-[#0069B9] !text-[#0069B9] hover:bg-[#0069B9]/5">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> {t("common.back")}
            </Button>
          </Link>
        }
      />

      {/* Filters: As of (left) + Name search (right) — matches Business Status */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
        <div className="flex items-center gap-2">
          <Label className="text-sm text-gray-600 whitespace-nowrap">{t("reports.accountReceivables.asOf")}</Label>
          <DatePicker value={asOfDate} onChange={setAsOfDate} className="w-40" clearable={false} />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Label className="text-sm text-gray-600">{t("reports.accountReceivables.name")}</Label>
          <NameAutocomplete
            value={nameSearch}
            onChange={setNameSearch}
            onApply={handleSearch}
            options={nameOptions}
          />
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={showOnlyWithBalance}
              onChange={(e) => setShowOnlyWithBalance(e.target.checked)}
              className="rounded border-gray-300"
            />
            {t("reports.accountReceivables.showOnlyWithBalance")}
          </label>
          <Button
            size="sm"
            variant="outline"
            className="h-[30px] text-xs border-[#0069B9] !text-[#0069B9] hover:bg-[#0069B9]/5"
            onClick={() => handleSearch()}
          >
            <Search className="h-3.5 w-3.5 mr-1" /> {t("reports.common.search")}
          </Button>
        </div>
      </div>

      {!hasSearched ? (
        <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
          {t("reports.accountReceivables.pleaseSearch")}
        </div>
      ) : (
      <div className="flex-1 flex flex-col min-h-0">
      {/* Info banner + Excel / Print actions */}
      <div className="flex items-center mb-2">
        <div className="flex-1 flex items-center justify-center gap-1.5 text-[13px] text-gray-500">
          <span>{t("reports.accountReceivables.inquiryNote")}</span>
          <Info className="h-3.5 w-3.5 text-blue-500" />
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleExport} title={t("reports.accountReceivables.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
          <div className="h-5 w-px bg-gray-200" />
          <Button variant="ghost" size="icon" onClick={handlePrint} title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Big centered title */}
      <h2 className="text-3xl font-semibold text-center text-gray-800 mt-4 mb-2">{t("reports.accountReceivables.title")}</h2>

      {/* Filter summary line w/ inline totals (V1 parity) */}
      <div className="text-[13px] text-gray-600 mb-3">
        <span className="mr-4"><span className="text-gray-500">{t("reports.accountReceivables.asOf")}</span> : <span className="font-semibold text-gray-800">{asOfLabel}</span></span>
        <span className="mr-4"><span className="text-gray-500">{t("reports.accountReceivables.name")}</span> : <span className="font-semibold text-gray-800">{appliedSearch || t("reports.common.all")}</span></span>
        <span className="mr-4"><span className="text-gray-500">{t("reports.accountReceivables.totalKhr")}</span> : <span className="font-semibold text-gray-800">{fmt(totalKhr, "KHR")}</span></span>
        <span><span className="text-gray-500">{t("reports.accountReceivables.totalUsd")}</span> : <span className="font-semibold text-gray-800">{fmt(totalUsd, "USD")}</span></span>
      </div>

      {!arBalanceForwardingEnabled && (
        <p className="text-xs text-gray-400 mb-2">
          {t("reports.accountReceivables.forwardingDisabled")}
        </p>
      )}

      {/* Table */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white rounded-lg border border-gray-200 [&>div]:overflow-visible">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-gray-50">
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold w-12">#</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.accountReceivables.colName")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.accountReceivables.colTaxId")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.common.colCurrency")}</TableHead>
              {arBalanceForwardingEnabled && (
                <TableHead className="text-sm font-bold text-right">{t("reports.accountReceivables.colOpeningBalance")}</TableHead>
              )}
              <TableHead className="text-sm font-bold text-right">{t("reports.accountReceivables.colArBalance")}</TableHead>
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
                <TableCell colSpan={arBalanceForwardingEnabled ? 6 : 5} className="text-center text-sm text-gray-400"><div className="flex items-center justify-center h-[200px]">{t("reports.accountReceivables.noData")}</div></TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      </div>
      )}
    </div>
  )
}
