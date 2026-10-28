"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Search, Download, Printer } from "lucide-react"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockTimeDeposits } from "@/lib/mockData/timeDeposits.mock"
import { mockLoans } from "@/lib/mockData/loans.mock"
import { useCashBookStore } from "@/stores/cashBookStore"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"

type CurrencyFilter = "all" | "USD" | "KHR"

function fmtKhr(v: number) {
  return `R${v.toLocaleString("en-US", { minimumFractionDigits: 0 })}`
}
function fmtUsd(v: number) {
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
function todayIso() {
  return new Date().toISOString().split("T")[0]
}
function formatAsOf(iso: string) {
  if (!iso) return ""
  const [y, m, d] = iso.split("-")
  return `${d}-${m}-${y}`
}

export default function DailyFinancialPage() {
  const [asOfInput, setAsOfInput] = useState<string>(todayIso())
  const [currencyInput, setCurrencyInput] = useState<CurrencyFilter>("all")
  const [showNicknameInput, setShowNicknameInput] = useState(true)
  const [activeOnlyInput, setActiveOnlyInput] = useState(true)
  const [includeInternalInput, setIncludeInternalInput] = useState(true)

  const [applied, setApplied] = useState({
    asOf: todayIso(),
    currency: "all" as CurrencyFilter,
    showNickname: true,
    activeOnly: true,
    includeInternal: true,
  })

  const cashBookEntries = useCashBookStore((s) => s.entries)

  const cashPosition = useMemo(() => {
    function compute(currency: "USD" | "KHR") {
      const sorted = [...cashBookEntries]
        .filter((e) => e.currency === currency)
        .sort((a, b) => a.date.localeCompare(b.date))

      const opening = sorted.find((e) => e.entryType === "opening_balance")?.balance ?? 0
      let debit = 0, credit = 0, debitCount = 0, creditCount = 0
      for (const e of sorted) {
        if (e.entryType !== "debit" && e.entryType !== "credit") continue
        if (e.date > applied.asOf) continue
        debit += e.debit
        credit += e.credit
        if (e.debit > 0) debitCount++
        if (e.credit > 0) creditCount++
      }
      const balance = opening + credit - debit
      return { opening, debit, credit, debitCount, creditCount, balance }
    }
    return { khr: compute("KHR"), usd: compute("USD") }
  }, [cashBookEntries, applied.asOf])

  const accounts = useMemo(() => {
    const filterActive = (a: BankAccount) => (applied.activeOnly ? a.isActive : true)
    const all = [...mockUSDAccounts, ...mockKHRAccounts].filter(filterActive)
    return {
      currents: all.filter((a) => a.accountType.startsWith("Current")),
      savings: all.filter((a) => a.accountType.startsWith("Savings")),
    }
  }, [applied.activeOnly])

  function inCurrency(c: "USD" | "KHR") {
    return applied.currency === "all" || applied.currency === c
  }

  const totals = useMemo(() => {
    const sum = (currency: "USD" | "KHR") => {
      const cash = currency === "USD" ? cashPosition.usd.balance : cashPosition.khr.balance
      const current = accounts.currents
        .filter((a) => a.currency === currency)
        .reduce((s, a) => s + a.balance, 0)
      const savings = accounts.savings
        .filter((a) => a.currency === currency)
        .reduce((s, a) => s + a.balance, 0)
      const td = mockTimeDeposits
        .filter((t) => t.currency === currency)
        .reduce((s, t) => s + t.balance, 0)
      const loan = mockLoans
        .filter((l) => l.currency === currency)
        .reduce((s, l) => s + l.loanBalance, 0)
      return { cash, current, savings, td, loan, total: cash + current + savings + td + loan }
    }
    return { khr: sum("KHR"), usd: sum("USD") }
  }, [accounts, cashPosition])

  function handleSearch() {
    setApplied({
      asOf: asOfInput,
      currency: currencyInput,
      showNickname: showNicknameInput,
      activeOnly: activeOnlyInput,
      includeInternal: includeInternalInput,
    })
  }

  function handleExport() {
    const rows: Record<string, unknown>[] = []
    rows.push({ Section: "Cash", Type: "Cash", Currency: "KHR", Balance: cashPosition.khr.balance })
    rows.push({ Section: "Cash", Type: "Cash", Currency: "USD", Balance: cashPosition.usd.balance })
    accounts.currents.forEach((a) => {
      rows.push({ Section: "Current Accounts", Bank: a.bank, "Account No.": a.accountNo, "Account Nickname": a.accountNickname, Currency: a.currency, Balance: a.balance })
    })
    accounts.savings.forEach((a) => {
      rows.push({ Section: "Savings Accounts", Bank: a.bank, "Account No.": a.accountNo, "Account Nickname": a.accountNickname, Currency: a.currency, Balance: a.balance })
    })
    mockTimeDeposits.forEach((t) => {
      rows.push({ Section: "Time Deposit", Bank: t.bank, "Account No.": t.accountNo, "Account Nickname": t.accountNickname, "Deposit Title": t.depositTitle, "Maturity Date": t.maturityDate, Currency: t.currency, Balance: t.balance })
    })
    mockLoans.forEach((l) => {
      rows.push({ Section: "Loan", Bank: l.bank, "Account No.": l.accountNo, "Account Nickname": l.accountNickname, "Loan Title": l.loanTitle, "Maturity Date": l.maturityDate, Currency: l.currency, "Line of Credit": l.loanCommitment, Balance: l.loanBalance })
    })
    exportToExcel(rows, `daily_financial_${format(new Date(), "dd-MM-yyyy")}.xlsx`, "Daily Financial")
  }

  function handlePrint() {
    printTable("Daily Financial", `As of ${formatAsOf(applied.asOf)}`)
  }

  const showKhr = applied.currency === "all" || applied.currency === "KHR"
  const showUsd = applied.currency === "all" || applied.currency === "USD"
  const showNick = applied.showNickname
  const showInt = applied.includeInternal

  return (
    <div>
      {/* Page header */}
      <div className="flex items-start justify-between mb-4">
        <h1 className="text-xl font-semibold text-gray-800">Daily Financial</h1>
        <Link href="/reports">
          <Button variant="outline" size="sm" className="text-xs">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
          </Button>
        </Link>
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 pb-4 border-b">
        <div className="flex items-center gap-2">
          <Label className="text-sm text-gray-600">As of</Label>
          <Input
            type="date"
            value={asOfInput}
            onChange={(e) => setAsOfInput(e.target.value)}
            className="w-40"
          />
        </div>
        <div className="flex items-center gap-3">
          <Label className="text-sm text-gray-600">Currency</Label>
          {(["all", "USD", "KHR"] as const).map((c) => (
            <label key={c} className="flex items-center gap-1.5 cursor-pointer text-sm">
              <input
                type="radio"
                name="currency"
                checked={currencyInput === c}
                onChange={() => setCurrencyInput(c)}
                className="accent-blue-600"
              />
              {c === "all" ? "All" : c}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 ml-auto">
          <label className="flex items-center gap-1.5 cursor-pointer text-sm whitespace-nowrap">
            <input
              type="checkbox"
              checked={showNicknameInput}
              onChange={(e) => setShowNicknameInput(e.target.checked)}
              className="accent-blue-600"
            />
            Show account nickname
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-sm whitespace-nowrap">
            <input
              type="checkbox"
              checked={activeOnlyInput}
              onChange={(e) => setActiveOnlyInput(e.target.checked)}
              className="accent-blue-600"
            />
            Show active accounts only
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-sm whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeInternalInput}
              onChange={(e) => setIncludeInternalInput(e.target.checked)}
              className="accent-blue-600"
            />
            Include internal transfers
          </label>
          <Button size="sm" variant="outline" className="h-[30px] text-xs" onClick={handleSearch}>
            <Search className="h-3.5 w-3.5 mr-1" /> Search
          </Button>
        </div>
      </div>

      {/* Right-aligned Excel + Print */}
      <div className="flex items-center justify-end gap-2 mb-2">
        <button
          type="button"
          onClick={handleExport}
          className="text-emerald-600 hover:text-emerald-700"
          title="Export Excel"
        >
          <Download className="h-5 w-5" />
        </button>
        <span className="text-gray-300">|</span>
        <button
          type="button"
          onClick={handlePrint}
          className="text-gray-500 hover:text-gray-700"
          title="Print"
        >
          <Printer className="h-5 w-5" />
        </button>
      </div>

      {/* Centered title + summary */}
      <div className="text-center mb-2">
        <h2 className="text-2xl font-semibold text-gray-800">Daily Financial</h2>
      </div>
      <div className="border rounded-md px-4 py-2 mb-6 text-sm">
        <span className="font-semibold">As of</span> {formatAsOf(applied.asOf)}{" "}
        <span className="font-semibold ml-3">Currency</span>{" "}
        {applied.currency === "all" ? "All" : applied.currency}
      </div>

      {/* Financial Status — KHR */}
      {showKhr && (
        <div className="mb-6">
          <SectionHeader>
            <span className="font-semibold">Financial Status</span>
            <span className="ml-4 text-gray-600">KHR Total <span className="font-semibold ml-1">{fmtKhr(totals.khr.total)}</span></span>
          </SectionHeader>
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-sm font-bold text-center">Current Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Savings Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Cash</TableHead>
                  <TableHead className="text-sm font-bold text-center">Time Deposits</TableHead>
                  <TableHead className="text-sm font-bold text-right">Loan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.current)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.savings)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.cash)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.td)}</TableCell>
                  <TableCell className="text-sm text-right">{totals.khr.loan === 0 ? "" : fmtKhr(totals.khr.loan)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Financial Status — USD */}
      {showUsd && (
        <div className="mb-6">
          <SectionHeader>
            <span className="font-semibold">Financial Status</span>
            <span className="ml-4 text-gray-600">USD Total <span className="font-semibold ml-1">{fmtUsd(totals.usd.total)}</span></span>
          </SectionHeader>
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-sm font-bold text-center">Current Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Savings Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Cash</TableHead>
                  <TableHead className="text-sm font-bold text-center">Time Deposits</TableHead>
                  <TableHead className="text-sm font-bold text-right">Loan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.current)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.savings)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.cash)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.td)}</TableCell>
                  <TableCell className="text-sm text-right">{totals.usd.loan === 0 ? "" : fmtUsd(totals.usd.loan)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Current Accounts */}
      <BankAccountSection
        title="Current Accounts"
        accounts={accounts.currents.filter((a) => inCurrency(a.currency))}
        showNick={showNick}
        showInt={showInt}
        showKhr={showKhr}
        showUsd={showUsd}
        khrTotal={totals.khr.current}
        usdTotal={totals.usd.current}
      />

      {/* Savings Accounts */}
      <BankAccountSection
        title="Savings Accounts"
        accounts={accounts.savings.filter((a) => inCurrency(a.currency))}
        showNick={showNick}
        showInt={showInt}
        showKhr={showKhr}
        showUsd={showUsd}
        khrTotal={totals.khr.savings}
        usdTotal={totals.usd.savings}
      />

      {/* Cash */}
      <div className="mb-6">
        <SectionHeader><span className="font-semibold">Cash</span></SectionHeader>
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="text-sm font-bold">Type</TableHead>
                <TableHead className="text-sm font-bold">Currency</TableHead>
                <TableHead className="text-sm font-bold text-right">Opening Balance</TableHead>
                <TableHead className="text-sm font-bold text-right">No. of Debits</TableHead>
                <TableHead className="text-sm font-bold text-right">Debit</TableHead>
                <TableHead className="text-sm font-bold text-right">No. of Credits</TableHead>
                <TableHead className="text-sm font-bold text-right">Credit</TableHead>
                <TableHead className="text-sm font-bold text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {showKhr && (
                <TableRow>
                  <TableCell className="text-sm">Cash</TableCell>
                  <TableCell className="text-sm">KHR</TableCell>
                  <TableCell className="text-sm text-right">{fmtKhr(cashPosition.khr.opening)}</TableCell>
                  <TableCell className="text-sm text-right">{cashPosition.khr.debitCount}</TableCell>
                  <TableCell className="text-sm text-right">{fmtKhr(cashPosition.khr.debit)}</TableCell>
                  <TableCell className="text-sm text-right">{cashPosition.khr.creditCount}</TableCell>
                  <TableCell className="text-sm text-right">{fmtKhr(cashPosition.khr.credit)}</TableCell>
                  <TableCell className="text-sm text-right font-medium underline">{fmtKhr(cashPosition.khr.balance)}</TableCell>
                </TableRow>
              )}
              {showUsd && (
                <TableRow>
                  <TableCell className="text-sm">Cash</TableCell>
                  <TableCell className="text-sm">USD</TableCell>
                  <TableCell className="text-sm text-right">{fmtUsd(cashPosition.usd.opening)}</TableCell>
                  <TableCell className="text-sm text-right">{cashPosition.usd.debitCount}</TableCell>
                  <TableCell className="text-sm text-right">{fmtUsd(cashPosition.usd.debit)}</TableCell>
                  <TableCell className="text-sm text-right">{cashPosition.usd.creditCount}</TableCell>
                  <TableCell className="text-sm text-right">{fmtUsd(cashPosition.usd.credit)}</TableCell>
                  <TableCell className="text-sm text-right font-medium underline">{fmtUsd(cashPosition.usd.balance)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Time Deposit */}
      <div className="mb-6">
        <SectionHeader><span className="font-semibold">Time Deposit</span></SectionHeader>
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="text-sm font-bold">Bank</TableHead>
                <TableHead className="text-sm font-bold">Account No.</TableHead>
                {showNick && <TableHead className="text-sm font-bold">Account Nickname</TableHead>}
                <TableHead className="text-sm font-bold">Deposit Title</TableHead>
                <TableHead className="text-sm font-bold">Maturity Date</TableHead>
                <TableHead className="text-sm font-bold">Currency</TableHead>
                <TableHead className="text-sm font-bold text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockTimeDeposits.filter((t) => inCurrency(t.currency)).map((t) => {
                const f = t.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm underline">{t.bank}</TableCell>
                    <TableCell className="text-sm font-mono underline">{t.accountNo}</TableCell>
                    {showNick && <TableCell className="text-sm underline">{t.accountNickname}</TableCell>}
                    <TableCell className="text-sm">{t.depositTitle || ""}</TableCell>
                    <TableCell className="text-sm">{t.maturityDate}</TableCell>
                    <TableCell className="text-sm">{t.currency}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{f(t.balance)}</TableCell>
                  </TableRow>
                )
              })}
              {showKhr && (
                <TableRow className="bg-gray-50/60 font-semibold">
                  <TableCell colSpan={showNick ? 6 : 5} className="text-sm">Total (KHR)</TableCell>
                  <TableCell className="text-sm text-right">{fmtKhr(totals.khr.td)}</TableCell>
                </TableRow>
              )}
              {showUsd && (
                <TableRow className="bg-gray-50/60 font-semibold">
                  <TableCell colSpan={showNick ? 6 : 5} className="text-sm">Total (USD)</TableCell>
                  <TableCell className="text-sm text-right">{fmtUsd(totals.usd.td)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Loan */}
      <div className="mb-6">
        <SectionHeader><span className="font-semibold">Loan</span></SectionHeader>
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="text-sm font-bold">Bank</TableHead>
                <TableHead className="text-sm font-bold">Account No.</TableHead>
                {showNick && <TableHead className="text-sm font-bold">Account Nickname</TableHead>}
                <TableHead className="text-sm font-bold">Loan Title</TableHead>
                <TableHead className="text-sm font-bold">Maturity Date</TableHead>
                <TableHead className="text-sm font-bold">Currency</TableHead>
                <TableHead className="text-sm font-bold text-right">Line of Credit</TableHead>
                <TableHead className="text-sm font-bold text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockLoans.filter((l) => inCurrency(l.currency)).map((l) => {
                const f = l.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={l.id}>
                    <TableCell className="text-sm underline">{l.bank}</TableCell>
                    <TableCell className="text-sm font-mono underline">{l.accountNo}</TableCell>
                    {showNick && <TableCell className="text-sm underline">{l.accountNickname}</TableCell>}
                    <TableCell className="text-sm">{l.loanTitle || ""}</TableCell>
                    <TableCell className="text-sm">{l.maturityDate}</TableCell>
                    <TableCell className="text-sm">{l.currency}</TableCell>
                    <TableCell className="text-sm text-right">{f(l.loanCommitment)}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{f(l.loanBalance)}</TableCell>
                  </TableRow>
                )
              })}
              {showKhr && (
                <TableRow className="bg-gray-50/60 font-semibold">
                  <TableCell colSpan={showNick ? 7 : 6} className="text-sm">Total (KHR)</TableCell>
                  <TableCell className="text-sm text-right">{fmtKhr(totals.khr.loan)}</TableCell>
                </TableRow>
              )}
              {showUsd && (
                <TableRow className="bg-gray-50/60 font-semibold">
                  <TableCell colSpan={showNick ? 7 : 6} className="text-sm">Total (USD)</TableCell>
                  <TableCell className="text-sm text-right">{fmtUsd(totals.usd.loan)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-2 text-sm">
      <span className="inline-block w-1 h-4 bg-blue-500 rounded-sm" />
      {children}
    </div>
  )
}

function BankAccountSection({
  title, accounts, showNick, showInt, showKhr, showUsd, khrTotal, usdTotal,
}: {
  title: string
  accounts: BankAccount[]
  showNick: boolean
  showInt: boolean
  showKhr: boolean
  showUsd: boolean
  khrTotal: number
  usdTotal: number
}) {
  // Column count for footer colspan: Bank+Account+(Nickname?)+Currency+Debits/Debit+(Internal x2)+Credits/Credit+(Internal x2)
  // Footer should span everything before Balance
  const balanceColIdx = 4 + (showNick ? 1 : 0) + 2 + (showInt ? 2 : 0) + 2 + (showInt ? 2 : 0)
  // Bank, Account No., (Nickname), Currency, NoDebits, Debit, (NoIntDebits, IntDebit), NoCredits, Credit, (NoIntCredits, IntCredit), Balance
  const totalCols = 4 + (showNick ? 1 : 0) + 2 + (showInt ? 2 : 0) + 2 + (showInt ? 2 : 0) + 1
  const footerColspan = totalCols - 1
  // Suppress unused warning
  void balanceColIdx

  return (
    <div className="mb-6">
      <SectionHeader><span className="font-semibold">{title}</span></SectionHeader>
      <div className="border rounded-md overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">Bank</TableHead>
              <TableHead className="text-sm font-bold">Account No.</TableHead>
              {showNick && <TableHead className="text-sm font-bold">Account Nickname</TableHead>}
              <TableHead className="text-sm font-bold">Currency</TableHead>
              <TableHead className="text-sm font-bold text-right">No. of Debits</TableHead>
              <TableHead className="text-sm font-bold text-right">Debit</TableHead>
              {showInt && <TableHead className="text-sm font-bold text-right">No. of Internal Debits</TableHead>}
              {showInt && <TableHead className="text-sm font-bold text-right">Internal Debit</TableHead>}
              <TableHead className="text-sm font-bold text-right">No. of Credits</TableHead>
              <TableHead className="text-sm font-bold text-right">Credit</TableHead>
              {showInt && <TableHead className="text-sm font-bold text-right">No. of Internal Credits</TableHead>}
              {showInt && <TableHead className="text-sm font-bold text-right">Internal Credit</TableHead>}
              <TableHead className="text-sm font-bold text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={totalCols} className="text-center text-sm text-gray-400 py-4">No accounts</TableCell>
              </TableRow>
            ) : (
              accounts.map((a) => {
                const f = a.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={a.id}>
                    <TableCell className="text-sm underline">{a.bank}</TableCell>
                    <TableCell className="text-sm font-mono underline">{a.accountNo}</TableCell>
                    {showNick && <TableCell className="text-sm underline">{a.accountNickname}</TableCell>}
                    <TableCell className="text-sm">{a.currency}</TableCell>
                    <TableCell className="text-sm text-right">0</TableCell>
                    <TableCell className="text-sm text-right">{f(0)}</TableCell>
                    {showInt && <TableCell className="text-sm text-right">0</TableCell>}
                    {showInt && <TableCell className="text-sm text-right">{f(0)}</TableCell>}
                    <TableCell className="text-sm text-right">0</TableCell>
                    <TableCell className="text-sm text-right">{f(0)}</TableCell>
                    {showInt && <TableCell className="text-sm text-right">0</TableCell>}
                    {showInt && <TableCell className="text-sm text-right">{f(0)}</TableCell>}
                    <TableCell className="text-sm text-right font-medium">{f(a.balance)}</TableCell>
                  </TableRow>
                )
              })
            )}
            {showKhr && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={footerColspan} className="text-sm">Total(KHR)</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(khrTotal)}</TableCell>
              </TableRow>
            )}
            {showUsd && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={footerColspan} className="text-sm">Total(USD)</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(usdTotal)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
