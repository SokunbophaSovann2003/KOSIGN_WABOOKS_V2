"use client"

import { use, useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { AssigneeDropdown } from "@/components/shared/AssigneeDropdown"
import {
  ArrowLeft, Plus, FileSpreadsheet, Pencil, Trash2, FileCheck2, Send, Printer,
  Search, Settings, User, Calendar, MoreVertical, ChevronsUpDown, ArrowUp, ArrowDown,
  ChevronFirst, ChevronLast, ChevronLeft, ChevronRight,
} from "lucide-react"
import { ViewSetting, loadViewColumns, type ViewColumn } from "@/components/ui/view-setting"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { CashAdvanceLedgerDialog } from "@/components/cash-advances/CashAdvanceLedgerDialog"
import { CashAdvanceTxDialog } from "@/components/cash-advances/CashAdvanceTxDialog"
import { SettlementDialog } from "@/components/cash-advances/SettlementDialog"
import { CashAdvanceRequestDialog } from "@/components/cash-advances/CashAdvanceRequestDialog"
import { cn, parseDDMMYYYYMs } from "@/lib/utils"
import { exportToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import { toast } from "@/lib/ui/app-toast"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import type { CashAdvanceSettlement, CashAdvanceRequest, CashAdvanceTransaction } from "@/types/cashAdvances.types"

type SortDir = "asc" | "desc"
interface SortState { key: string; dir: SortDir }

const DEFAULT_TX_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "name", label: "Name", visible: true },
  { id: "amount", label: "Amount", visible: true },
  { id: "balance", label: "Balance", visible: true },
  { id: "purposeAccount", label: "Purpose/Account", visible: true },
  { id: "description", label: "Description", visible: true },
  { id: "reference", label: "Reference", visible: true },
]

const DEFAULT_SR_COLUMNS: ViewColumn[] = [
  { id: "date", label: "Date", visible: true },
  { id: "documentNo", label: "Document No.", visible: true },
  { id: "subject", label: "Subject", visible: true },
  { id: "count", label: "No. of Transactions", visible: true },
  { id: "total", label: "Total Amount", visible: true },
  { id: "requestedOn", label: "Requested on", visible: true },
  { id: "requestedBy", label: "Requested by", visible: true },
]

const TX_VIEW_KEY = "wabooks_ca_tx_view_setting"
const SR_VIEW_KEY = "wabooks_ca_sr_view_setting"

const txViewColumnLabelKey: Record<string, string> = {
  date: "banking.cashAdvanceDetail.colDate",
  name: "banking.cashAdvanceDetail.colName",
  amount: "banking.cashAdvanceDetail.colAmount",
  balance: "banking.cashAdvanceDetail.colBalance",
  purposeAccount: "banking.cashAdvanceDetail.colPurposeAccount",
  description: "banking.cashAdvanceDetail.colDescription",
  reference: "banking.cashAdvanceDetail.colReference",
}

const srViewColumnLabelKey: Record<string, string> = {
  date: "banking.cashAdvanceDetail.colDate",
  documentNo: "banking.cashAdvanceDetail.colDocumentNo",
  subject: "banking.cashAdvanceDetail.colSubject",
  count: "banking.cashAdvanceDetail.colNoOfTransactions",
  total: "banking.cashAdvanceDetail.colTotalAmount",
  requestedOn: "banking.cashAdvanceDetail.colRequestedOn",
  requestedBy: "banking.cashAdvanceDetail.colRequestedBy",
}

function SortableHead({
  label, k, sort, onSort, className,
}: { label: string; k: string; sort: SortState; onSort: (k: string) => void; className?: string }) {
  const active = sort.key === k
  return (
    <TableHead className={cn("cursor-pointer select-none whitespace-nowrap", className)} onClick={() => onSort(k)}>
      <span className={cn("inline-flex items-center gap-1", className?.includes("text-right") && "justify-end")}>
        {label}
        {active
          ? (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)
          : <ChevronsUpDown className="h-3 w-3 text-gray-300" />}
      </span>
    </TableHead>
  )
}

