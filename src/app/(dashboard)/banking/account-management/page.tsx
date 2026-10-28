"use client"

import { useState, useMemo, useCallback } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog, DialogContent, DialogFooter, DialogTitle,
} from "@/components/ui/dialog"
import { ArrowUp, ArrowDown, Plus, Minus, XCircle, Info } from "lucide-react"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockTimeDeposits, type TimeDeposit } from "@/lib/mockData/timeDeposits.mock"
import { mockLoans, type Loan } from "@/lib/mockData/loans.mock"
import { mockCreditConfirmations } from "@/lib/mockData/creditConfirmations.mock"
import { toast } from "sonner"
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
      toast.info("Active toggle only applies to Current/Savings accounts")
      return
    }
    const list = row.currency === "USD" ? mockUSDAccounts : mockKHRAccounts
    const target = list.find((a) => a.id === row.id)
    if (target) target.isActive = !target.isActive
    setTick((t) => t + 1)
    toast.success("Account status updated")
  }

  function move(idx: number, dir: -1 | 1) {
    const next = idx + dir
    if (next < 0 || next >= rows.length) return
    // Reorder is per-list — only meaningful within a kind. Skip cross-kind moves.
    const a = rows[idx]
    const b = rows[next]
    if (a.kind !== b.kind || a.currency !== b.currency) {
      toast.info("Reorder only within the same account group")
      return
    }
    if (a.kind === "bank") {
      const list = a.currency === "USD" ? mockUSDAccounts : mockKHRAccounts
      const ai = list.findIndex((x) => x.id === a.id)
      const bi = list.findIndex((x) => x.id === b.id)
      if (ai >= 0 && bi >= 0) [list[ai], list[bi]] = [list[bi], list[ai]]
      setTick((t) => t + 1)
    } else {
      toast.info("Reorder is not available for this account type")
    }
  }

  const handleDelete = useCallback(async (row: AdminRow) => {
    const confirmed = await showConfirm(`Would you like to delete ${row.bank} ${row.accountNo}?`)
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
    setTick((t) => t + 1)
    toast.success("Account deleted")
  }, [showConfirm])

  const fmt = (currency: "USD" | "KHR", v: number) =>
    currency === "USD"
      ? `$${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      : `R${v.toLocaleString()}`

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <PageHeader
          title="Account Management"
          description="Activate, deactivate, reorder and add bank accounts"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] text-white">
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setShowOnlinePlaceholder(true)}>
              Online Account
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShowAdd(true)}>
              Manual Account
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bank</TableHead>
              <TableHead>Account No.</TableHead>
              <TableHead>Account Type</TableHead>
              <TableHead>Account Category</TableHead>
              <TableHead>Account Nickname</TableHead>
              <TableHead className="text-right">Loan Limit</TableHead>
              <TableHead>Currency</TableHead>
              <TableHead className="text-center">Active</TableHead>
              <TableHead className="w-32"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={row.id} className={!row.isActive ? "opacity-50" : ""}>
                <TableCell className="text-sm font-medium">{row.bank}</TableCell>
                <TableCell className="text-sm font-mono text-emerald-600">{row.accountNo}</TableCell>
                <TableCell className="text-sm text-emerald-600">{row.accountType}</TableCell>
                <TableCell className="text-sm text-gray-600">{row.accountCategory || "—"}</TableCell>
                <TableCell className="text-sm text-emerald-600">{row.accountNickname}</TableCell>
                <TableCell className="text-sm text-right">
                  {row.kind === "loan" ? fmt(row.currency, row.loanLimit) : "—"}
                </TableCell>
                <TableCell className="text-sm">{row.currency}</TableCell>
                <TableCell className="text-center">
                  <Switch checked={row.isActive} onCheckedChange={() => toggle(row)} disabled={row.kind !== "bank"} />
                </TableCell>
                <TableCell>
                  <div className="flex gap-1 justify-end">
                    <Button variant="ghost" size="icon" className="h-[30px] w-7 text-gray-500" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-[30px] w-7 text-gray-500" onClick={() => move(i, 1)} disabled={i === rows.length - 1}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-[30px] w-7 text-red-500 hover:text-red-600" onClick={() => handleDelete(row)}>
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Footer totals */}
      <div className="bg-gray-50 border rounded-b-lg px-4 py-3 -mt-px space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Total (KHR) · {totals.khrCount} account(s)</span>
          <span className="font-semibold">R{totals.khrSum.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Total (USD) · {totals.usdCount} account(s)</span>
          <span className="font-semibold">${totals.usdSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
        </div>
      </div>

      <NewBankAccountModal
        open={showAdd}
        onOpenChange={setShowAdd}
        onSaved={() => setTick((t) => t + 1)}
      />

      {/* WBE6032 error dialog */}
      <Dialog open={showDeleteError} onOpenChange={setShowDeleteError}>
        <DialogContent className="max-w-sm">
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500">
              <XCircle className="h-8 w-8 text-white" />
            </div>
            <DialogTitle className="text-lg font-bold">Error</DialogTitle>
            <p className="text-sm text-gray-600 leading-relaxed">
              You cannot delete the account which has credit/debit confirmation.
              Please undo credit/debit confirmation to delete.
              <br />
              <span className="text-gray-500">(Error Code : WBE6032)</span>
            </p>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => setShowDeleteError(false)}>Close</Button>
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
            <DialogTitle className="text-lg font-bold">Online Account</DialogTitle>
            <p className="text-sm text-gray-600 leading-relaxed">
              Online sync is connected via your bank&apos;s API. This requires a real backend integration and is not available in this preview.
              Please use <span className="font-medium">Manual Account</span> for now.
            </p>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => setShowOnlinePlaceholder(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
