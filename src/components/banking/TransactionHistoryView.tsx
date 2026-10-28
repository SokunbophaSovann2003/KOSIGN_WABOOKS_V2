"use client"

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Download, Printer, Plus, ArrowUp, ArrowDown, ChevronsUpDown, Search } from "lucide-react"
import { mockBankTransactions, saveBankTransactions, type BankTransaction } from "@/lib/mockData/bankTransactions.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { ManualTransactionDialog } from "./ManualTransactionDialog"
import { TransactionDetailsDialog } from "./TransactionDetailsDialog"
import { cn, parseDDMMYYYYMs } from "@/lib/utils"
import { toast } from "sonner"
import { exportTransactionHistoryToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import {
  ViewSetting,
  ViewColumn,
  loadViewColumns,
  saveViewColumns,
} from "@/components/ui/view-setting"

type SortKey =
  | "date" | "time" | "bank" | "accountNo" | "accountType" | "accountNickname"
  | "refNo" | "deposit" | "withdrawal" | "balance" | "remarks" | "memo"
type TypeFilter = "all" | "deposit" | "withdrawal"

const DEFAULT_COLUMNS: ViewColumn[] = [
  { id: "date",            label: "Date",             visible: true },
  { id: "time",            label: "Time",             visible: true },
  { id: "bank",            label: "Bank",             visible: true },
  { id: "accountNo",       label: "Account No.",      visible: true },
  { id: "accountType",     label: "Account Type",     visible: true },
  { id: "accountNickname", label: "Account Nickname", visible: true },
  { id: "refNo",           label: "Ref No.",          visible: true },
  { id: "deposit",         label: "Deposit",          visible: true },
  { id: "withdrawal",      label: "Withdrawal",       visible: true },
  { id: "balance",         label: "Balance",          visible: true },
  { id: "remarks",         label: "Remarks",          visible: true },
  { id: "memo",            label: "Memo",             visible: true },
]

const STORAGE_KEY = "wabooks-transaction-history-columns"

interface Props {
  currency: "USD" | "KHR"
}


export function TransactionHistoryView({ currency }: Props) {
  const accounts = currency === "USD" ? mockUSDAccounts : mockKHRAccounts
  const banks = useMemo(() => Array.from(new Set(accounts.map((a) => a.bank))).sort(), [accounts])

  const searchParams = useSearchParams()

  const [columns, setColumns] = useState<ViewColumn[]>(DEFAULT_COLUMNS)

  useEffect(() => {
    setColumns(loadViewColumns(STORAGE_KEY, DEFAULT_COLUMNS))
  }, [])

  const [tick, setTick] = useState(0)
  const [manualOpen, setManualOpen] = useState(false)
  const [editing, setEditing] = useState<BankTransaction | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailTxn, setDetailTxn] = useState<BankTransaction | null>(null)

  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [bankFilter, setBankFilter] = useState<string>(() => searchParams.get("bank") ?? "all")
  const [accountFilter, setAccountFilter] = useState<string>(() => searchParams.get("accountNo") ?? "all")
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
  const [search, setSearch] = useState("")
  const [memoOpenId, setMemoOpenId] = useState<string | null>(null)
  const [memoDraft, setMemoDraft] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("date")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)

  const filtered = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    tick
    let rows = mockBankTransactions.filter((t) => t.currency === currency)
    if (dateFrom) {
      const f = parseDDMMYYYYMs(dateFrom)
      if (f) rows = rows.filter((t) => parseDDMMYYYYMs(t.date) >= f)
    }
    if (dateTo) {
      const f = parseDDMMYYYYMs(dateTo)
      if (f) rows = rows.filter((t) => parseDDMMYYYYMs(t.date) <= f)
    }
    if (bankFilter !== "all") rows = rows.filter((t) => t.bank === bankFilter)
    if (accountFilter !== "all") rows = rows.filter((t) => t.accountNo === accountFilter)
    if (typeFilter === "deposit") rows = rows.filter((t) => t.deposit > 0)
    if (typeFilter === "withdrawal") rows = rows.filter((t) => t.withdrawal > 0)
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      rows = rows.filter((t) =>
        t.bank.toLowerCase().includes(q) ||
        t.accountNo.toLowerCase().includes(q) ||
        t.accountNickname.toLowerCase().includes(q) ||
        t.remarks.toLowerCase().includes(q)
      )
    }
    rows = [...rows].sort((a, b) => {
      let av: string | number = ""
      let bv: string | number = ""
      if (sortKey === "date") { av = parseDDMMYYYYMs(a.date); bv = parseDDMMYYYYMs(b.date) }
      else if (sortKey === "deposit") { av = a.deposit; bv = b.deposit }
      else if (sortKey === "withdrawal") { av = a.withdrawal; bv = b.withdrawal }
      else if (sortKey === "balance") { av = a.balance; bv = b.balance }
      else { av = ((a as unknown as Record<string, unknown>)[sortKey] || "").toString(); bv = ((b as unknown as Record<string, unknown>)[sortKey] || "").toString() }
      if (av < bv) return sortDir === "asc" ? -1 : 1
      if (av > bv) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return rows
  }, [currency, tick, dateFrom, dateTo, bankFilter, accountFilter, typeFilter, search, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page, pageSize])

  const totalDeposit = filtered.reduce((s, t) => s + t.deposit, 0)
  const totalWithdrawal = filtered.reduce((s, t) => s + t.withdrawal, 0)
  const sym = currency === "USD" ? "$" : "R"
  const fmt = (v: number) =>
    currency === "USD"
      ? `${sym}${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      : `${sym}${v.toLocaleString()}`
  const fmtNum = (v: number) =>
    currency === "USD"
      ? v.toLocaleString(undefined, { minimumFractionDigits: 2 })
      : v.toLocaleString()

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronsUpDown className="inline h-3 w-3 ml-1 text-gray-400" />
    return sortDir === "asc"
      ? <ArrowUp className="inline h-3 w-3 ml-1" />
      : <ArrowDown className="inline h-3 w-3 ml-1" />
  }

  function colVisible(id: string) {
    return columns.find((c) => c.id === id)?.visible ?? false
  }

  const visibleCount = columns.filter((c) => c.visible).length

  function openRow(t: BankTransaction) {
    if (t.inputType !== "manual") return
    setDetailTxn(t)
    setDetailOpen(true)
  }

  function openMemo(t: BankTransaction) {
    setMemoOpenId(t.id)
    setMemoDraft(t.memo || "")
  }

  function saveMemo(id: string) {
    const target = mockBankTransactions.find((t) => t.id === id)
    if (target) target.memo = memoDraft
    saveBankTransactions()
    setMemoOpenId(null)
    setTick((n) => n + 1)
    toast.success("Memo saved")
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <PageHeader title="Transaction History" />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            if (filtered.length === 0) { toast.error("No transactions to export"); return }
            const parseFilter = (s: string): Date | undefined => {
              const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/)
              return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : undefined
            }
            const to = parseFilter(dateTo) ?? new Date()
            const from = parseFilter(dateFrom) ?? (() => { const d = new Date(to); d.setFullYear(d.getFullYear() - 1); return d })()
            exportTransactionHistoryToExcel(filtered, `Transaction History_${format(new Date(), "ddMMyyyy")}.xlsx`, currency, { from, to })
          }}><Download className="h-4 w-4 mr-1" /> Excel</Button>
          <Button variant="outline" size="sm"><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <ViewSetting
            columns={columns}
            storageKey={STORAGE_KEY}
            defaultColumns={DEFAULT_COLUMNS}
            onApply={(cols) => {
              saveViewColumns(STORAGE_KEY, cols)
              setColumns(cols)
            }}
          />
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => { setEditing(null); setManualOpen(true) }}>
            <Plus className="h-4 w-4 mr-1" /> Add transactions
          </Button>
        </div>
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-1">
          <Input
            type="date"
            value={dateFrom && /^\d{2}-\d{2}-\d{4}$/.test(dateFrom) ? dateFrom.split("-").reverse().join("-") : ""}
            onChange={(e) => {
              if (!e.target.value) { setDateFrom(""); return }
              const [y, m, d] = e.target.value.split("-")
              setDateFrom(`${d}-${m}-${y}`)
            }}
            className="w-40"
          />
          <span className="text-gray-400">~</span>
          <Input
            type="date"
            value={dateTo && /^\d{2}-\d{2}-\d{4}$/.test(dateTo) ? dateTo.split("-").reverse().join("-") : ""}
            onChange={(e) => {
              if (!e.target.value) { setDateTo(""); return }
              const [y, m, d] = e.target.value.split("-")
              setDateTo(`${d}-${m}-${y}`)
            }}
            className="w-40"
          />
        </div>
        <Select value={bankFilter} onValueChange={setBankFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="All Banks" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Banks</SelectItem>
            {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={accountFilter} onValueChange={setAccountFilter}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All Accounts" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
            {accounts.map((a) => <SelectItem key={a.id} value={a.accountNo}>{a.accountNo}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All transactions</SelectItem>
            <SelectItem value="deposit">Deposit</SelectItem>
            <SelectItem value="withdrawal">Withdrawal</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="pl-7 w-56"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {colVisible("date") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("date")}>Date<SortIcon k="date" /></TableHead>
              )}
              {colVisible("time") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("time")}>Time<SortIcon k="time" /></TableHead>
              )}
              {colVisible("bank") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("bank")}>Bank<SortIcon k="bank" /></TableHead>
              )}
              {colVisible("accountNo") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("accountNo")}>Account No.<SortIcon k="accountNo" /></TableHead>
              )}
              {colVisible("accountType") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("accountType")}>Account Type<SortIcon k="accountType" /></TableHead>
              )}
              {colVisible("accountNickname") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("accountNickname")}>Account Nickname<SortIcon k="accountNickname" /></TableHead>
              )}
              {colVisible("refNo") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("refNo")}>Ref No.<SortIcon k="refNo" /></TableHead>
              )}
              {colVisible("deposit") && (
                <TableHead className="cursor-pointer select-none text-right whitespace-nowrap" onClick={() => toggleSort("deposit")}>Deposit<SortIcon k="deposit" /></TableHead>
              )}
              {colVisible("withdrawal") && (
                <TableHead className="cursor-pointer select-none text-right whitespace-nowrap" onClick={() => toggleSort("withdrawal")}>Withdrawal<SortIcon k="withdrawal" /></TableHead>
              )}
              {colVisible("balance") && (
                <TableHead className="cursor-pointer select-none text-right whitespace-nowrap" onClick={() => toggleSort("balance")}>Balance<SortIcon k="balance" /></TableHead>
              )}
              {colVisible("remarks") && (
                <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("remarks")}>Remarks<SortIcon k="remarks" /></TableHead>
              )}
              {colVisible("memo") && (
                <TableHead className="whitespace-nowrap">Memo</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow><TableCell colSpan={visibleCount} className="text-center text-gray-400 py-12">No transactions found.</TableCell></TableRow>
            ) : pageRows.map((t) => {
              const isManual = t.inputType === "manual"
              const linkCls = isManual ? "text-emerald-600 cursor-pointer hover:underline" : "text-gray-700"
              return (
                <TableRow key={t.id} className={cn(isManual && "hover:bg-gray-50")}>
                  {colVisible("date") && (
                    <TableCell className={cn("text-sm whitespace-nowrap", linkCls)} onClick={() => openRow(t)}>{t.date}</TableCell>
                  )}
                  {colVisible("time") && (
                    <TableCell className="text-sm whitespace-nowrap text-gray-500">{t.time ?? "—"}</TableCell>
                  )}
                  {colVisible("bank") && (
                    <TableCell className={cn("text-sm font-medium whitespace-nowrap", linkCls)} onClick={() => openRow(t)}>{t.bank}</TableCell>
                  )}
                  {colVisible("accountNo") && (
                    <TableCell className={cn("text-sm font-mono whitespace-nowrap", linkCls)} onClick={() => openRow(t)}>{t.accountNo}</TableCell>
                  )}
                  {colVisible("accountType") && (
                    <TableCell className="text-sm whitespace-nowrap text-gray-600">{t.accountType}</TableCell>
                  )}
                  {colVisible("accountNickname") && (
                    <TableCell className={cn("text-sm whitespace-nowrap", linkCls)} onClick={() => openRow(t)}>{t.accountNickname}</TableCell>
                  )}
                  {colVisible("refNo") && (
                    <TableCell className="text-sm whitespace-nowrap text-gray-500">{t.refNo ?? "—"}</TableCell>
                  )}
                  {colVisible("deposit") && (
                    <TableCell className={cn("text-sm text-right", isManual && t.deposit > 0 && "text-emerald-600", !isManual && t.deposit > 0 && "text-gray-700")}>
                      {t.deposit > 0 ? fmtNum(t.deposit) : "0.00"}
                    </TableCell>
                  )}
                  {colVisible("withdrawal") && (
                    <TableCell className={cn("text-sm text-right", isManual && t.withdrawal > 0 && "text-emerald-600", !isManual && t.withdrawal > 0 && "text-gray-700")}>
                      {t.withdrawal > 0 ? fmtNum(t.withdrawal) : "0.00"}
                    </TableCell>
                  )}
                  {colVisible("balance") && (
                    <TableCell className="text-sm text-right">{t.balance ? fmtNum(t.balance) : "0.00"}</TableCell>
                  )}
                  {colVisible("remarks") && (
                    <TableCell className="text-sm text-gray-600 max-w-[260px] truncate" title={t.remarks}>{t.remarks || ""}</TableCell>
                  )}
                  {colVisible("memo") && (
                    <TableCell
                      className="text-sm text-gray-500 max-w-[180px] truncate cursor-pointer hover:text-gray-800"
                      title={t.memo || "Click to add memo"}
                      onClick={() => openMemo(t)}
                    >
                      {t.memo || <span className="text-gray-300">—</span>}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Footer totals */}
      <div className="bg-gray-50 border-t border-l border-r border-b rounded-b-lg px-4 py-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Total({currency}) · {filtered.length} transaction(s)</span>
          <span className="font-medium">{fmt(totalDeposit)} &nbsp;&nbsp; {fmt(totalWithdrawal)}</span>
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
          <span className="px-3 text-gray-600">{page} / {totalPages}</span>
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>›</Button>
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</Button>
        </div>
      </div>

      {/* Memo edit dialog */}
      {memoOpenId && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center" onClick={() => setMemoOpenId(null)}>
          <div className="bg-white rounded-lg shadow-lg p-4 w-[400px]" onClick={(e) => e.stopPropagation()}>
            <h4 className="font-medium mb-2">Memo</h4>
            <textarea
              className="w-full border rounded px-2 py-1 text-sm h-32"
              value={memoDraft}
              onChange={(e) => setMemoDraft(e.target.value)}
              placeholder="Add a memo for this transaction…"
            />
            <div className="flex justify-end gap-2 mt-3">
              <Button variant="outline" size="sm" onClick={() => setMemoOpenId(null)}>Cancel</Button>
              <Button size="sm" onClick={() => saveMemo(memoOpenId)} className="bg-[#0069B9] hover:bg-[#0057A0]">Save</Button>
            </div>
          </div>
        </div>
      )}

      <ManualTransactionDialog
        open={manualOpen}
        onOpenChange={(o) => { setManualOpen(o); if (!o) setEditing(null) }}
        currency={currency}
        editing={editing ?? undefined}
        onSaved={() => setTick((n) => n + 1)}
      />

      <TransactionDetailsDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        transaction={detailTxn}
        onEdit={() => {
          if (detailTxn) {
            setEditing(detailTxn)
            setManualOpen(true)
          }
        }}
        onDeleted={() => setTick((n) => n + 1)}
      />
    </div>
  )
}
