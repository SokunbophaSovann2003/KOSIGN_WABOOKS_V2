"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { KpiCard } from "@/components/shared/KpiCard"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"


import { FileSpreadsheet, Printer, Check, ChevronsUpDown, ArrowUp, ArrowDown, Search, FilterIcon, ChevronDown, FileText } from "lucide-react"
import { cn, parseDDMMYYYYMs } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import {
  mockCreditConfirmations, saveCreditConfirmations, type CreditConfirmation,
  mockDebitConfirmations, saveDebitConfirmations, type DebitConfirmation,
} from "@/lib/mockData/creditConfirmations.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { exportConfirmationToExcel } from "@/lib/export-excel"
import { format as formatDate } from "date-fns"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { DEFAULT_FILTER_RANGE } from "@/lib/utils/dateRange"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import type { Invoice } from "@/types/invoice.types"
import type { Bill } from "@/types/bill.types"
import { InvoiceDetailModal } from "@/components/sales/InvoiceDetailModal"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { ConfirmPurposeFlow, BulkConfirmPurposeFlow, type ConfirmOverrides } from "@/components/banking/CreditConfirmPurposeDialogs"
import { DebitConfirmPurposeFlow, BulkDebitConfirmPurposeFlow } from "@/components/banking/DebitConfirmPurposeDialogs"
import { useTranslation } from "@/hooks/useTranslation"

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type Kind = "credit" | "debit"
type Row = (CreditConfirmation | DebitConfirmation) & { _amount: number; _received: number; _counterparty: string }

interface Props {
  kind: Kind
  currency: "USD" | "KHR"
}

