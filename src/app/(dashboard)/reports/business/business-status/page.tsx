"use client"

import { useState, useMemo, useCallback } from "react"
import Link from "next/link"
import { usePersistedState } from "@/hooks/usePersistedState"
import { useTranslation } from "@/hooks/useTranslation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { DEFAULT_FILTER_RANGE } from "@/lib/utils/dateRange"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { type ColumnDef } from "@tanstack/react-table"
import { ArrowLeft, FileSpreadsheet, Info, Printer, Search } from "lucide-react"
import type { BusinessStatusRow } from "@/lib/mockData/reports/businessStatus.mock"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { listContactsSync } from "@/lib/api/contacts"
import { cn } from "@/lib/utils"
import { BusinessStatusDetailModal, type DetailContext, type DetailField } from "@/components/reports/BusinessStatusDetailModal"
import { NameAutocomplete, type NameOption } from "@/components/reports/NameAutocomplete"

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

/** Amount cell — non-zero values are clickable links into the detail; zero shows a plain dash. */
function AmountCell({
  value,
  currency,
  onClick,
}: {
  value: number
  currency: "USD" | "KHR"
  onClick: () => void
}) {
  if (value === 0) return <div className="text-right font-mono text-gray-400">-</div>
  return (
    <div className="text-right font-mono">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onClick() }}
        className="!text-[#0069B9] underline underline-offset-2 hover:!text-[#0057A0] cursor-pointer"
      >
        {fmt(value, currency)}
      </button>
    </div>
  )
}

