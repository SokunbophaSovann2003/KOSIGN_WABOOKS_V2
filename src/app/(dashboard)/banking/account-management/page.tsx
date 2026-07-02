"use client"

import { useState, useMemo, useCallback, useRef, useEffect } from "react"
import { useTranslation } from "@/hooks/useTranslation"
import { useConfirmStore } from "@/stores/confirmStore"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog, DialogContent, DialogFooter, DialogTitle,
} from "@/components/ui/dialog"
import { ArrowUp, ArrowDown, Plus, CircleMinus, XCircle, Info } from "lucide-react"
import { cn } from "@/lib/utils"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockTimeDeposits, type TimeDeposit } from "@/lib/mockData/timeDeposits.mock"
import { mockLoans, type Loan } from "@/lib/mockData/loans.mock"
import { mockCreditConfirmations } from "@/lib/mockData/creditConfirmations.mock"
import { toast } from "@/lib/ui/app-toast"
import { NewBankAccountModal } from "@/components/banking/NewBankAccountModal"

interface AdminRow {
  id: string
  bank: string
  accountNo: string
  accountType: string
  accountCategory: string
  accountNickname: string
  loanLimit: number
  currency: "USD" | "KHR"
  balance: number
  isActive: boolean
  source: "manual" | "api"
  kind: "bank" | "td" | "loan"
}

function bankAccountsToRows(accounts: BankAccount[]): AdminRow[] {
  return accounts.map((a) => ({
    id: a.id,
    bank: a.bank,
    accountNo: a.accountNo,
    accountType: a.accountType,
    accountCategory: "",
    accountNickname: a.accountNickname,
    loanLimit: 0,
    currency: a.currency,
    balance: a.balance,
    isActive: a.isActive,
    source: a.inputType,
    kind: "bank",
  }))
}

function tdToRows(tds: TimeDeposit[]): AdminRow[] {
  return tds.map((t) => ({
    id: `td-${t.id}`,
    bank: t.bank,
    accountNo: t.accountNo,
    accountType: "Time Deposits",
    accountCategory: t.accountCategory,
    accountNickname: t.accountNickname,
    loanLimit: 0,
    currency: t.currency,
    balance: t.balance,
    isActive: true,
    source: "manual",
    kind: "td",
  }))
}

function loansToRows(loans: Loan[]): AdminRow[] {
  return loans.map((l) => ({
    id: `ln-${l.id}`,
    bank: l.bank,
    accountNo: l.accountNo,
    accountType: "Loan",
    accountCategory: l.accountCategory,
    accountNickname: l.accountNickname,
    loanLimit: l.loanCommitment,
    currency: l.currency,
    balance: l.loanBalance,
    isActive: true,
    source: "manual",
    kind: "loan",
  }))
}

