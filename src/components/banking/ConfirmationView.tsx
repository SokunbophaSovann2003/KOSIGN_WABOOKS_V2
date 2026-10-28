"use client"

import { useCallback, useMemo, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"


import { Download, Printer, Check, ChevronsUpDown, ArrowUp, ArrowDown, Search, FilterIcon, ChevronDown, FileText } from "lucide-react"
import { cn, parseDDMMYYYYMs } from "@/lib/utils"
import { toast } from "sonner"
import {
  mockCreditConfirmations, saveCreditConfirmations, type CreditConfirmation,
  mockDebitConfirmations, saveDebitConfirmations, type DebitConfirmation,
} from "@/lib/mockData/creditConfirmations.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { exportConfirmationToExcel } from "@/lib/export-excel"
import { format as formatDate } from "date-fns"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import type { Invoice } from "@/types/invoice.types"
import type { Bill } from "@/types/bill.types"
import { InvoiceDetailModal } from "@/components/sales/InvoiceDetailModal"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { ConfirmPurposeFlow, BulkConfirmPurposeFlow, type ConfirmOverrides } from "@/components/banking/CreditConfirmPurposeDialogs"
import { DebitConfirmPurposeFlow, BulkDebitConfirmPurposeFlow } from "@/components/banking/DebitConfirmPurposeDialogs"

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type Kind = "credit" | "debit"
type Row = (CreditConfirmation | DebitConfirmation) & { _amount: number; _received: number; _counterparty: string }

interface Props {
  kind: Kind
  currency: "USD" | "KHR"
}

export function ConfirmationView({ kind, currency }: Props) {
  const accounts = currency === "USD" ? mockUSDAccounts : mockKHRAccounts
  const banks = useMemo(() => Array.from(new Set(accounts.map((a) => a.bank))).sort(), [accounts])

  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined)
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined)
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

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize)

  const sumOf = (rows: Row[]) => rows.reduce((s, r) => s + r._amount, 0)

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
    toast.success(`${count} row(s) confirmed`)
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
    toast.success(`${count} row(s) undone`)
  }

  const title = kind === "credit" ? "Credit Confirmation" : "Debit Confirmation"
  const amountColLabel = kind === "credit" ? "Credit" : "Debit"
  const counterpartyLabel = kind === "credit" ? "From" : "To"

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <PageHeader title={title} />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            if (filtered.length === 0) { toast.error("No transactions to export"); return }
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
          }}><Download className="h-4 w-4 mr-1" /> Excel</Button>
          <Button variant="outline" size="sm"><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1" disabled={selected.size === 0}>
                <Check className="h-4 w-4" /> All Confirm/Undo <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setBulkPurposeOpen(true)}>
                {kind === "credit" ? "Bulk Credit Confirmation" : "Bulk Debit Confirmation"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleAllUndo}>All Undo</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        {([
          { key: "all", label: kind === "credit" ? "ALL CREDITS" : "ALL DEBITS", rows: kpiAll, color: "blue" },
          { key: "Unconfirmed", label: "UNCONFIRMED", rows: kpiUnconfirmed, color: "red" },
          { key: "Confirmed", label: "CONFIRMED", rows: kpiConfirmed, color: "green" },
        ] as const).map(({ key, label, rows, color }) => {
          const isActive = statusFilter === key
          const colorMap = {
            blue: { text: "text-blue-700", badge: "bg-blue-100 text-blue-700", border: "border-blue-400 bg-blue-50" },
            red:  { text: "text-red-600",  badge: "bg-red-100 text-red-600",   border: "border-red-300 bg-white" },
            green:{ text: "text-green-700",badge: "bg-green-100 text-green-700",border: "border-green-300 bg-white" },
          }
          const c = colorMap[color]
          return (
            <button
              key={key}
              type="button"
              onClick={() => { setStatusFilter(key); setPage(1) }}
              className={cn(
                "text-left rounded-xl border-2 px-5 py-4 transition-colors",
                isActive ? c.border : "border-gray-200 bg-white hover:border-gray-300"
              )}
            >
              <div className="flex items-center gap-2 mb-3">
                <span className={cn("text-sm font-bold tracking-wide", isActive ? c.text : "text-gray-500")}>{label}</span>
                <span className={cn("text-xs font-semibold px-1.5 py-0.5 rounded-full min-w-[20px] text-center", isActive ? c.badge : "bg-gray-100 text-gray-500")}>
                  {rows.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">{currency}</span>
                <span className="text-lg font-bold text-gray-900">{fmt(sumOf(rows))}</span>
              </div>
            </button>
          )
        })}
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <AdvancedDateRangePicker
          from={dateFrom}
          to={dateTo}
          onApply={(f, t) => { setDateFrom(f); setDateTo(t); setPage(1) }}
        />
        <Select value={bankFilter} onValueChange={(v) => { setBankFilter(v); setPage(1) }}>
          <SelectTrigger className="w-32"><SelectValue placeholder="All Banks" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Banks</SelectItem>
            {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={accountFilter} onValueChange={(v) => { setAccountFilter(v); setPage(1) }}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All Accounts" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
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
              <FilterIcon className="h-4 w-4 mr-1" /> Filter
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-2">
            {([
              { key: "all",          label: "All" },
              { key: "Confirmed",    label: "Confirmed" },
              { key: "Unconfirmed",  label: "Unconfirmed" },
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
              <span className="text-sm">Unconfirmed first</span>
            </label>
            <label className="flex items-center gap-3 px-2 py-2 rounded hover:bg-gray-50 cursor-pointer">
              <Checkbox
                checked={advanceSuspenseOnly}
                onCheckedChange={(v) => { setAdvanceSuspenseOnly(v === true); setPage(1) }}
              />
              <span className="text-sm">
                {kind === "credit" ? "Advance/Suspense Received Only" : "Advance/Suspense Paid Only"}
              </span>
            </label>
          </PopoverContent>
        </Popover>
        <div className="ml-auto relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search"
            className="pl-7 w-56"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="w-10">
                <Checkbox
                  checked={pageRows.length > 0 && selected.size === pageRows.length}
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("date")}>Date<SortIcon k="date" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("time")}>Time<SortIcon k="time" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountNo")}>Account No.<SortIcon k="accountNo" /></TableHead>
              <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort("amount")}>{amountColLabel}<SortIcon k="amount" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("remarks")}>Remarks<SortIcon k="remarks" /></TableHead>
              {/* ── Confirmation info separator ── */}
              <TableHead className="cursor-pointer select-none border-l-2 border-gray-300 bg-slate-100" onClick={() => toggleSort("purpose")}>Purpose<SortIcon k="purpose" /></TableHead>
              <TableHead className="cursor-pointer select-none bg-slate-100" onClick={() => toggleSort("description")}>Description<SortIcon k="description" /></TableHead>
              <TableHead className="cursor-pointer select-none bg-slate-100" onClick={() => toggleSort("_counterparty")}>{counterpartyLabel}<SortIcon k="_counterparty" /></TableHead>
              <TableHead className="cursor-pointer select-none bg-slate-100" onClick={() => toggleSort("reference")}>Reference<SortIcon k="reference" /></TableHead>
              <TableHead className="w-28 bg-slate-100"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow><TableCell colSpan={10} className="text-center text-gray-400 py-12">No transactions found.</TableCell></TableRow>
            ) : pageRows.map((r) => (
              <TableRow
                key={r.id}
                className={cn(
                  selected.has(r.id) && "bg-blue-50",
                )}
              >
                <TableCell><Checkbox checked={selected.has(r.id)} onCheckedChange={() => toggleSelect(r.id)} /></TableCell>
                <TableCell className="text-sm">{r.date}</TableCell>
                <TableCell className="text-sm text-gray-600">{r.time}</TableCell>
                <TableCell className="text-sm font-mono">{r.accountNo}</TableCell>
                <TableCell className={cn("text-sm text-right font-medium", r.status === "Unconfirmed" ? "text-emerald-600" : "text-gray-700")}>
                  {currency === "USD" ? r._amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : r._amount.toLocaleString()}
                </TableCell>
                <TableCell className="text-sm text-gray-500 max-w-[140px] truncate" title={r.remarks}>{r.remarks || ""}</TableCell>
                <TableCell className={cn("text-sm text-gray-600 border-l-2 border-gray-300", r.status === "Unconfirmed" && !selected.has(r.id) && "bg-yellow-50")}>
                  {r.status === "Confirmed" ? (r.purpose || "") : ""}
                </TableCell>
                <TableCell className={cn("text-sm text-gray-500 max-w-[160px] truncate", r.status === "Unconfirmed" && !selected.has(r.id) && "bg-yellow-50")} title={r.status === "Confirmed" ? r.description : ""}>
                  {r.status === "Confirmed" ? (r.description || "") : ""}
                </TableCell>
                <TableCell className={cn("text-sm text-gray-700", r.status === "Unconfirmed" && !selected.has(r.id) && "bg-yellow-50")}>
                  {r.status === "Confirmed" ? (r._counterparty || "") : ""}
                </TableCell>
                <TableCell className={cn("text-sm max-w-[140px]", r.status === "Unconfirmed" && !selected.has(r.id) && "bg-yellow-50")}>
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
                          "flex items-center gap-1 text-sm truncate max-w-full",
                          refDoc.doc ? "text-blue-600 hover:underline cursor-pointer" : "text-gray-500 cursor-default"
                        )}
                        title={refDoc.ref}
                      >
                        <FileText className="h-3 w-3 shrink-0" />
                        <span className="truncate">{refDoc.ref}</span>
                      </button>
                    )
                  })() : ""}
                </TableCell>
                <TableCell className={cn("text-right", r.status === "Unconfirmed" && !selected.has(r.id) && "bg-yellow-50")}>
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
                        toast.success(`Credit confirmed · Cash Book +${fmt(r._amount)}`)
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
                        toast.success(`Debit confirmed · Cash Book -${fmt(r._amount)}`)
                      }}
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Footer totals */}
      <div className="bg-gray-50 border-x border-b rounded-b-lg px-4 py-3">
        <div className="flex justify-between text-sm">
          <span className="font-medium text-gray-700">Total ({currency})</span>
          <span className="text-gray-600">{filtered.length} Transaction(s)</span>
          <span className="font-semibold">{fmt(sumOf(filtered))}</span>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center gap-2 mt-3 text-sm">
        <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(parseInt(v, 10)); setPage(1) }}>
          <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
          <SelectContent>
            {[10, 15, 25, 50].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page === 1} onClick={() => setPage(1)}>«</Button>
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page === 1} onClick={() => setPage(page - 1)}>‹</Button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((n) => (
            <Button
              key={n}
              variant={page === n ? "default" : "outline"}
              size="icon"
              className="h-[30px] w-7 text-xs"
              onClick={() => setPage(n)}
            >{n}</Button>
          ))}
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>›</Button>
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</Button>
        </div>
      </div>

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