export default function BusinessStatusPage() {
  const { t, locale } = useTranslation()
  const [search, setSearch] = useState("")
  const [searchDraft, setSearchDraft] = useState("")
  // Report is gated behind Search — show a prompt until the user runs the first inquiry.
  const [hasSearched, setHasSearched] = useState(false)
  // Drill-down modal for a clicked Sales/Expenses/Received/Paid amount.
  const [detail, setDetail] = useState<DetailContext | null>(null)
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_businessstatus_filter_date_from", DEFAULT_FILTER_RANGE.fromIso)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_businessstatus_filter_date_to", DEFAULT_FILTER_RANGE.toIso)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [groupTab, setGroupTab] = useState<"all" | "unknown">("all")
  const [page, setPage] = usePersistedState<number>("wabooks_businessstatus_filter_page", 1)
  const [pageSize, setPageSize] = usePersistedState<number>("wabooks_businessstatus_filter_page_size", 15)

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
      const r = map.get(key) ?? { id: key, date: inv.date, contactId: inv.contactId, name: inv.contactName, taxId: inv.taxId, currency: inv.currency as "USD" | "KHR", sales: 0, expenses: 0, received: 0, paid: 0 }
      r.sales += inv.total
      r.received += inv.paidAmount ?? 0
      map.set(key, r)
    }
    for (const bill of mockBills) {
      const key = `${bill.date}__${bill.contactId}__${bill.currency}`
      const r = map.get(key) ?? { id: key, date: bill.date, contactId: bill.contactId, name: bill.name, taxId: bill.taxId, currency: bill.currency as "USD" | "KHR", sales: 0, expenses: 0, received: 0, paid: 0 }
      r.expenses += bill.total
      r.paid += bill.paidAmount ?? 0
      map.set(key, r)
    }
    return Array.from(map.values()).sort((a, b) => {
      const parse = (s: string) => { const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/); return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : 0 }
      return parse(b.date) - parse(a.date)
    })
  }, [])

  // Autocomplete source = contact inquiry: contacts assigned to the Sales or
  // Expenses group (per the ※ note), shown as display name + currency.
  const nameOptions = useMemo<NameOption[]>(() => {
    return listContactsSync({ includeDeleted: false })
      .filter((c) => c.categories.includes("sales") || c.categories.includes("expenses"))
      .map((c) => ({ name: c.displayName, currency: c.currency }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [])

  const filtered = useMemo(() => {
    return allRows.filter((row) => {
      const matchSearch = !search || row.name.toLowerCase().includes(search.toLowerCase())
      const matchTab = groupTab === "all" ? true : Boolean(row.isUnknown)
      return matchSearch && matchTab && inDateRange(row.date)
    })
  }, [allRows, search, groupTab, inDateRange])

  const paged = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page, pageSize]
  )

  // Totals are grand-totals over the full filtered set, independent of the current page.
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
    : t("reports.common.all")

  const handleExport = () => {
    const rows = filtered.map((r) => ({
      [t("reports.common.colDate")]: r.date,
      [t("reports.businessStatus.colName")]: r.name,
      [t("reports.businessStatus.colTaxId")]: r.taxId || "",
      [t("reports.common.colCurrency")]: r.currency,
      [t("reports.businessStatus.colSales")]: r.sales,
      [t("reports.businessStatus.colExpenses")]: r.expenses,
      [t("reports.businessStatus.colReceived")]: r.received,
      [t("reports.businessStatus.colPaid")]: r.paid,
    }))
    exportToExcel(rows, "business_status.xlsx", t("reports.businessStatus.title"))
  }

  const handlePrint = () => {
    printTable(t("reports.businessStatus.title"), `${t("reports.businessStatus.period")}: ${periodLabel}`)
  }

  const applySearch = useCallback((value?: string) => {
    const v = (value ?? searchDraft).trim()
    // "All" is the no-filter sentinel — keep it in the field but inquire across every name.
    setSearch(v.toLowerCase() === "all" ? "" : v)
    setPage(1)
    setHasSearched(true)
  }, [searchDraft, setPage])

  const handleAmountClick = useCallback(
    (row: BusinessStatusRow, field: DetailField) => {
      setDetail({ row, field })
    },
    []
  )

  const columns = useMemo<ColumnDef<BusinessStatusRow>[]>(() => [
    {
      accessorKey: "date",
      header: t("reports.common.colDate"),
      cell: ({ row }) => <span>{row.original.date}</span>,
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "name",
      header: t("reports.businessStatus.colName"),
      cell: ({ row }) => <span className="font-medium text-gray-800">{row.original.name}</span>,
      meta: { minWidth: "220px" },
    },
    {
      accessorKey: "taxId",
      header: t("reports.businessStatus.colTaxId"),
      cell: ({ row }) => <span className="text-gray-500">{row.original.taxId || "-"}</span>,
      meta: { minWidth: "140px" },
    },
    {
      accessorKey: "currency",
      header: t("reports.common.colCurrency"),
      cell: ({ row }) => <span>{row.original.currency}</span>,
      meta: { minWidth: "90px" },
    },
    {
      accessorKey: "sales",
      header: () => <div className="w-full text-right">{t("reports.businessStatus.colSales")}</div>,
      cell: ({ row }) => <AmountCell value={row.original.sales} currency={row.original.currency} onClick={() => handleAmountClick(row.original, "Sales")} />,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "expenses",
      header: () => <div className="w-full text-right">{t("reports.businessStatus.colExpenses")}</div>,
      cell: ({ row }) => <AmountCell value={row.original.expenses} currency={row.original.currency} onClick={() => handleAmountClick(row.original, "Expenses")} />,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "received",
      header: () => <div className="w-full text-right">{t("reports.businessStatus.colReceived")}</div>,
      cell: ({ row }) => <AmountCell value={row.original.received} currency={row.original.currency} onClick={() => handleAmountClick(row.original, "Received")} />,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "paid",
      header: () => <div className="w-full text-right">{t("reports.businessStatus.colPaid")}</div>,
      cell: ({ row }) => <AmountCell value={row.original.paid} currency={row.original.currency} onClick={() => handleAmountClick(row.original, "Paid")} />,
      meta: { minWidth: "120px" },
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [handleAmountClick, t, locale])

  return (
    <div className="bs-report flex flex-col h-[calc(100vh-48px)] bg-white -m-6 p-6">
      <PageHeader
        title={t("reports.businessStatus.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Link href="/reports">
            <Button variant="outline" size="sm" className="text-xs border-[#0069B9] !text-[#0069B9] hover:bg-[#0069B9]/5">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> {t("common.back")}
            </Button>
          </Link>
        }
      />

      {/* Filter row: Inquiry Period (left) + Name search (right) */}
      <div className="bs-filter-row flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
        <div className="flex items-center gap-2">
          <Label className="text-sm text-gray-600 whitespace-nowrap">{t("reports.common.inquiryPeriod")}</Label>
          <AdvancedDateRangePicker
            from={dateFrom}
            to={dateTo}
            onApply={(f, t) => { setDateFrom(f); setDateTo(t); setPage(1) }}
          />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Label className="text-sm text-gray-600">{t("reports.businessStatus.name")}</Label>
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
          {t("reports.businessStatus.pleaseSearch")}
        </div>
      ) : (
      <>
      {/* Info banner (V1 parity) + Excel / Print actions */}
      <div className="flex items-center mb-2">
        <div className="flex-1 flex items-center justify-center gap-1.5 text-[13px] text-gray-500">
          <span>{t("reports.businessStatus.inquiryNote")}</span>
          <Info className="h-3.5 w-3.5 text-blue-500" />
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleExport} title={t("reports.businessStatus.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
          <div className="h-5 w-px bg-gray-200" />
          <Button variant="ghost" size="icon" onClick={handlePrint} title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Big centered report title */}
      <h2 className="text-3xl font-semibold text-center text-gray-800 mt-4 mb-6">{t("reports.businessStatus.title")}</h2>

      {/* Filter summary line */}
      <div className="text-[13px] text-gray-500 mb-2">
        <span className="mr-4"><span className="text-gray-600">{t("reports.businessStatus.period")}</span> : <span className="font-semibold text-gray-700">{periodLabel}</span></span>
        <span className="mr-4"><span className="text-gray-600">{t("reports.businessStatus.name")}</span> : <span className="font-semibold text-gray-700">{search || t("reports.common.all")}</span></span>
        <span className="mr-4"><span className="text-gray-600">{t("reports.common.colCurrency")}</span> : <span className="font-semibold text-gray-700">{t("reports.common.all")}</span></span>
        <span><span className="text-gray-600">{t("reports.businessStatus.projectSite")}</span> : <span className="font-semibold text-gray-700">{t("reports.common.all")}</span></span>
      </div>

      {/* All | Unknown tab strip */}
      <div className="flex items-center gap-3 text-[13px] mb-3">
        <button
          onClick={() => { setGroupTab("all"); setPage(1) }}
          className={cn(
            "py-1.5 px-1 transition-colors",
            groupTab === "all" ? "cBlue font-medium" : "text-gray-500 hover:text-gray-700"
          )}
        >
          {t("reports.common.all")}
        </button>
        <span className="text-gray-300">|</span>
        <button
          onClick={() => { setGroupTab("unknown"); setPage(1) }}
          className={cn(
            "py-1.5 px-1 transition-colors",
            groupTab === "unknown" ? "cBlue font-medium" : "text-gray-500 hover:text-gray-700"
          )}
        >
          {t("reports.businessStatus.unknown")}
        </button>
      </div>

      {/* Table — shared list-table concept (matches Quotation) */}
      <ContactsDataTable
        columns={columns}
        data={paged}
        pageSize={pageSize}
        emptyState={<div className="leading-relaxed">{t("reports.businessStatus.noData")}</div>}
        footerData={{
          firstAmountColId: "sales",
          labelColId: "date",
          amountAlign: "right",
          stickyBottom: true,
          usd: usdRows.length
            ? {
                count: usdRows.length,
                cells: [
                  { colId: "sales", value: fmt(sumUsd.sales, "USD") },
                  { colId: "expenses", value: fmt(sumUsd.expenses, "USD") },
                  { colId: "received", value: fmt(sumUsd.received, "USD") },
                  { colId: "paid", value: fmt(sumUsd.paid, "USD") },
                ],
              }
            : undefined,
          khr: khrRows.length
            ? {
                count: khrRows.length,
                cells: [
                  { colId: "sales", value: fmt(sumKhr.sales, "KHR") },
                  { colId: "expenses", value: fmt(sumKhr.expenses, "KHR") },
                  { colId: "received", value: fmt(sumKhr.received, "KHR") },
                  { colId: "paid", value: fmt(sumKhr.paid, "KHR") },
                ],
              }
            : undefined,
        }}
      />

      <V1Pagination
        page={page}
        pageSize={pageSize}
        totalItems={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />
      </>
      )}

      <BusinessStatusDetailModal
        open={!!detail}
        onOpenChange={(o) => { if (!o) setDetail(null) }}
        detail={detail}
      />
    </div>
  )
}