export default function AccountManagementPage() {
  const { t } = useTranslation()
  const [tick, setTick] = useState(0)
  const [showAdd, setShowAdd] = useState(false)
  const [showOnlinePlaceholder, setShowOnlinePlaceholder] = useState(false)
  const [showDeleteError, setShowDeleteError] = useState(false)
  const showConfirm = useConfirmStore((s) => s.show)

  const rows = useMemo<AdminRow[]>(() => {
    return [
      ...bankAccountsToRows(mockUSDAccounts),
      ...bankAccountsToRows(mockKHRAccounts),
      ...tdToRows(mockTimeDeposits),
      ...loansToRows(mockLoans),
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick])

  const totals = useMemo(() => {
    const khr = rows.filter((r) => r.currency === "KHR")
    const usd = rows.filter((r) => r.currency === "USD")
    return {
      khrCount: khr.length,
      khrSum: khr.reduce((s, r) => s + r.balance, 0),
      usdCount: usd.length,
      usdSum: usd.reduce((s, r) => s + r.balance, 0),
    }
  }, [rows])

  function toggle(row: AdminRow) {
    if (row.kind !== "bank") {
      toast.info(t("banking.accountManagement.toastActiveOnlyBank"))
      return
    }
    const list = row.currency === "USD" ? mockUSDAccounts : mockKHRAccounts
    const target = list.find((a) => a.id === row.id)
    if (target) target.isActive = !target.isActive
    setTick((tk) => tk + 1)
    toast.success(t("banking.accountManagement.toastStatusUpdated"))
  }

  function move(idx: number, dir: -1 | 1) {
    const next = idx + dir
    if (next < 0 || next >= rows.length) return
    // Reorder is per-list — only meaningful within a kind. Skip cross-kind moves.
    const a = rows[idx]
    const b = rows[next]
    if (a.kind !== b.kind || a.currency !== b.currency) {
      toast.info(t("banking.accountManagement.toastReorderSameGroup"))
      return
    }
    if (a.kind === "bank") {
      const list = a.currency === "USD" ? mockUSDAccounts : mockKHRAccounts
      const ai = list.findIndex((x) => x.id === a.id)
      const bi = list.findIndex((x) => x.id === b.id)
      if (ai >= 0 && bi >= 0) [list[ai], list[bi]] = [list[bi], list[ai]]
      setTick((tk) => tk + 1)
    } else {
      toast.info(t("banking.accountManagement.toastReorderUnavailable"))
    }
  }

  const handleDelete = useCallback(async (row: AdminRow) => {
    const confirmed = await showConfirm(t("banking.accountManagement.confirmDelete", { bank: row.bank, accountNo: row.accountNo }))
    if (!confirmed) return

    // Guard: block if any credit/debit confirmations exist for this account
    const accountKey = `${row.bank} ${row.accountNo}`
    const hasConfirmations = mockCreditConfirmations.some((c) => c.accountNo === accountKey)
    if (hasConfirmations) {
      setShowDeleteError(true)
      return
    }

    if (row.kind === "bank") {
      const list = row.currency === "USD" ? mockUSDAccounts : mockKHRAccounts
      const i = list.findIndex((a) => a.id === row.id)
      if (i >= 0) list.splice(i, 1)
    } else if (row.kind === "td") {
      const realId = row.id.replace(/^td-/, "")
      const i = mockTimeDeposits.findIndex((t) => t.id === realId)
      if (i >= 0) mockTimeDeposits.splice(i, 1)
    } else if (row.kind === "loan") {
      const realId = row.id.replace(/^ln-/, "")
      const i = mockLoans.findIndex((l) => l.id === realId)
      if (i >= 0) mockLoans.splice(i, 1)
    }
    setTick((tk) => tk + 1)
    toast.success(t("banking.accountManagement.toastDeleted"))
  }, [showConfirm, t])

  const fmt = (currency: "USD" | "KHR", v: number) =>
    currency === "USD"
      ? `$${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      : `R${v.toLocaleString()}`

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
  }, [rows])

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("banking.accountManagement.title")}
        className="border-b border-gray-200 pb-4 mb-4 shrink-0"
        action={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white">
                <Plus className="h-4 w-4 mr-1" /> {t("banking.accountManagement.add")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setShowOnlinePlaceholder(true)}>
                {t("banking.accountManagement.onlineAccount")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowAdd(true)}>
                {t("banking.accountManagement.manualAccount")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      {/* Table — shared list-table concept (matches Account Inquiry) */}
      <div className="relative bg-white rounded-md border overflow-hidden flex flex-col min-h-0 flex-1">
        <div ref={scrollRef} className="overflow-auto flex-1 min-h-0" style={{ WebkitOverflowScrolling: "touch" }}>
          <table ref={tableRef} className="w-full caption-bottom text-sm" style={{ minWidth: "max-content" }}>
            <thead>
              <tr className="border-b">
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountManagement.colBank")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountManagement.colAccountNo")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountManagement.colAccountType")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountManagement.colAccountCategory")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountManagement.colAccountNickname")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-right align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountManagement.colLoanLimit")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("reports.common.colCurrency")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-center align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountManagement.colActive")}</th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle bg-[#ecedef] w-32"></th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {rows.map((row, i) => (
                <tr key={row.id} className={cn("border-b border-gray-100 hover:bg-[#f2f9ff]", !row.isActive && "opacity-50")}>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap font-medium text-gray-700">{row.bank}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap font-mono text-emerald-600">{row.accountNo}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-emerald-600">{row.accountType}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-gray-600">{row.accountCategory || "—"}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-emerald-600">{row.accountNickname}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-right font-mono text-gray-700">
                    {row.kind === "loan" ? fmt(row.currency, row.loanLimit) : "—"}
                  </td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-gray-700">{row.currency}</td>
                  <td className="px-2 py-3 align-middle text-center">
                    <Switch checked={row.isActive} onCheckedChange={() => toggle(row)} disabled={row.kind !== "bank"} />
                  </td>
                  <td className="px-2 py-3 align-middle">
                    <div className="flex gap-1 justify-end">
                      <Button variant="ghost" size="icon" className="h-[30px] w-7 text-gray-500" onClick={() => move(i, -1)} disabled={i === 0}>
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-[30px] w-7 text-gray-500" onClick={() => move(i, 1)} disabled={i === rows.length - 1}>
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-[30px] w-8 text-red-500 hover:text-red-600 [&_svg]:!size-5" onClick={() => handleDelete(row)}>
                        <CircleMinus className="h-5 w-5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            {/* Spacer pushes the sticky total rows to the bottom of the scroll area */}
            <tbody aria-hidden="true">
              <tr ref={spacerRef} style={{ height: 0 }}>
                <td colSpan={9} style={{ padding: 0, border: "none" }} />
              </tr>
            </tbody>
            {/* Sticky in-table total rows */}
            <tfoot style={{ position: "sticky", bottom: 0, zIndex: 10 }}>
              <tr className="border-t border-gray-200">
                <td colSpan={9} className="py-3 px-2" style={{ backgroundColor: "#f9fafb" }}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-500">{t("banking.accountManagement.totalKhrAccounts", { count: totals.khrCount })}</span>
                    <span className="font-semibold text-gray-900 font-mono">R{totals.khrSum.toLocaleString()}</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td colSpan={9} className="py-3 px-2" style={{ backgroundColor: "#f9fafb" }}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-500">{t("banking.accountManagement.totalUsdAccounts", { count: totals.usdCount })}</span>
                    <span className="font-semibold text-gray-900 font-mono">${totals.usdSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <NewBankAccountModal
        open={showAdd}
        onOpenChange={setShowAdd}
        onSaved={() => setTick((tk) => tk + 1)}
      />

      {/* WBE6032 error dialog */}
      <Dialog open={showDeleteError} onOpenChange={setShowDeleteError}>
        <DialogContent className="max-w-sm">
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500">
              <XCircle className="h-8 w-8 text-white" />
            </div>
            <DialogTitle className="text-lg font-bold">{t("banking.accountManagement.errorTitle")}</DialogTitle>
            <p className="text-sm text-gray-600 leading-relaxed">
              {t("banking.accountManagement.deleteErrorBody")}
              <br />
              <span className="text-gray-500">{t("banking.accountManagement.errorCodeWbe6032")}</span>
            </p>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => setShowDeleteError(false)}>{t("common.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Online Account placeholder */}
      <Dialog open={showOnlinePlaceholder} onOpenChange={setShowOnlinePlaceholder}>
        <DialogContent className="max-w-sm">
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-500">
              <Info className="h-8 w-8 text-white" />
            </div>
            <DialogTitle className="text-lg font-bold">{t("banking.accountManagement.onlineAccount")}</DialogTitle>
            <p className="text-sm text-gray-600 leading-relaxed">
              {t("banking.accountManagement.onlinePlaceholderPrefix")}{" "}
              <span className="font-medium">{t("banking.accountManagement.manualAccount")}</span>{" "}
              {t("banking.accountManagement.onlinePlaceholderSuffix")}
            </p>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => setShowOnlinePlaceholder(false)}>{t("common.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