export default function CashAdvanceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { t } = useTranslation()
  const { id } = use(params)
  const ledger = useCashAdvancesStore((s) => s.ledgers.find((l) => l.id === id))
  const deleteTx = useCashAdvancesStore((s) => s.deleteTransaction)
  const deleteLedger = useCashAdvancesStore((s) => s.deleteLedger)
  const showConfirm = useConfirmStore((s) => s.show)

  const [editLedgerOpen, setEditLedgerOpen] = useState(false)
  const [txDialogOpen, setTxDialogOpen] = useState(false)
  const [editingTx, setEditingTx] = useState<CashAdvanceTransaction | null>(null)
  const [settlementOpen, setSettlementOpen] = useState(false)
  const [requestOpen, setRequestOpen] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [viewSettlement, setViewSettlement] = useState<CashAdvanceSettlement | null>(null)
  const [viewRequest, setViewRequest] = useState<CashAdvanceRequest | null>(null)

  // Transactions tab controls
  const [txSearch, setTxSearch] = useState("")
  const [dateRange, setDateRange] = useState("30")
  const [txSort, setTxSort] = useState<SortState>({ key: "date", dir: "desc" })

  // Settlements / Requests tab controls
  const [srSearch, setSrSearch] = useState("")
  const [srPageSize, setSrPageSize] = useState(15)
  const [srPage, setSrPage] = useState(1)

  // Active tab + per-tab column visibility (View Setting)
  const [activeTab, setActiveTab] = useState("transactions")
  const [txColumns, setTxColumns] = useState<ViewColumn[]>(() => loadViewColumns(TX_VIEW_KEY, DEFAULT_TX_COLUMNS))
  const [srColumns, setSrColumns] = useState<ViewColumn[]>(() => loadViewColumns(SR_VIEW_KEY, DEFAULT_SR_COLUMNS))
  const localizedTxColumns = useMemo(
    () => txColumns.map((col) => ({ ...col, label: txViewColumnLabelKey[col.id] ? t(txViewColumnLabelKey[col.id] as TranslationKey) : col.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [txColumns, t],
  )
  const localizedSrColumns = useMemo(
    () => srColumns.map((col) => ({ ...col, label: srViewColumnLabelKey[col.id] ? t(srViewColumnLabelKey[col.id] as TranslationKey) : col.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [srColumns, t],
  )
  const txVis = useMemo(() => Object.fromEntries(txColumns.map((c) => [c.id, c.visible])) as Record<string, boolean>, [txColumns])
  const srVis = useMemo(() => Object.fromEntries(srColumns.map((c) => [c.id, c.visible])) as Record<string, boolean>, [srColumns])
  const txColSpan = 2 + Object.values(txVis).filter(Boolean).length
  const srColSpan = Object.values(srVis).filter(Boolean).length || 1

  const selectableTxs = useMemo(
    () => (ledger?.transactions ?? []).filter((t) => !t.settlementId),
    [ledger?.transactions],
  )
  const selectedIds = useMemo(() => Array.from(selected), [selected])
  const selectedCount = selected.size
  const selectedTx = useMemo(
    () => selectedCount === 1 ? ledger?.transactions.find((t) => t.id === selectedIds[0]) ?? null : null,
    [selectedCount, selectedIds, ledger?.transactions],
  )
  const allSelectableSelected =
    selectableTxs.length > 0 && selectableTxs.every((t) => selected.has(t.id))

  const currency = ledger?.currency ?? "USD"
  const fmt = useMemo(() => {
    const dec = currency === "KHR" ? 0 : 2
    return (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })
  }, [currency])

  // ── Opening / closing balance (lifetime, ignores filters) ──
  const { openingBalance, closingBalance } = useMemo(() => {
    const all = ledger?.transactions ?? []
    if (all.length === 0) return { openingBalance: 0, closingBalance: 0 }
    const chrono = [...all].sort((a, b) => parseDDMMYYYYMs(a.date) - parseDDMMYYYYMs(b.date))
    const signed = (t: CashAdvanceTransaction) => (t.type === "Credit" ? t.amount : -t.amount)
    const first = chrono[0]
    const last = chrono[chrono.length - 1]
    return { openingBalance: first.balance - signed(first), closingBalance: last.balance }
  }, [ledger?.transactions])

  // ── Filtered + sorted transactions for display ──
  const displayTx = useMemo(() => {
    let arr = ledger?.transactions ?? []
    if (txSearch.trim()) {
      const q = txSearch.toLowerCase()
      arr = arr.filter((t) =>
        `${t.name} ${t.purposeAccount} ${t.description} ${t.reference}`.toLowerCase().includes(q))
    }
    if (dateRange !== "all") {
      const days = Number(dateRange)
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
      arr = arr.filter((t) => parseDDMMYYYYMs(t.date) >= cutoff)
    }
    const dir = txSort.dir === "asc" ? 1 : -1
    const sorted = [...arr].sort((a, b) => {
      let av: string | number, bv: string | number
      switch (txSort.key) {
        case "date": av = parseDDMMYYYYMs(a.date); bv = parseDDMMYYYYMs(b.date); break
        case "amount": av = a.amount; bv = b.amount; break
        case "balance": av = a.balance; bv = b.balance; break
        default: av = String((a as unknown as Record<string, unknown>)[txSort.key] ?? ""); bv = String((b as unknown as Record<string, unknown>)[txSort.key] ?? "")
      }
      if (typeof av === "string") return av.localeCompare(bv as string) * dir
      return ((av as number) - (bv as number)) * dir
    })
    return sorted
  }, [ledger?.transactions, txSearch, dateRange, txSort])

  const displayTotal = useMemo(() => displayTx.reduce((s, t) => s + t.amount, 0), [displayTx])

  // ── Combined settlements + requests ──
  const srRows = useMemo(() => {
    const settlements = (ledger?.settlements ?? []).map((s) => ({
      kind: "settlement" as const, id: s.id, date: s.date, documentNo: s.documentNo, subject: s.subject,
      count: s.noOfTransactions, total: s.totalAmount, requestedOn: s.requestedOn, requestedBy: s.requestedBy, raw: s,
    }))
    const requests = (ledger?.requests ?? []).map((r) => ({
      kind: "request" as const, id: r.id, date: r.date, documentNo: r.documentNo, subject: r.subject,
      count: r.noOfRequests, total: r.requestingAmount, requestedOn: r.requestedOn, requestedBy: r.requestedBy, raw: r,
    }))
    let rows = [...settlements, ...requests].sort((a, b) => parseDDMMYYYYMs(b.date) - parseDDMMYYYYMs(a.date))
    if (srSearch.trim()) {
      const q = srSearch.toLowerCase()
      rows = rows.filter((r) => `${r.documentNo} ${r.subject} ${r.requestedBy}`.toLowerCase().includes(q))
    }
    return rows
  }, [ledger?.settlements, ledger?.requests, srSearch])

  const srTotalPages = Math.max(1, Math.ceil(srRows.length / srPageSize))
  const srPageSafe = Math.min(srPage, srTotalPages)
  const srPageRows = srRows.slice((srPageSafe - 1) * srPageSize, srPageSafe * srPageSize)

  if (!ledger) {
    return (
      <div>
        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-800">{t("banking.cashAdvanceDetail.title")}</h1>
        </div>
        <div className="bg-white rounded-lg border flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-3">{t("banking.cashAdvanceDetail.ledgerNotFound")}</p>
            <Link href="/banking/cash-advances">
              <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> {t("common.back")}</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const toggleSort = (key: string) => {
    setTxSort((prev) => prev.key === key
      ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
      : { key, dir: "asc" })
  }

  const toggleOne = (txId: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(txId)) next.delete(txId)
      else next.add(txId)
      return next
    })
  }

  const toggleAll = () => {
    if (allSelectableSelected) setSelected(new Set())
    else setSelected(new Set(selectableTxs.map((t) => t.id)))
  }

  const handleExportTx = () => {
    const colNo = t("banking.cashAdvanceDetail.colNo")
    const colDate = t("banking.cashAdvanceDetail.colDate")
    const colName = t("banking.cashAdvanceDetail.colName")
    const colAmount = t("banking.cashAdvanceDetail.colAmount")
    const colBalance = t("banking.cashAdvanceDetail.colBalance")
    const colPurposeAccount = t("banking.cashAdvanceDetail.colPurposeAccount")
    const colDescription = t("banking.cashAdvanceDetail.colDescription")
    const colReference = t("banking.cashAdvanceDetail.colReference")
    const rows = ledger.transactions.map((tx, idx) => ({
      [colNo]: idx + 1,
      [colDate]: tx.date,
      [colName]: tx.name,
      [colAmount]: tx.amount,
      [colBalance]: tx.balance,
      [colPurposeAccount]: tx.purposeAccount,
      [colDescription]: tx.description,
      [colReference]: tx.reference,
    }))
    exportToExcel(rows, `${ledger.name}_transactions_${format(new Date(), "dd-MM-yyyy")}.xlsx`, t("banking.cashAdvanceDetail.tabTransactions"))
  }

  const handleDeleteTx = async (txId: string, name: string) => {
    const confirmed = await showConfirm(t("banking.cashAdvanceDetail.deleteTxConfirm", { name }))
    if (!confirmed) return
    deleteTx(ledger.id, txId)
    setSelected((prev) => {
      const next = new Set(prev)
      next.delete(txId)
      return next
    })
    toast.success(t("banking.cashAdvanceDetail.txDeleted"))
  }

  const handleDeleteLedger = async () => {
    if (ledger.transactions.length > 0) {
      return toast.error(t("banking.cashAdvanceDetail.cannotDeleteLedger"))
    }
    const confirmed = await showConfirm(t("banking.cashAdvanceDetail.deleteLedgerConfirm", { name: ledger.name }))
    if (!confirmed) return
    deleteLedger(ledger.id)
    toast.success(t("banking.cashAdvanceDetail.ledgerDeleted"))
    router.push("/banking/cash-advances")
  }

  const notReady = (label: string) => toast(t("banking.cashAdvanceDetail.prototypePlaceholder", { label }))

  return (
    <div>
      {/* Row 1 — title + back / export / print */}
      <div className="flex items-center justify-between pb-3">
        <h1 className="text-xl font-semibold text-gray-800">{ledger.name}</h1>
        <div className="flex items-center gap-1">
          <Link href="/banking/cash-advances">
            <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> {t("common.back")}</Button>
          </Link>
          <div className="h-5 w-px bg-gray-200 mx-1" />
          {activeTab === "transactions" ? (
            <ViewSetting
              columns={localizedTxColumns}
              storageKey={TX_VIEW_KEY}
              defaultColumns={DEFAULT_TX_COLUMNS}
              onApply={setTxColumns}
            />
          ) : (
            <ViewSetting
              columns={localizedSrColumns}
              storageKey={SR_VIEW_KEY}
              defaultColumns={DEFAULT_SR_COLUMNS}
              onApply={setSrColumns}
            />
          )}
          <Button variant="ghost" size="icon" title={t("banking.cashAdvanceDetail.exportToExcel")} onClick={handleExportTx} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" title={t("common.print")} onClick={() => window.print()} className="text-gray-500">
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Row 2 — assignee selector + status + settings */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-gray-700">
            <User className="h-4 w-4 text-gray-400" />
            <AssigneeDropdown assignees={ledger.assignees} />
          </span>
          <div className="h-4 w-px bg-gray-200" />
          <span className={cn("text-sm font-medium", ledger.isActive ? "text-green-600" : "text-gray-400")}>
            {ledger.isActive ? t("banking.cashAdvanceDetail.active") : t("banking.cashAdvanceDetail.inactive")}
          </span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="text-gray-500" title={t("banking.cashAdvanceDetail.ledgerSettings")}>
              <Settings className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setEditLedgerOpen(true)}>
              <Pencil className="h-3.5 w-3.5 mr-2" /> {t("banking.cashAdvanceDetail.editLedger")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={handleDeleteLedger}>
              <Trash2 className="h-3.5 w-3.5 mr-2" /> {t("banking.cashAdvanceDetail.deleteLedger")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
        <TabsList>
          <TabsTrigger value="transactions">{t("banking.cashAdvanceDetail.tabTransactions")}</TabsTrigger>
          <TabsTrigger value="requests">{t("banking.cashAdvanceDetail.tabSettlementsRequests")}</TabsTrigger>
        </TabsList>

        {/* ─────────── Transactions ─────────── */}
        <TabsContent value="transactions">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Button
              variant="outline" size="sm"
              disabled={selectedCount < 1}
              onClick={() => setSettlementOpen(true)}
            >
              <FileCheck2 className="h-4 w-4 mr-1" /> {t("banking.cashAdvanceDetail.settle")}
            </Button>
            <Button
              variant="outline" size="sm"
              disabled={!(selectedCount === 1 && selectedTx?.type === "Debit")}
              onClick={() => setRequestOpen(true)}
            >
              <Send className="h-4 w-4 mr-1" /> {t("banking.cashAdvanceDetail.request")}
            </Button>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="7">{t("common.lastNDays", { days: 7 })}</SelectItem>
                <SelectItem value="30">{t("common.lastNDays", { days: 30 })}</SelectItem>
                <SelectItem value="90">{t("common.lastNDays", { days: 90 })}</SelectItem>
                <SelectItem value="all">{t("banking.cashAdvanceDetail.allTime")}</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" className="h-9 w-9 text-gray-500" title={t("banking.cashAdvanceDetail.customRange")} onClick={() => notReady(t("banking.cashAdvanceDetail.customDateRange"))}>
              <Calendar className="h-4 w-4" />
            </Button>

            <div className="ml-auto flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder={t("banking.cashAdvanceDetail.searchPlaceholder")}
                  className="h-9 w-48 pl-8"
                />
              </div>
              <button onClick={() => notReady(t("banking.cashAdvanceDetail.ledgerHistory"))} className="text-sm font-medium text-[#0069B9] hover:underline whitespace-nowrap">
                {t("banking.cashAdvanceDetail.ledgerHistoryLink")}
              </button>
              <Button
                size="sm"
                className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
                onClick={() => setTxDialogOpen(true)}
              >
                <Plus className="h-4 w-4 mr-1" /> {t("banking.cashAdvanceDetail.debit")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => notReady(t("banking.cashAdvanceDetail.change"))}>
                {t("banking.cashAdvanceDetail.change")}
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-lg border">
            <Table>
              <TableHeader><TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                <TableHead className="w-10">
                  <Checkbox
                    checked={allSelectableSelected}
                    onCheckedChange={toggleAll}
                    disabled={selectableTxs.length === 0}
                    aria-label={t("banking.cashAdvanceDetail.selectAll")}
                  />
                </TableHead>
                {txVis.date && <SortableHead label={t("banking.cashAdvanceDetail.colDate")} k="date" sort={txSort} onSort={toggleSort} />}
                {txVis.name && <SortableHead label={t("banking.cashAdvanceDetail.colName")} k="name" sort={txSort} onSort={toggleSort} />}
                {txVis.amount && <SortableHead label={t("banking.cashAdvanceDetail.colAmount")} k="amount" sort={txSort} onSort={toggleSort} className="text-right" />}
                {txVis.balance && <SortableHead label={t("banking.cashAdvanceDetail.colBalance")} k="balance" sort={txSort} onSort={toggleSort} className="text-right" />}
                {txVis.purposeAccount && <SortableHead label={t("banking.cashAdvanceDetail.colPurposeAccount")} k="purposeAccount" sort={txSort} onSort={toggleSort} />}
                {txVis.description && <SortableHead label={t("banking.cashAdvanceDetail.colDescription")} k="description" sort={txSort} onSort={toggleSort} />}
                {txVis.reference && <SortableHead label={t("banking.cashAdvanceDetail.colReference")} k="reference" sort={txSort} onSort={toggleSort} />}
                <TableHead className="w-10"></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {/* Opening / Closing balance markers */}
                <TableRow className="hover:bg-transparent">
                  <TableCell></TableCell>
                  {txVis.date && <TableCell className="text-[#0069B9] font-medium whitespace-nowrap">{t("banking.cashAdvanceDetail.openingBalance")}</TableCell>}
                  {txVis.name && <TableCell></TableCell>}
                  {txVis.amount && <TableCell></TableCell>}
                  {txVis.balance && <TableCell className="text-right text-[#0069B9] font-medium">{fmt(openingBalance)}</TableCell>}
                  {txVis.purposeAccount && <TableCell></TableCell>}
                  {txVis.description && <TableCell></TableCell>}
                  {txVis.reference && <TableCell></TableCell>}
                  <TableCell></TableCell>
                </TableRow>
                <TableRow className="hover:bg-transparent">
                  <TableCell></TableCell>
                  {txVis.date && <TableCell className="text-red-600 font-medium whitespace-nowrap">{t("banking.cashAdvanceDetail.closingBalance")}</TableCell>}
                  {txVis.name && <TableCell></TableCell>}
                  {txVis.amount && <TableCell></TableCell>}
                  {txVis.balance && <TableCell className="text-right text-red-600 font-medium">{fmt(closingBalance)}</TableCell>}
                  {txVis.purposeAccount && <TableCell></TableCell>}
                  {txVis.description && <TableCell></TableCell>}
                  {txVis.reference && <TableCell></TableCell>}
                  <TableCell></TableCell>
                </TableRow>

                {displayTx.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={txColSpan} className="text-center text-gray-400">
                      <div className="flex items-center justify-center h-[160px]">{t("banking.cashAdvanceDetail.noTransactions")}</div>
                    </TableCell>
                  </TableRow>
                ) : displayTx.map((tx) => {
                  const isSettled = !!tx.settlementId
                  return (
                    <TableRow key={tx.id} className="border-b border-gray-100 hover:bg-[#f2f9ff]">
                      <TableCell>
                        {!isSettled && (
                          <Checkbox
                            checked={selected.has(tx.id)}
                            onCheckedChange={() => toggleOne(tx.id)}
                            aria-label={t("banking.cashAdvanceDetail.selectRow", { name: tx.name })}
                          />
                        )}
                      </TableCell>
                      {txVis.date && <TableCell className="text-sm whitespace-nowrap">{tx.date}</TableCell>}
                      {txVis.name && <TableCell className="text-sm font-medium">{tx.name || ""}</TableCell>}
                      {txVis.amount && <TableCell className="text-sm text-right font-medium">{fmt(tx.amount)}</TableCell>}
                      {txVis.balance && <TableCell className="text-sm text-right">{fmt(tx.balance)}</TableCell>}
                      {txVis.purposeAccount && <TableCell className="text-sm text-gray-600">{tx.purposeAccount || ""}</TableCell>}
                      {txVis.description && <TableCell className="text-sm text-gray-600">{tx.description || ""}</TableCell>}
                      {txVis.reference && <TableCell className="text-sm text-gray-500 font-mono">{tx.reference || ""}</TableCell>}
                      <TableCell>
                        {!isSettled && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-500" aria-label={t("banking.cashAdvanceDetail.rowActions")}>
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setEditingTx(tx)}>
                                <Pencil className="h-3.5 w-3.5 mr-2" /> {t("common.edit")}
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={() => handleDeleteTx(tx.id, tx.name)}>
                                <Trash2 className="h-3.5 w-3.5 mr-2" /> {t("common.delete")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}

                {/* Total footer */}
                <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] border-t border-gray-200">
                  <TableCell></TableCell>
                  {txVis.date && <TableCell className="font-semibold text-gray-700 whitespace-nowrap">{t("banking.cashAdvanceDetail.totalCurrency", { currency })}</TableCell>}
                  {txVis.name && <TableCell className="text-gray-500">{displayTx.length} {t("common.transactions")}</TableCell>}
                  {txVis.amount && <TableCell className="text-right font-semibold text-gray-700">{fmt(displayTotal)}</TableCell>}
                  {txVis.balance && <TableCell></TableCell>}
                  {txVis.purposeAccount && <TableCell></TableCell>}
                  {txVis.description && <TableCell></TableCell>}
                  {txVis.reference && <TableCell></TableCell>}
                  <TableCell></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ─────────── Settlements / Cash Advances Requests ─────────── */}
        <TabsContent value="requests">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="7">{t("common.lastNDays", { days: 7 })}</SelectItem>
                <SelectItem value="30">{t("common.lastNDays", { days: 30 })}</SelectItem>
                <SelectItem value="90">{t("common.lastNDays", { days: 90 })}</SelectItem>
                <SelectItem value="all">{t("banking.cashAdvanceDetail.allTime")}</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" className="h-9 w-9 text-gray-500" title={t("banking.cashAdvanceDetail.customRange")} onClick={() => notReady(t("banking.cashAdvanceDetail.customDateRange"))}>
              <Calendar className="h-4 w-4" />
            </Button>
            <div className="ml-auto relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={srSearch}
                onChange={(e) => { setSrSearch(e.target.value); setSrPage(1) }}
                placeholder={t("banking.cashAdvanceDetail.searchPlaceholder")}
                className="h-9 w-48 pl-8"
              />
            </div>
          </div>

          <div className="bg-white rounded-lg border">
            <Table>
              <TableHeader><TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                {srVis.date && <TableHead>{t("banking.cashAdvanceDetail.colDate")}</TableHead>}
                {srVis.documentNo && <TableHead>{t("banking.cashAdvanceDetail.colDocumentNo")}</TableHead>}
                {srVis.subject && <TableHead>{t("banking.cashAdvanceDetail.colSubject")}</TableHead>}
                {srVis.count && <TableHead className="text-right">{t("banking.cashAdvanceDetail.colNoOfTransactions")}</TableHead>}
                {srVis.total && <TableHead className="text-right">{t("banking.cashAdvanceDetail.colTotalAmount")}</TableHead>}
                {srVis.requestedOn && <TableHead>{t("banking.cashAdvanceDetail.colRequestedOn")}</TableHead>}
                {srVis.requestedBy && <TableHead>{t("banking.cashAdvanceDetail.colRequestedBy")}</TableHead>}
              </TableRow></TableHeader>
              <TableBody>
                {srPageRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={srColSpan} className="text-center text-gray-400">
                      <div className="flex items-center justify-center h-[300px]">{t("banking.cashAdvanceDetail.noStatementOrRequest")}</div>
                    </TableCell>
                  </TableRow>
                ) : srPageRows.map((r) => (
                  <TableRow
                    key={`${r.kind}-${r.id}`}
                    className="cursor-pointer border-b border-gray-100 hover:bg-[#f2f9ff]"
                    onClick={() => r.kind === "settlement"
                      ? setViewSettlement(r.raw as CashAdvanceSettlement)
                      : setViewRequest(r.raw as CashAdvanceRequest)}
                  >
                    {srVis.date && <TableCell className="text-sm whitespace-nowrap">{r.date}</TableCell>}
                    {srVis.documentNo && <TableCell className="text-sm font-mono text-[#0069B9] hover:underline">{r.documentNo}</TableCell>}
                    {srVis.subject && <TableCell className="text-sm max-w-[280px] truncate">{r.subject}</TableCell>}
                    {srVis.count && <TableCell className="text-sm text-right">{r.count}</TableCell>}
                    {srVis.total && <TableCell className="text-sm text-right">{fmt(r.total)}</TableCell>}
                    {srVis.requestedOn && <TableCell className="text-sm text-gray-500 whitespace-nowrap">{r.requestedOn}</TableCell>}
                    {srVis.requestedBy && <TableCell className="text-sm whitespace-nowrap">{r.requestedBy}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination (outside the table border) */}
          <div className="flex items-center justify-between mt-3">
            <Select value={String(srPageSize)} onValueChange={(v) => { setSrPageSize(Number(v)); setSrPage(1) }}>
              <SelectTrigger className="h-9 w-[80px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="15">15</SelectItem>
                <SelectItem value="30">30</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-9 w-9" disabled={srPageSafe <= 1} onClick={() => setSrPage(1)}><ChevronFirst className="h-4 w-4" /></Button>
              <Button variant="outline" size="icon" className="h-9 w-9" disabled={srPageSafe <= 1} onClick={() => setSrPage(srPageSafe - 1)}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="inline-flex items-center justify-center h-9 min-w-9 px-3 text-sm border rounded-md bg-[#0069B9] text-white">{srPageSafe}</span>
              <Button variant="outline" size="icon" className="h-9 w-9" disabled={srPageSafe >= srTotalPages} onClick={() => setSrPage(srPageSafe + 1)}><ChevronRight className="h-4 w-4" /></Button>
              <Button variant="outline" size="icon" className="h-9 w-9" disabled={srPageSafe >= srTotalPages} onClick={() => setSrPage(srTotalPages)}><ChevronLast className="h-4 w-4" /></Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <CashAdvanceLedgerDialog open={editLedgerOpen} onOpenChange={setEditLedgerOpen} editing={ledger} />
      <CashAdvanceTxDialog open={txDialogOpen} onOpenChange={setTxDialogOpen} ledger={ledger} />
      <CashAdvanceTxDialog
        open={!!editingTx}
        onOpenChange={(o) => { if (!o) setEditingTx(null) }}
        ledger={ledger}
        editing={editingTx ?? undefined}
      />
      <SettlementDialog
        open={settlementOpen}
        onOpenChange={(o) => {
          setSettlementOpen(o)
          if (!o) setSelected(new Set())
        }}
        ledger={ledger}
        selectedTransactionIds={selectedIds}
      />
      <CashAdvanceRequestDialog
        open={requestOpen}
        onOpenChange={(o) => {
          setRequestOpen(o)
          if (!o) setSelected(new Set())
        }}
        ledger={ledger}
        selectedTransactionId={selectedIds[0] ?? null}
      />
      <SettlementDialog
        open={!!viewSettlement}
        onOpenChange={(o) => { if (!o) setViewSettlement(null) }}
        ledger={ledger}
        existingSettlement={viewSettlement ?? undefined}
      />
      <CashAdvanceRequestDialog
        open={!!viewRequest}
        onOpenChange={(o) => { if (!o) setViewRequest(null) }}
        ledger={ledger}
        existingRequest={viewRequest ?? undefined}
      />
    </div>
  )
}
