"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Download, Printer, RefreshCw, ArrowUp, ArrowDown, ChevronsUpDown, AlarmClock } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { exportAccountInquiryToExcel } from "@/lib/export-excel"
import { format } from "date-fns"

type SortKey = "bank" | "accountNo" | "accountType" | "accountNickname" | "balance" | "availableBalance" | "lastUpdate" | "syncResult"

interface Props {
  currency: "USD" | "KHR"
}

function parseSyncDays(s: string): number {
  // Approximate "X days ago" / "X+ days ago" / "X+ months ago" → days. Manual rows give Infinity.
  if (!s || s.toLowerCase().includes("manual")) return Infinity
  const m = s.match(/(\d+)\+?\s*(day|month|year)/i)
  if (!m) return 0
  const n = parseInt(m[1], 10)
  if (m[2].toLowerCase().startsWith("month")) return n * 30
  if (m[2].toLowerCase().startsWith("year")) return n * 365
  return n
}

export function AccountInquiryView({ currency }: Props) {
  const [tick, setTick] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const router = useRouter()
  const accountsAll = currency === "USD" ? mockUSDAccounts : mockKHRAccounts

  const [bankFilter, setBankFilter] = useState("all")
  const [sortKey, setSortKey] = useState<SortKey>("bank")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)

  const banks = useMemo(() => Array.from(new Set(accountsAll.map((a) => a.bank))).sort(), [accountsAll])

  const filtered = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    tick
    let rows = accountsAll.filter((a) => a.isActive)
    if (bankFilter !== "all") rows = rows.filter((a) => a.bank === bankFilter)
    rows = [...rows].sort((a, b) => {
      let av: string | number = ""
      let bv: string | number = ""
      if (sortKey === "balance") { av = a.balance; bv = b.balance }
      else if (sortKey === "availableBalance") { av = a.availableBalance; bv = b.availableBalance }
      else if (sortKey === "lastUpdate") { av = parseSyncDays(a.lastUpdate || ""); bv = parseSyncDays(b.lastUpdate || "") }
      else { av = (a[sortKey] as string) || ""; bv = (b[sortKey] as string) || "" }
      if (av < bv) return sortDir === "asc" ? -1 : 1
      if (av > bv) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return rows
  }, [accountsAll, bankFilter, sortKey, sortDir, tick])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize)

  const totalBalance = filtered.reduce((s, a) => s + a.balance, 0)
  const totalAvailable = filtered.reduce((s, a) => s + a.availableBalance, 0)
  const sym = currency === "USD" ? "$" : "R"
  const fmt = (v: number) =>
    currency === "USD"
      ? `${sym}${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      : `${sym}${v.toLocaleString()}`

  // Last sync across API accounts (max days ago)
  const lastSyncDays = useMemo(() => {
    const apiAccounts = accountsAll.filter((a) => a.inputType === "api")
    if (!apiAccounts.length) return null
    return Math.max(...apiAccounts.map((a) => parseSyncDays(a.lastUpdate || "")))
  }, [accountsAll])

  const lastSyncLabel = useMemo(() => {
    if (lastSyncDays === null) return null
    if (!Number.isFinite(lastSyncDays)) return null
    if (lastSyncDays >= 30) return `${Math.floor(lastSyncDays / 30)}+ months ago`
    if (lastSyncDays >= 3) return `${lastSyncDays}+ days ago`
    return `${lastSyncDays} day${lastSyncDays === 1 ? "" : "s"} ago`
  }, [lastSyncDays])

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

  function handleUpdate() {
    const account = accountsAll.find((a) => a.id === selectedId)
    if (!account) return
    if (account.inputType === "manual") {
      toast.error("Manual accounts cannot be synced via API")
      return
    }
    account.lastUpdate = "0 days ago"
    account.syncResult = "Complete"
    setTick((n) => n + 1)
    toast.success(`${account.accountNickname} synced successfully`)
  }

  function openInquiryDetail(bank: string, accountNo?: string) {
    const route = currency === "USD" ? "/banking/usd/transaction-history" : "/banking/khr/transaction-history"
    const params = new URLSearchParams({ bank })
    if (accountNo) params.set("accountNo", accountNo)
    router.push(`${route}?${params.toString()}`)
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <PageHeader title="Account Inquiry" />
        <div className="flex items-center gap-2">
          {lastSyncLabel && (
            <span className="inline-flex items-center text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded mr-2">
              <AlarmClock className="h-3.5 w-3.5 mr-1" /> {lastSyncLabel}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => {
            if (filtered.length === 0) { toast.error("No accounts to export"); return }
            exportAccountInquiryToExcel(filtered, `Account Inquiry_${format(new Date(), "ddMMyyyy")}.xlsx`, currency)
          }}><Download className="h-4 w-4 mr-1" /> Excel</Button>
          <Button variant="outline" size="sm"><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Button variant="outline" size="sm" disabled={!selectedId} onClick={handleUpdate}
                    className={!selectedId ? "pointer-events-none" : ""}>
                    <RefreshCw className="h-4 w-4 mr-1" /> Update
                  </Button>
                </span>
              </TooltipTrigger>
              {!selectedId && (
                <TooltipContent side="bottom" className="max-w-[260px] text-center">
                  <p>Please select an account(s) from the bottom of Account list to use Real-Time Online Inquiry.</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <Select value={bankFilter} onValueChange={setBankFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Banks" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Banks</SelectItem>
            {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("bank")}>Bank<SortIcon k="bank" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountNo")}>Account No.<SortIcon k="accountNo" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountType")}>Account Type<SortIcon k="accountType" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountNickname")}>Account Nickname<SortIcon k="accountNickname" /></TableHead>
              <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort("balance")}>Balance<SortIcon k="balance" /></TableHead>
              <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort("availableBalance")}>Available Balance<SortIcon k="availableBalance" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("lastUpdate")}>Last Update<SortIcon k="lastUpdate" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("syncResult")}>Results<SortIcon k="syncResult" /></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center text-gray-400 py-12">No accounts found.</TableCell></TableRow>
            ) : pageRows.map((a) => {
              const isManual = a.inputType === "manual"
              const isSelected = selectedId === a.id
              const linkCls = isManual ? "text-emerald-600 cursor-pointer hover:underline" : "text-gray-700 cursor-pointer hover:underline"
              return (
                <TableRow
                  key={a.id}
                  className={cn(isSelected ? "bg-blue-50 hover:bg-blue-100" : "hover:bg-gray-50")}
                >
                  <TableCell className="w-10" onClick={(e) => e.stopPropagation()}>
                    {isManual ? (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex">
                              <Checkbox disabled className="opacity-40 cursor-not-allowed" />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="right">
                            <p>Manual Account is not able to use Real-time Online Inquiry.</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : (
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => setSelectedId(isSelected ? null : a.id)}
                        className="data-[state=checked]:bg-[#0069B9] data-[state=checked]:border-[#0069B9]"
                      />
                    )}
                  </TableCell>
                  <TableCell className={cn("text-sm font-medium", linkCls)} onClick={() => openInquiryDetail(a.bank)}>{a.bank}</TableCell>
                  <TableCell className={cn("text-sm font-mono", linkCls)} onClick={(e) => { e.stopPropagation(); openInquiryDetail(a.bank, a.accountNo) }}>{a.accountNo}</TableCell>
                  <TableCell className={cn("text-sm", linkCls)} onClick={(e) => { e.stopPropagation(); openInquiryDetail(a.bank, a.accountNo) }}>{a.accountType}</TableCell>
                  <TableCell className={cn("text-sm", linkCls)} onClick={(e) => { e.stopPropagation(); openInquiryDetail(a.bank, a.accountNo) }}>{a.accountNickname}</TableCell>
                  <TableCell className="text-sm text-right font-medium">{fmt(a.balance)}</TableCell>
                  <TableCell className="text-sm text-right">{fmt(a.availableBalance)}</TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {isManual ? (
                      <span className="text-gray-400">via Manual Input</span>
                    ) : a.lastUpdate ? (
                      <span className="inline-flex items-center">
                        {parseSyncDays(a.lastUpdate) >= 3 && <AlarmClock className="h-3.5 w-3.5 mr-1 text-orange-500" />}
                        {a.lastUpdate}
                      </span>
                    ) : "—"}
                  </TableCell>
                  <TableCell>
                    {a.syncResult === "Complete" ? <Badge variant="outline" className="text-xs bg-green-50 text-green-700">Complete</Badge>
                      : a.syncResult === "Error" ? <Badge variant="outline" className="text-xs bg-red-50 text-red-700">Error</Badge>
                      : <span className="text-xs text-gray-400">—</span>}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Footer totals */}
      <div className="bg-gray-50 border-t border-l border-r border-b rounded-b-lg px-4 py-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Total({currency}) · {filtered.length} account(s)</span>
          <span className="font-medium">{fmt(totalBalance)} &nbsp;&nbsp; Available: {fmt(totalAvailable)}</span>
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

    </div>
  )
}