export function ConfirmationView({ kind, currency }: Props) {
  const { t } = useTranslation()
  const accounts = currency === "USD" ? mockUSDAccounts : mockKHRAccounts
  const banks = useMemo(() => Array.from(new Set(accounts.map((a) => a.bank))).sort(), [accounts])

  const [dateFrom, setDateFrom] = useState<Date | undefined>(new Date(DEFAULT_FILTER_RANGE.fromIso))
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date(DEFAULT_FILTER_RANGE.toIso))
  const [bankFilter, setBankFilter] = useState("all")
  const [accountFilter, setAccountFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortKey, setSortKey] = useState<string>("date")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [bulkPurposeOpen, setBulkPurposeOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<"all" | "Unconfirmed" | "Confirmed">("all")
  const [unconfirmedFirst, setUnconfirmedFirst] = useState(true)
  const [advanceSuspenseOnly, setAdvanceSuspenseOnly] = useState(false)
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null)
  const [previewBill, setPreviewBill] = useState<Bill | null>(null)

  const getRows = useCallback((): Row[] => {
    if (kind === "credit") {
      return mockCreditConfirmations
        .filter((c) => c.currency === currency)
        .map<Row>((c) => ({ ...c, _amount: c.credit, _received: c.received ?? c.credit, _counterparty: c.from }))
    }
    return mockDebitConfirmations
      .filter((c) => c.currency === currency)
      .map<Row>((c) => ({ ...c, _amount: (c as DebitConfirmation).debit, _received: (c as DebitConfirmation).received ?? (c as DebitConfirmation).debit, _counterparty: (c as DebitConfirmation).to }))
  }, [kind, currency])

  const [allRows, setAllRows] = useState<Row[]>(getRows)

  const sym = currency === "USD" ? "$" : "R"
  const fmt = (v: number) =>
    currency === "USD"
      ? `${sym}${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      : `${sym}${v.toLocaleString()}`

  const kpiBase = useMemo(() => {
    let rows: Row[] = allRows
    if (dateFrom) {
      const f = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate()).getTime()
      rows = rows.filter((r) => parseDDMMYYYYMs(r.date) >= f)
    }
    if (dateTo) {
      const t = new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate()).getTime()
      rows = rows.filter((r) => parseDDMMYYYYMs(r.date) <= t)
    }
    if (bankFilter !== "all") rows = rows.filter((r) => r.accountNo.startsWith(bankFilter))
    if (accountFilter !== "all") rows = rows.filter((r) => r.accountNo.includes(accountFilter))
    return rows
  }, [allRows, dateFrom, dateTo, bankFilter, accountFilter])

  const kpiAll = kpiBase
  const kpiUnconfirmed = kpiBase.filter((r) => r.status === "Unconfirmed")
  const kpiConfirmed = kpiBase.filter((r) => r.status === "Confirmed")

  const filtered = useMemo(() => {
    let rows: Row[] = allRows
    if (statusFilter !== "all") rows = rows.filter((r) => r.status === statusFilter)
    if (dateFrom) {
      const f = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), dateFrom.getDate()).getTime()
      rows = rows.filter((r) => parseDDMMYYYYMs(r.date) >= f)
    }
    if (dateTo) {
      const t = new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate()).getTime()
      rows = rows.filter((r) => parseDDMMYYYYMs(r.date) <= t)
    }
    if (bankFilter !== "all") rows = rows.filter((r) => r.accountNo.startsWith(bankFilter))
    if (accountFilter !== "all") rows = rows.filter((r) => r.accountNo.includes(accountFilter))
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      rows = rows.filter((r) =>
        r.accountNo.toLowerCase().includes(q) ||
        (r.accountNickname || "").toLowerCase().includes(q) ||
        (r.reference || "").toLowerCase().includes(q) ||
        (r.purpose || "").toLowerCase().includes(q) ||
        (r._counterparty || "").toLowerCase().includes(q) ||
        (r.remarks || "").toLowerCase().includes(q) ||
        (r.projectSite || "").toLowerCase().includes(q)
      )
    }
    if (advanceSuspenseOnly) {
      rows = rows.filter((r) => {
        const p = (r.purpose || "").toLowerCase()
        return p.includes("advance") || p.includes("suspense")
      })
    }
    rows = [...rows].sort((a, b) => {
      let av: string | number = ""
      let bv: string | number = ""
      if (sortKey === "date") { av = parseDDMMYYYYMs(a.date); bv = parseDDMMYYYYMs(b.date) }
      else if (sortKey === "amount") { av = a._amount; bv = b._amount }
      else { av = (a as unknown as Record<string, string>)[sortKey] || ""; bv = (b as unknown as Record<string, string>)[sortKey] || "" }
      if (av < bv) return sortDir === "asc" ? -1 : 1
      if (av > bv) return sortDir === "asc" ? 1 : -1
      return 0
    })
    if (unconfirmedFirst) {
      const unconf = rows.filter((r) => r.status === "Unconfirmed")
      const conf = rows.filter((r) => r.status === "Confirmed")
      rows = [...unconf, ...conf]
    }
    return rows
  }, [allRows, statusFilter, dateFrom, dateTo, bankFilter, accountFilter, search, advanceSuspenseOnly, sortKey, sortDir, unconfirmedFirst])

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize)

  const sumOf = (rows: Row[]) => rows.reduce((s, r) => s + r._amount, 0)

  // Sticky in-table total: pad <tbody> with a spacer row so the <tfoot> pins to
  // the bottom of the scroll area (mirrors the Account Inquiry list-table concept).
  const scrollRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const spacerRef = useRef<HTMLTableRowElement>(null)
  useEffect(() => {
    const scroll = scrollRef.current
    const tbl = tableRef.current
    const spacer = spacerRef.current
    if (!scroll || !tbl || !spacer) return
    const sync = () => {
      const naturalH = tbl.scrollHeight - spacer.offsetHeight
      const needed = Math.max(0, scroll.clientHeight - naturalH)
      spacer.style.height = needed + "px"
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(scroll)
    ro.observe(tbl)
    return () => ro.disconnect()
  }, [pageRows, pageSize])

  function toggleSort(key: string) {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }
  function SortIcon({ k }: { k: string }) {
    if (sortKey !== k) return <ChevronsUpDown className="inline h-3 w-3 ml-1 text-gray-400" />
    return sortDir === "asc"
      ? <ArrowUp className="inline h-3 w-3 ml-1" />
      : <ArrowDown className="inline h-3 w-3 ml-1" />
  }

  function toggleSelect(id: string) {
    const s = new Set(selected)
    if (s.has(id)) s.delete(id); else s.add(id)
    setSelected(s)
  }
  function toggleSelectAll() {
    if (selected.size === pageRows.length) setSelected(new Set())
    else setSelected(new Set(pageRows.map((r) => r.id)))
  }

  function getRefDoc(r: Row): { type: "invoice"; doc: Invoice | null; ref: string } | { type: "bill"; doc: Bill | null; ref: string } | null {
    if (r.status !== "Confirmed") return null
    if (kind === "credit" && r.purpose === "A/R Received") {
      const cc = r as CreditConfirmation
      const ref = cc.settledInvoiceNo || cc.reference
      if (!ref) return null
      return { type: "invoice", ref, doc: mockInvoices.find((inv) => inv.invoiceNo === ref) ?? null }
    }
    if (kind === "debit" && r.purpose === "A/P Paid") {
      const ref = r.reference
      if (!ref) return null
      return { type: "bill", ref, doc: mockBills.find((b) => b.billNo === ref) ?? null }
    }
    return null
  }

  function performConfirm(c: Row, overrides?: ConfirmOverrides) {
    if (kind === "credit") {
      const target = mockCreditConfirmations.find((x) => x.id === c.id)
      if (target) {
        target.status = "Confirmed"
        if (overrides?.fromName) target.from = overrides.fromName
        if (overrides?.fromContactId) target.fromContactId = overrides.fromContactId
        if (overrides?.purpose) target.purpose = overrides.purpose
        if (overrides?.projectSite && overrides.projectSite !== "_none") target.projectSite = overrides.projectSite
        if (overrides?.description) target.description = overrides.description
        if (overrides?.received !== undefined) target.received = overrides.received
      }
      saveCreditConfirmations()
    } else {
      const target = mockDebitConfirmations.find((x) => x.id === c.id)
      if (target) {
        target.status = "Confirmed"
        if (overrides?.fromName) target.to = overrides.fromName
        if (overrides?.fromContactId) target.toContactId = overrides.fromContactId
        if (overrides?.purpose) target.purpose = overrides.purpose
        if (overrides?.projectSite && overrides.projectSite !== "_none") target.projectSite = overrides.projectSite
        if (overrides?.description) target.description = overrides.description
        if (overrides?.received !== undefined) target.received = overrides.received
      }
      saveDebitConfirmations()
    }
  }

  function handleBulkConfirm(overrides: ConfirmOverrides) {
    const targets = filtered.filter((r) => selected.has(r.id))
    let count = 0
    targets.forEach((row) => {
      if (row.status === "Unconfirmed") {
        performConfirm(row, overrides)
        count++
      }
    })
    setAllRows(getRows())
    setSelected(new Set())
    toast.success(t("banking.confirmation.toastRowsConfirmed", { count }))
  }

  function handleAllUndo() {
    const targets = filtered.filter((r) => selected.has(r.id))
    let count = 0
    targets.forEach((row) => {
      if (row.status === "Confirmed") {
        if (kind === "credit") {
          const target = mockCreditConfirmations.find((x) => x.id === row.id)
          if (target) target.status = "Unconfirmed"
          saveCreditConfirmations()
        } else {
          const target = mockDebitConfirmations.find((x) => x.id === row.id)
          if (target) target.status = "Unconfirmed"
          saveDebitConfirmations()
        }
        count++
      }
    })
    setAllRows(getRows())
    setSelected(new Set())
    toast.success(t("banking.confirmation.toastRowsUndone", { count }))
  }

  const title = kind === "credit" ? t("banking.confirmation.titleCredit") : t("banking.confirmation.titleDebit")
  const amountColLabel = kind === "credit" ? t("banking.confirmation.colCredit") : t("banking.confirmation.colDebit")
  const counterpartyLabel = kind === "credit" ? t("banking.confirmation.colFrom") : t("banking.confirmation.colTo")

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={title}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button
              variant="ghost"
              size="icon"
              title={t("banking.confirmation.excel")}
              className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10"
              onClick={() => {
                if (filtered.length === 0) { toast.error(t("banking.confirmation.noTransactionsToExport")); return }
                const to = new Date()
                const from = new Date(to)
                from.setFullYear(from.getFullYear() - 1)
                const fileBase = kind === "debit" ? `Debit Confirmation (${currency})` : title
                exportConfirmationToExcel(
                  filtered as (CreditConfirmation | DebitConfirmation)[],
                  `${fileBase}_${formatDate(new Date(), "ddMMyyyy")}.xlsx`,
                  kind,
                  currency,
                  { from, to }
                )
              }}
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1" disabled={selected.size === 0}>
                  <Check className="h-4 w-4" /> {t("banking.confirmation.allConfirmUndo")} <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setBulkPurposeOpen(true)}>
                  {kind === "credit" ? t("banking.confirmation.bulkCreditConfirmation") : t("banking.confirmation.bulkDebitConfirmation")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleAllUndo}>{t("banking.confirmation.allUndo")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {/* KPI cards — shared KpiCard concept (mirrors the Invoice screen);
          flex (not grid) so the shared fixed card width/height rule holds */}
      <div className="flex flex-wrap gap-4 mb-4 shrink-0">
        {([
          { key: "all", label: kind === "credit" ? t("banking.confirmation.kpiAllCredits") : t("banking.confirmation.kpiAllDebits"), rows: kpiAll, variant: "info" },
          { key: "Unconfirmed", label: t("banking.confirmation.kpiUnconfirmed"), rows: kpiUnconfirmed, variant: "danger" },
          { key: "Confirmed", label: t("banking.confirmation.kpiConfirmed"), rows: kpiConfirmed, variant: "success" },
        ] as const).map(({ key, label, rows, variant }) => (
          <KpiCard
            key={key}
            label={label}
            count={rows.length}
            variant={variant}
            currency={currency}
            amount={fmt(sumOf(rows))}
            active={statusFilter === key}
            onClick={() => { setStatusFilter(key); setPage(1) }}
          />
        ))}
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-2 mb-3 shrink-0">
        <AdvancedDateRangePicker
          from={dateFrom}
          to={dateTo}
          onApply={(f, t) => { setDateFrom(f); setDateTo(t); setPage(1) }}
        />
        <Select value={bankFilter} onValueChange={(v) => { setBankFilter(v); setPage(1) }}>
          <SelectTrigger className="w-32"><SelectValue placeholder={t("banking.confirmation.allBanks")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("banking.confirmation.allBanks")}</SelectItem>
            {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={accountFilter} onValueChange={(v) => { setAccountFilter(v); setPage(1) }}>
          <SelectTrigger className="w-44"><SelectValue placeholder={t("banking.confirmation.allAccounts")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("banking.confirmation.allAccounts")}</SelectItem>
            {accounts.map((a) => <SelectItem key={a.id} value={a.accountNo}>{a.accountNo}</SelectItem>)}
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn("h-[30px]", (unconfirmedFirst || advanceSuspenseOnly || statusFilter !== "all") && "border-blue-500 text-blue-600")}
            >
              <FilterIcon className="h-4 w-4 mr-1" /> {t("banking.confirmation.filter")}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-2">
            {([
              { key: "all",          label: t("banking.confirmation.statusAll") },
              { key: "Confirmed",    label: t("banking.confirmation.statusConfirmed") },
              { key: "Unconfirmed",  label: t("banking.confirmation.statusUnconfirmed") },
            ] as const).map(({ key, label }) => (
              <label key={key} className="flex items-center gap-3 px-2 py-2 rounded hover:bg-gray-50 cursor-pointer">
                <Checkbox
                  checked={statusFilter === key}
                  onCheckedChange={() => { setStatusFilter(key); setPage(1) }}
                />
                <span className="text-sm">{label}</span>
              </label>
            ))}
            <div className="my-1 border-t" />
            <label className="flex items-center gap-3 px-2 py-2 rounded hover:bg-gray-50 cursor-pointer">
              <Checkbox
                checked={unconfirmedFirst}
                onCheckedChange={(v) => setUnconfirmedFirst(v === true)}
              />
              <span className="text-sm">{t("banking.confirmation.unconfirmedFirst")}</span>
            </label>
            <label className="flex items-center gap-3 px-2 py-2 rounded hover:bg-gray-50 cursor-pointer">
              <Checkbox
                checked={advanceSuspenseOnly}
                onCheckedChange={(v) => { setAdvanceSuspenseOnly(v === true); setPage(1) }}
              />
              <span className="text-sm">
                {kind === "credit" ? t("banking.confirmation.advanceSuspenseReceivedOnly") : t("banking.confirmation.advanceSuspensePaidOnly")}
              </span>
            </label>
          </PopoverContent>
        </Popover>
        <div className="ml-auto relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder={t("banking.confirmation.searchPlaceholder")}
            className="pl-7 w-56"
          />
        </div>
      </div>

      {/* Table — shared list-table concept (matches Account Inquiry) */}
      <div className="relative bg-white rounded-md border overflow-hidden flex flex-col min-h-0 flex-1">
        <div ref={scrollRef} className="overflow-auto flex-1 min-h-0" style={{ WebkitOverflowScrolling: "touch" }}>
          <table ref={tableRef} className="w-full caption-bottom text-sm" style={{ minWidth: "max-content" }}>
            <thead>
              <tr className="border-b">
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle bg-[#ecedef] w-10">
                  <Checkbox
                    checked={pageRows.length > 0 && selected.size === pageRows.length}
                    onCheckedChange={toggleSelectAll}
                  />
                </th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("date")}>{t("banking.confirmation.colDate")}<SortIcon k="date" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("time")}>{t("banking.confirmation.colTime")}<SortIcon k="time" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("accountNo")}>{t("banking.confirmation.colAccountNo")}<SortIcon k="accountNo" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-right align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("amount")}>{amountColLabel}<SortIcon k="amount" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("remarks")}>{t("banking.confirmation.colRemarks")}<SortIcon k="remarks" /></th>
                {/* ── Confirmation info separator ── */}
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-slate-100 border-l-2 border-gray-300 cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("purpose")}>{t("banking.confirmation.colPurpose")}<SortIcon k="purpose" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-slate-100 cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("description")}>{t("banking.confirmation.colDescription")}<SortIcon k="description" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-slate-100 cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("_counterparty")}>{counterpartyLabel}<SortIcon k="_counterparty" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-slate-100 cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("reference")}>{t("banking.confirmation.colReference")}<SortIcon k="reference" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle bg-slate-100 w-28"></th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {pageRows.length === 0 ? (
                <tr><td colSpan={11} className="text-center text-gray-400"><div className="flex items-center justify-center h-[350px]"><div className="leading-relaxed">{t("banking.confirmation.emptyTitle")}<br /><span>{t("banking.confirmation.emptyHint")}</span></div></div></td></tr>
              ) : pageRows.map((r) => {
                const sel = selected.has(r.id)
                const pending = r.status === "Unconfirmed" && !sel
                return (
                  <tr key={r.id} className={cn("border-b border-gray-100", sel && "bg-[#EBF7FF]")}>
                    <td className="px-2 py-3 align-middle"><Checkbox checked={sel} onCheckedChange={() => toggleSelect(r.id)} /></td>
                    <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-gray-700">{r.date}</td>
                    <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-gray-600">{r.time}</td>
                    <td className="px-2 py-3 align-middle text-xs whitespace-nowrap font-mono text-gray-700">{r.accountNo}</td>
                    <td className={cn("px-2 py-3 align-middle text-xs text-right font-medium font-mono", r.status === "Unconfirmed" ? "text-emerald-600" : "text-gray-700")}>
                      {currency === "USD" ? r._amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : r._amount.toLocaleString()}
                    </td>
                    <td className="px-2 py-3 align-middle text-xs text-gray-500 max-w-[140px] truncate" title={r.remarks}>{r.remarks || ""}</td>
                    <td className={cn("px-2 py-3 align-middle text-xs text-gray-600 border-l-2 border-gray-300 whitespace-nowrap", pending && "bg-yellow-50")}>
                      {r.status === "Confirmed" ? (r.purpose || "") : ""}
                    </td>
                    <td className={cn("px-2 py-3 align-middle text-xs text-gray-500 max-w-[160px] truncate", pending && "bg-yellow-50")} title={r.status === "Confirmed" ? r.description : ""}>
                      {r.status === "Confirmed" ? (r.description || "") : ""}
                    </td>
                    <td className={cn("px-2 py-3 align-middle text-xs text-gray-700 whitespace-nowrap", pending && "bg-yellow-50")}>
                      {r.status === "Confirmed" ? (r._counterparty || "") : ""}
                    </td>
                    <td className={cn("px-2 py-3 align-middle text-xs max-w-[140px]", pending && "bg-yellow-50")}>
                      {r.status === "Confirmed" ? (() => {
                        const refDoc = getRefDoc(r)
                        if (!refDoc) return <span className="text-gray-500 truncate block" title={r.reference}>{r.reference || ""}</span>
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (refDoc.type === "invoice" && refDoc.doc) setPreviewInvoice(refDoc.doc)
                              else if (refDoc.type === "bill" && refDoc.doc) setPreviewBill(refDoc.doc)
                            }}
                            className={cn(
                              "flex items-center gap-1 text-xs truncate max-w-full",
                              refDoc.doc ? "text-blue-600 hover:underline cursor-pointer" : "text-gray-500 cursor-default"
                            )}
                            title={refDoc.ref}
                          >
                            <FileText className="h-3 w-3 shrink-0" />
                            <span className="truncate">{refDoc.ref}</span>
                          </button>
                        )
                      })() : ""}
                    </td>
                    <td className={cn("px-2 py-3 align-middle text-right", pending && "bg-yellow-50")}>
                      {r.status === "Confirmed" ? (
                        <span className="inline-flex items-center gap-1 text-green-600 text-xs">
                          <span className="w-6 h-6 flex items-center justify-center rounded border border-gray-200 bg-white">
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6.5L5 9.5L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          </span>
                          <span className="w-6 h-6 flex items-center justify-center rounded-full bg-green-500 text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        </span>
                      ) : kind === "credit" ? (
                        <ConfirmPurposeFlow
                          creditAmount={r._amount}
                          currency={currency}
                          accountNo={r.accountNo}
                          date={r.date}
                          remarks={(r as CreditConfirmation).remarks}
                          onConfirm={(overrides) => {
                            performConfirm(r, overrides)
                            setAllRows(getRows())
                            toast.success(t("banking.confirmation.toastCreditConfirmed", { amount: fmt(r._amount) }))
                          }}
                        />
                      ) : (
                        <DebitConfirmPurposeFlow
                          debitAmount={r._amount}
                          currency={currency}
                          accountNo={r.accountNo}
                          date={r.date}
                          remarks={(r as DebitConfirmation).remarks}
                          onConfirm={(overrides) => {
                            performConfirm(r, overrides)
                            setAllRows(getRows())
                            toast.success(t("banking.confirmation.toastDebitConfirmed", { amount: fmt(r._amount) }))
                          }}
                        />
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            {/* Spacer pushes the sticky total row to the bottom of the scroll area */}
            <tbody aria-hidden="true">
              <tr ref={spacerRef} style={{ height: 0 }}>
                <td colSpan={11} style={{ padding: 0, border: "none" }} />
              </tr>
            </tbody>
            {/* Sticky in-table total row */}
            <tfoot style={{ position: "sticky", bottom: 0, zIndex: 10 }}>
              <tr className="border-t border-gray-200">
                <td colSpan={4} className="py-3 px-2 text-sm whitespace-nowrap" style={{ backgroundColor: "#f9fafb" }}>
                  <span className="font-medium text-gray-500">{t("banking.confirmation.total", { currency })}</span>
                  {" "}
                  <span className="text-gray-500">{filtered.length} {t("common.transactions")}</span>
                </td>
                <td className="py-3 px-2 text-sm text-right whitespace-nowrap font-semibold text-gray-900 font-mono" style={{ backgroundColor: "#f9fafb" }}>
                  {fmt(sumOf(filtered))}
                </td>
                <td colSpan={6} className="py-3 px-2" style={{ backgroundColor: "#f9fafb" }} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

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

      {/* Invoice detail */}
      {previewInvoice && (
        <InvoiceDetailModal
          open={!!previewInvoice}
          onOpenChange={(v) => { if (!v) setPreviewInvoice(null) }}
          invoice={previewInvoice}
          onDelete={() => {}}
          readOnly
        />
      )}

      {/* Bill detail */}
      {previewBill && (
        <BillDetailModal
          open={!!previewBill}
          onOpenChange={(v) => { if (!v) setPreviewBill(null) }}
          bill={previewBill}
          previewOnly
        />
      )}

      {kind === "credit" ? (
        <BulkConfirmPurposeFlow
          open={bulkPurposeOpen}
          onOpenChange={setBulkPurposeOpen}
          currency={currency}
          onConfirm={handleBulkConfirm}
        />
      ) : (
        <BulkDebitConfirmPurposeFlow
          open={bulkPurposeOpen}
          onOpenChange={setBulkPurposeOpen}
          currency={currency}
          onConfirm={handleBulkConfirm}
        />
      )}
    </div>
  )
}
