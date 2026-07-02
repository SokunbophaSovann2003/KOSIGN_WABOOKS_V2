"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { FileSpreadsheet, Printer, RefreshCw, ArrowUp, ArrowDown, ChevronsUpDown, AlarmClock } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { type ColumnDef } from "@tanstack/react-table"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { exportAccountInquiryToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import { useTranslation } from "@/hooks/useTranslation"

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
  const { t, locale } = useTranslation()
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

  // Selection is single-select by id; map it to ContactsDataTable's row-index selection
  // so the selected row picks up the shared blue highlight.
  const rowSelection = useMemo(() => {
    const idx = pageRows.findIndex((a) => a.id === selectedId)
    return idx >= 0 ? { [idx]: true } : {}
  }, [pageRows, selectedId])

  // Last sync across API accounts (max days ago)
  const lastSyncDays = useMemo(() => {
    const apiAccounts = accountsAll.filter((a) => a.inputType === "api")
    if (!apiAccounts.length) return null
    return Math.max(...apiAccounts.map((a) => parseSyncDays(a.lastUpdate || "")))
  }, [accountsAll])

  const lastSyncLabel = useMemo(() => {
    if (lastSyncDays === null) return null
    if (!Number.isFinite(lastSyncDays)) return null
    if (lastSyncDays >= 30) return t("banking.accountInquiry.syncMonthsAgo", { count: Math.floor(lastSyncDays / 30) })
    if (lastSyncDays >= 3) return t("banking.accountInquiry.syncDaysAgoPlus", { count: lastSyncDays })
    return t("banking.accountInquiry.syncDaysAgo", { count: lastSyncDays })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastSyncDays, locale])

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

  function handleUpdate() {
    const account = accountsAll.find((a) => a.id === selectedId)
    if (!account) return
    if (account.inputType === "manual") {
      toast.error(t("banking.accountInquiry.manualCannotSync"))
      return
    }
    account.lastUpdate = "0 days ago"
    account.syncResult = "Complete"
    setTick((n) => n + 1)
    toast.success(t("banking.accountInquiry.syncSuccess", { name: account.accountNickname }))
  }

  function openInquiryDetail(bank: string, accountNo?: string) {
    const route = currency === "USD" ? "/banking/usd/transaction-history" : "/banking/khr/transaction-history"
    const params = new URLSearchParams({ bank })
    if (accountNo) params.set("accountNo", accountNo)
    router.push(`${route}?${params.toString()}`)
  }

  const columns = useMemo<ColumnDef<BankAccount>[]>(() => [
    {
      id: "select",
      header: () => null,
      cell: ({ row }) => {
        const a = row.original
        const isManual = a.inputType === "manual"
        if (isManual) {
          return (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Checkbox disabled className="opacity-40 cursor-not-allowed" />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>{t("banking.accountInquiry.manualTooltip")}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )
        }
        const isSelected = row.getIsSelected()
        return (
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => setSelectedId(isSelected ? null : a.id)}
            className="data-[state=checked]:bg-[#0069B9] data-[state=checked]:border-[#0069B9] !text-white hover:!text-white"
          />
        )
      },
      meta: { minWidth: "40px" },
    },
    {
      accessorKey: "bank",
      header: () => <SortHeader k="bank" label={t("banking.accountInquiry.colBank")} />,
      cell: ({ row }) => {
        const a = row.original
        const linkCls = a.inputType === "manual" ? "text-emerald-600 hover:underline" : "text-gray-700 hover:underline"
        return <span className={cn("font-medium cursor-pointer", linkCls)} onClick={(e) => { e.stopPropagation(); openInquiryDetail(a.bank) }}>{a.bank}</span>
      },
      meta: { minWidth: "110px" },
    },
    {
      accessorKey: "accountNo",
      header: () => <SortHeader k="accountNo" label={t("banking.accountInquiry.colAccountNo")} />,
      cell: ({ row }) => {
        const a = row.original
        const linkCls = a.inputType === "manual" ? "text-emerald-600 hover:underline" : "text-gray-700 hover:underline"
        return <span className={cn("font-mono cursor-pointer", linkCls)} onClick={(e) => { e.stopPropagation(); openInquiryDetail(a.bank, a.accountNo) }}>{a.accountNo}</span>
      },
      meta: { minWidth: "150px" },
    },
    {
      accessorKey: "accountType",
      header: () => <SortHeader k="accountType" label={t("banking.accountInquiry.colAccountType")} />,
      cell: ({ row }) => {
        const a = row.original
        const linkCls = a.inputType === "manual" ? "text-emerald-600 hover:underline" : "text-gray-700 hover:underline"
        return <span className={cn("cursor-pointer", linkCls)} onClick={(e) => { e.stopPropagation(); openInquiryDetail(a.bank, a.accountNo) }}>{a.accountType}</span>
      },
      meta: { minWidth: "130px" },
    },
    {
      accessorKey: "accountNickname",
      header: () => <SortHeader k="accountNickname" label={t("banking.accountInquiry.colAccountNickname")} />,
      cell: ({ row }) => {
        const a = row.original
        const linkCls = a.inputType === "manual" ? "text-emerald-600 hover:underline" : "text-gray-700 hover:underline"
        return <span className={cn("cursor-pointer", linkCls)} onClick={(e) => { e.stopPropagation(); openInquiryDetail(a.bank, a.accountNo) }}>{a.accountNickname}</span>
      },
      meta: { minWidth: "160px" },
    },
    {
      accessorKey: "balance",
      header: () => <SortHeader k="balance" label={t("banking.accountInquiry.colBalance")} align="right" />,
      cell: ({ row }) => <div className="text-right font-medium font-mono text-gray-900">{fmt(row.original.balance)}</div>,
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "availableBalance",
      header: () => <SortHeader k="availableBalance" label={t("banking.accountInquiry.colAvailableBalance")} align="right" />,
      cell: ({ row }) => <div className="text-right font-mono text-gray-700">{fmt(row.original.availableBalance)}</div>,
      meta: { minWidth: "140px" },
    },
    {
      accessorKey: "lastUpdate",
      header: () => <SortHeader k="lastUpdate" label={t("banking.accountInquiry.colLastUpdate")} />,
      cell: ({ row }) => {
        const a = row.original
        if (a.inputType === "manual") return <span className="text-gray-400">{t("banking.accountInquiry.viaManualInput")}</span>
        if (!a.lastUpdate) return <span>—</span>
        return (
          <span className="inline-flex items-center">
            {parseSyncDays(a.lastUpdate) >= 3 && <AlarmClock className="h-3.5 w-3.5 mr-1 text-orange-500" />}
            {a.lastUpdate}
          </span>
        )
      },
      meta: { minWidth: "130px" },
    },
    {
      accessorKey: "syncResult",
      header: () => <SortHeader k="syncResult" label={t("banking.accountInquiry.colResults")} />,
      cell: ({ row }) => {
        const r = row.original.syncResult
        if (r === "Complete") return <span className="font-medium text-green-700">{t("banking.accountInquiry.statusComplete")}</span>
        if (r === "Error") return <span className="font-medium text-red-700">{t("banking.accountInquiry.statusError")}</span>
        return <span className="text-gray-400">—</span>
      },
      meta: { minWidth: "90px" },
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [sortKey, sortDir, currency, locale])

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("banking.accountInquiry.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            {lastSyncLabel && (
              <span className="inline-flex items-center text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                <AlarmClock className="h-3.5 w-3.5 mr-1" /> {lastSyncLabel}
              </span>
            )}
            {lastSyncLabel && <div className="h-5 w-px bg-gray-200 mx-1" />}
            <Button variant="ghost" size="icon" title={t("banking.accountInquiry.excel")}
              className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10"
              onClick={() => {
                if (filtered.length === 0) { toast.error(t("banking.accountInquiry.noAccountsToExport")); return }
                exportAccountInquiryToExcel(filtered, `Account Inquiry_${format(new Date(), "ddMMyyyy")}.xlsx`, currency)
              }}>
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title={t("common.print")}
              className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Button variant="outline" size="sm" disabled={!selectedId} onClick={handleUpdate}
                      className={!selectedId ? "pointer-events-none" : ""}>
                      <RefreshCw className="h-4 w-4 mr-1" /> {t("banking.accountInquiry.update")}
                    </Button>
                  </span>
                </TooltipTrigger>
                {!selectedId && (
                  <TooltipContent side="bottom" className="max-w-[260px] text-center">
                    <p>{t("banking.accountInquiry.selectAccountTooltip")}</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </>
        }
      />

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-3 mb-3 shrink-0">
        <Select value={bankFilter} onValueChange={setBankFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder={t("banking.accountInquiry.allBanks")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("banking.accountInquiry.allBanks")}</SelectItem>
            {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table — shared list-table concept (matches Business Status) */}
      <ContactsDataTable
        columns={columns}
        data={pageRows}
        pageSize={pageSize}
        rowSelection={rowSelection}
        emptyState={
          <div className="leading-relaxed">
            {t("banking.accountInquiry.emptyTitle")}
            <br />
            {t("banking.accountInquiry.emptyClick")} <span className="text-[#0069B9]">{t("banking.accountInquiry.emptyAddButton")}</span> {t("banking.accountInquiry.emptyHint")}
          </div>
        }
        footerData={{
          firstAmountColId: "balance",
          labelColId: "bank",
          countColId: "accountNo",
          countUnit: t("banking.accountInquiry.countUnitAccount"),
          amountAlign: "right",
          labelSticky: false,
          stickyBottom: true,
          label: t("banking.accountInquiry.totalCurrency", { currency }),
          ...(currency === "KHR"
            ? {
                khr: {
                  count: filtered.length,
                  cells: [
                    { colId: "balance", value: fmt(totalBalance) },
                    { colId: "availableBalance", value: fmt(totalAvailable) },
                  ],
                },
              }
            : {
                usd: {
                  count: filtered.length,
                  cells: [
                    { colId: "balance", value: fmt(totalBalance) },
                    { colId: "availableBalance", value: fmt(totalAvailable) },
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
    </div>
  )
}
