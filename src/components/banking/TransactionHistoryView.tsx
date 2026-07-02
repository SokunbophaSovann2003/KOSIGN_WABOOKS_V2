"use client"

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { FileSpreadsheet, Printer, Plus, ArrowUp, ArrowDown, ChevronsUpDown, Search } from "lucide-react"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { type ColumnDef } from "@tanstack/react-table"
import { mockBankTransactions, saveBankTransactions, type BankTransaction } from "@/lib/mockData/bankTransactions.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { ManualTransactionDialog } from "./ManualTransactionDialog"
import { TransactionDetailsDialog } from "./TransactionDetailsDialog"
import { cn, parseDDMMYYYYMs } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import { toast } from "@/lib/ui/app-toast"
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

const DEFAULT_COLUMN_IDS = [
  "date", "time", "bank", "accountNo", "accountType", "accountNickname",
  "refNo", "deposit", "withdrawal", "balance", "remarks", "memo",
] as const

const STORAGE_KEY = "wabooks-transaction-history-columns"

interface Props {
  currency: "USD" | "KHR"
}


export function TransactionHistoryView({ currency }: Props) {
  const { t, locale } = useTranslation()
  const accounts = currency === "USD" ? mockUSDAccounts : mockKHRAccounts
  const banks = useMemo(() => Array.from(new Set(accounts.map((a) => a.bank))).sort(), [accounts])

  const searchParams = useSearchParams()

  const colLabel = useMemo<Record<string, string>>(() => ({
    date: t("banking.transactionHistory.colDate"),
    time: t("banking.transactionHistory.colTime"),
    bank: t("banking.transactionHistory.colBank"),
    accountNo: t("banking.transactionHistory.colAccountNo"),
    accountType: t("banking.transactionHistory.colAccountType"),
    accountNickname: t("banking.transactionHistory.colAccountNickname"),
    refNo: t("banking.transactionHistory.colRefNo"),
    deposit: t("banking.transactionHistory.colDeposit"),
    withdrawal: t("banking.transactionHistory.colWithdrawal"),
    balance: t("banking.transactionHistory.colBalance"),
    remarks: t("banking.transactionHistory.colRemarks"),
    memo: t("banking.transactionHistory.colMemo"),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [locale])

  const DEFAULT_COLUMNS = useMemo<ViewColumn[]>(
    () => DEFAULT_COLUMN_IDS.map((id) => ({ id, label: colLabel[id], visible: true })),
    [colLabel]
  )

  const [columns, setColumns] = useState<ViewColumn[]>(DEFAULT_COLUMNS)

  useEffect(() => {
    setColumns(loadViewColumns(STORAGE_KEY, DEFAULT_COLUMNS))
  }, [DEFAULT_COLUMNS])

  const [tick, setTick] = useState(0)
  const [manualOpen, setManualOpen] = useState(false)
  const [editing, setEditing] = useState<BankTransaction | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailTxn, setDetailTxn] = useState<BankTransaction | null>(null)

  // Default to the last 30 days (dd-MM-yyyy, the format this view stores).
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return format(d, "dd-MM-yyyy")
  })
  const [dateTo, setDateTo] = useState(() => format(new Date(), "dd-MM-yyyy"))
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
    setPage(1)
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronsUpDown className="inline h-3 w-3 ml-1 text-gray-400" />
    return sortDir === "asc"
      ? <ArrowUp className="inline h-3 w-3 ml-1" />
      : <ArrowDown className="inline h-3 w-3 ml-1" />
  }

  function SortHeader({ k, label, align }: { k: SortKey; label: string; align?: "right" }) {
    return (
      <div
        className={cn("flex items-center cursor-pointer select-none", align === "right" && "justify-end")}
        onClick={() => toggleSort(k)}
      >
        {label}<SortIcon k={k} />
      </div>
    )
  }

  // Map ViewSetting columns → TanStack visibility state for ContactsDataTable
  const columnVisibility = useMemo(
    () => Object.fromEntries(columns.map((c) => [c.id, c.visible])),
    [columns]
  )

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
    toast.success(t("banking.transactionHistory.memoSaved"))
  }

  const tableColumns = useMemo<ColumnDef<BankTransaction>[]>(() => {
    const linkClsFor = (t: BankTransaction) =>
      t.inputType === "manual"
        ? "text-emerald-600 cursor-pointer hover:underline"
        : "text-gray-700 cursor-pointer hover:underline"
    return [
      {
        id: "date",
        accessorKey: "date",
        header: () => <SortHeader k="date" label={colLabel.date} />,
        cell: ({ row }) => {
          const t = row.original
          return <span className={linkClsFor(t)} onClick={(e) => { e.stopPropagation(); openRow(t) }}>{t.date}</span>
        },
        meta: { minWidth: "110px" },
      },
      {
        id: "time",
        accessorKey: "time",
        header: () => <SortHeader k="time" label={colLabel.time} />,
        cell: ({ row }) => <span className="text-gray-500">{row.original.time ?? "—"}</span>,
        meta: { minWidth: "90px" },
      },
      {
        id: "bank",
        accessorKey: "bank",
        header: () => <SortHeader k="bank" label={colLabel.bank} />,
        cell: ({ row }) => {
          const t = row.original
          return <span className={cn("font-medium", linkClsFor(t))} onClick={(e) => { e.stopPropagation(); openRow(t) }}>{t.bank}</span>
        },
        meta: { minWidth: "90px" },
      },
      {
        id: "accountNo",
        accessorKey: "accountNo",
        header: () => <SortHeader k="accountNo" label={colLabel.accountNo} />,
        cell: ({ row }) => {
          const t = row.original
          return <span className={cn("font-mono", linkClsFor(t))} onClick={(e) => { e.stopPropagation(); openRow(t) }}>{t.accountNo}</span>
        },
        meta: { minWidth: "150px" },
      },
      {
        id: "accountType",
        accessorKey: "accountType",
        header: () => <SortHeader k="accountType" label={colLabel.accountType} />,
        cell: ({ row }) => <span className="text-gray-600">{row.original.accountType}</span>,
        meta: { minWidth: "130px" },
      },
      {
        id: "accountNickname",
        accessorKey: "accountNickname",
        header: () => <SortHeader k="accountNickname" label={colLabel.accountNickname} />,
        cell: ({ row }) => {
          const t = row.original
          return <span className={linkClsFor(t)} onClick={(e) => { e.stopPropagation(); openRow(t) }}>{t.accountNickname}</span>
        },
        meta: { minWidth: "160px" },
      },
      {
        id: "refNo",
        accessorKey: "refNo",
        header: () => <SortHeader k="refNo" label={colLabel.refNo} />,
        cell: ({ row }) => <span className="text-gray-500">{row.original.refNo ?? "—"}</span>,
        meta: { minWidth: "120px" },
      },
      {
        id: "deposit",
        accessorKey: "deposit",
        header: () => <SortHeader k="deposit" label={colLabel.deposit} align="right" />,
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className={cn("text-right font-mono", t.deposit > 0 && (t.inputType === "manual" ? "text-emerald-600" : "text-gray-700"))}>
              {t.deposit > 0 ? fmtNum(t.deposit) : "0.00"}
            </div>
          )
        },
        meta: { minWidth: "110px" },
      },
      {
        id: "withdrawal",
        accessorKey: "withdrawal",
        header: () => <SortHeader k="withdrawal" label={colLabel.withdrawal} align="right" />,
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className={cn("text-right font-mono", t.withdrawal > 0 && (t.inputType === "manual" ? "text-emerald-600" : "text-gray-700"))}>
              {t.withdrawal > 0 ? fmtNum(t.withdrawal) : "0.00"}
            </div>
          )
        },
        meta: { minWidth: "110px" },
      },
      {
        id: "balance",
        accessorKey: "balance",
        header: () => <SortHeader k="balance" label={colLabel.balance} align="right" />,
        cell: ({ row }) => <div className="text-right font-mono text-gray-700">{row.original.balance ? fmtNum(row.original.balance) : "0.00"}</div>,
        meta: { minWidth: "120px" },
      },
      {
        id: "remarks",
        accessorKey: "remarks",
        header: () => <SortHeader k="remarks" label={colLabel.remarks} />,
        cell: ({ row }) => <span className="text-gray-600 block max-w-[260px] truncate" title={row.original.remarks}>{row.original.remarks || ""}</span>,
        meta: { minWidth: "200px", noWrap: false },
      },
      {
        id: "memo",
        accessorKey: "memo",
        header: () => <span>{colLabel.memo}</span>,
        cell: ({ row }) => {
          const txn = row.original
          return (
            <span
              className="text-gray-500 block max-w-[180px] truncate cursor-pointer hover:text-gray-800"
              title={txn.memo || t("banking.transactionHistory.clickToAddMemo")}
              onClick={(e) => { e.stopPropagation(); openMemo(txn) }}
            >
              {txn.memo || <span className="text-gray-300">—</span>}
            </span>
          )
        },
        meta: { minWidth: "140px", noWrap: false },
      },
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortKey, sortDir, currency, colLabel])

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("banking.transactionHistory.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <ViewSetting
              columns={columns}
              storageKey={STORAGE_KEY}
              defaultColumns={DEFAULT_COLUMNS}
              onApply={(cols) => {
                saveViewColumns(STORAGE_KEY, cols)
                setColumns(cols)
              }}
            />
            <Button variant="ghost" size="icon" onClick={() => {
              if (filtered.length === 0) { toast.error(t("banking.transactionHistory.noTransactionsToExport")); return }
              const parseFilter = (s: string): Date | undefined => {
                const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/)
                return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : undefined
              }
              const to = parseFilter(dateTo) ?? new Date()
              const from = parseFilter(dateFrom) ?? (() => { const d = new Date(to); d.setFullYear(d.getFullYear() - 1); return d })()
              exportTransactionHistoryToExcel(filtered, `${t("banking.transactionHistory.exportFileName")}_${format(new Date(), "ddMMyyyy")}.xlsx`, currency, { from, to })
            }} title={t("banking.transactionHistory.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => { setEditing(null); setManualOpen(true) }}>
              <Plus className="h-4 w-4 mr-1" /> {t("banking.transactionHistory.add")}
            </Button>
          </>
        }
      />

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-3 mb-4 shrink-0">
        <div className="flex items-center gap-1">
          <DatePicker
            value={/^\d{2}-\d{2}-\d{4}$/.test(dateFrom) ? dateFrom.split("-").reverse().join("-") : ""}
            onChange={(v) => setDateFrom(v ? v.split("-").reverse().join("-") : "")}
            max={/^\d{2}-\d{2}-\d{4}$/.test(dateTo) ? dateTo.split("-").reverse().join("-") : undefined}
            className="w-40"
          />
          <span className="text-gray-400">~</span>
          <DatePicker
            value={/^\d{2}-\d{2}-\d{4}$/.test(dateTo) ? dateTo.split("-").reverse().join("-") : ""}
            onChange={(v) => setDateTo(v ? v.split("-").reverse().join("-") : "")}
            min={/^\d{2}-\d{2}-\d{4}$/.test(dateFrom) ? dateFrom.split("-").reverse().join("-") : undefined}
            className="w-40"
          />
        </div>
        <Select value={bankFilter} onValueChange={setBankFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder={t("banking.transactionHistory.allBanks")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("banking.transactionHistory.allBanks")}</SelectItem>
            {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={accountFilter} onValueChange={setAccountFilter}>
          <SelectTrigger className="w-44"><SelectValue placeholder={t("banking.transactionHistory.allAccounts")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("banking.transactionHistory.allAccounts")}</SelectItem>
            {accounts.map((a) => <SelectItem key={a.id} value={a.accountNo}>{a.accountNo}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("banking.transactionHistory.allTransactions")}</SelectItem>
            <SelectItem value="deposit">{t("banking.transactionHistory.colDeposit")}</SelectItem>
            <SelectItem value="withdrawal">{t("banking.transactionHistory.colWithdrawal")}</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("banking.transactionHistory.searchPlaceholder")}
            className="pl-7 w-56"
          />
        </div>
      </div>

      {/* Table — shared list-table concept (matches Account Inquiry) */}
      <ContactsDataTable
        columns={tableColumns}
        data={pageRows}
        pageSize={pageSize}
        columnVisibility={columnVisibility}
        emptyState={<div className="leading-relaxed">{t("banking.transactionHistory.noTransactionsFound")}</div>}
        footerData={{
          firstAmountColId: "deposit",
          labelColId: "date",
          countColId: "time",
          countUnit: t("banking.transactionHistory.transactionUnit"),
          amountAlign: "right",
          labelSticky: false,
          stickyBottom: true,
          label: t("banking.transactionHistory.totalCurrency", { currency }),
          ...(currency === "KHR"
            ? {
                khr: {
                  count: filtered.length,
                  cells: [
                    { colId: "deposit", value: fmt(totalDeposit) },
                    { colId: "withdrawal", value: fmt(totalWithdrawal) },
                  ],
                },
              }
            : {
                usd: {
                  count: filtered.length,
                  cells: [
                    { colId: "deposit", value: fmt(totalDeposit) },
                    { colId: "withdrawal", value: fmt(totalWithdrawal) },
                  ],
                },
              }),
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

      {/* Memo edit dialog */}
      {memoOpenId && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center" onClick={() => setMemoOpenId(null)}>
          <div className="bg-white rounded-lg shadow-lg p-4 w-[400px]" onClick={(e) => e.stopPropagation()}>
            <h4 className="font-medium mb-2">{t("banking.transactionHistory.colMemo")}</h4>
            <textarea
              className="w-full border rounded px-2 py-1 text-sm h-32"
              value={memoDraft}
              onChange={(e) => setMemoDraft(e.target.value)}
              placeholder={t("banking.transactionHistory.memoPlaceholder")}
            />
            <div className="flex justify-end gap-2 mt-3">
              <Button variant="outline" size="sm" onClick={() => setMemoOpenId(null)}>{t("common.cancel")}</Button>
              <Button size="sm" onClick={() => saveMemo(memoOpenId)} className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white">{t("common.save")}</Button>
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
