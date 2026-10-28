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
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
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

export default function DailyCashPage() {
  const [asOfInput, setAsOfInput] = useState<string>(todayIso())
  const [currencyInput, setCurrencyInput] = useState<CurrencyFilter>("all")
  const [applied, setApplied] = useState<{ asOf: string; currency: CurrencyFilter }>({
    asOf: todayIso(),
    currency: "all",
  })

  const cashBookEntries = useCashBookStore((s) => s.entries)

  /** Cash position from cash book — opening, debits in period, credits in period, closing balance. */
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
    const all = [...mockUSDAccounts, ...mockKHRAccounts].filter((a) => a.isActive)
    return {
      currents: all.filter((a) => a.accountType.startsWith("Current")),
      savings: all.filter((a) => a.accountType.startsWith("Savings")),
    }
  }, [])

  /** Apply currency filter to a row. */
  function inCurrency(c: "USD" | "KHR") {
    return applied.currency === "all" || applied.currency === c
  }

  // Section totals (per-currency)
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
    setApplied({ asOf: asOfInput, currency: currencyInput })
  }

  function handleExport() {
    const rows: Record<string, unknown>[] = []
    rows.push({ Section: "Cash", Type: "Cash", Currency: "KHR", Balance: cashPosition.khr.balance })
    rows.push({ Section: "Cash", Type: "Cash", Currency: "USD", Balance: cashPosition.usd.balance })
    accounts.currents.forEach((a) => {
      rows.push({ Section: "Current Accounts", Bank: a.bank, "Account No.": a.accountNo, Currency: a.currency, Balance: a.balance })
    })
    accounts.savings.forEach((a) => {
      rows.push({ Section: "Savings Accounts", Bank: a.bank, "Account No.": a.accountNo, Currency: a.currency, Balance: a.balance })
    })
    mockTimeDeposits.forEach((t) => {
      rows.push({ Section: "Time Deposits", Bank: t.bank, "Account No.": t.accountNo, "Deposit Title": t.depositTitle, "Maturity Date": t.maturityDate, Currency: t.currency, Balance: t.balance })
    })
    mockLoans.forEach((l) => {
      rows.push({ Section: "Loan", Bank: l.bank, "Account No.": l.accountNo, "Loan Title": l.loanTitle, "Maturity Date": l.maturityDate, Currency: l.currency, Balance: l.loanBalance })
    })
    exportToExcel(rows, `daily_cash_${format(new Date(), "dd-MM-yyyy")}.xlsx`, "Daily Cash")
  }

  function handlePrint() {
    printTable("Daily Cash", `As of ${formatAsOf(applied.asOf)}`)
  }

  const showKhrTotal = applied.currency === "all" || applied.currency === "KHR"
  const showUsdTotal = applied.currency === "all" || applied.currency === "USD"

  return (
    <div>
      {/* Page header */}
      <div className="flex items-start justify-between mb-4">
        <h1 className="text-xl font-semibold text-gray-800">Daily Cash</h1>
        <Link href="/reports">
          <Button variant="outline" size="sm" className="text-xs">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
          </Button>
        </Link>
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-4 mb-4 pb-4 border-b">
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
        <Button
          size="sm"
          variant="outline"
          className="ml-auto h-[30px] text-xs"
          onClick={handleSearch}
        >
          <Search className="h-3.5 w-3.5 mr-1" /> Search
        </Button>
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

      {/* Centered title + context */}
      <div className="text-center mb-2">
        <h2 className="text-2xl font-semibold text-gray-800">Daily Cash</h2>
      </div>
      <div className="border rounded-md px-4 py-2 mb-6 text-sm">
        <span className="font-semibold">As of</span> {formatAsOf(applied.asOf)}{" "}
        <span className="font-semibold ml-3">Currency :</span>{" "}
        {applied.currency === "all" ? "All" : applied.currency}
      </div>

      {/* KHR Total summary table */}
      {showKhrTotal && (
        <div className="mb-6">
          <p className="text-sm mb-2">
            <span className="font-medium text-gray-700">KHR Total</span>{" "}
            <span className="ml-2 text-gray-600">: {fmtKhr(totals.khr.total)}</span>
          </p>
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-sm font-bold text-center">Cash</TableHead>
                  <TableHead className="text-sm font-bold text-center">Current Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Savings Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Time Deposits</TableHead>
                  <TableHead className="text-sm font-bold text-right">Loan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.cash)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.current)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.savings)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtKhr(totals.khr.td)}</TableCell>
                  <TableCell className="text-sm text-right">{fmtKhr(totals.khr.loan)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* USD Total summary table */}
      {showUsdTotal && (
        <div className="mb-6">
          <p className="text-sm mb-2">
            <span className="font-medium text-gray-700">USD Total</span>{" "}
            <span className="ml-2 text-gray-600">: {fmtUsd(totals.usd.total)}</span>
          </p>
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-sm font-bold text-center">Cash</TableHead>
                  <TableHead className="text-sm font-bold text-center">Current Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Savings Accounts</TableHead>
                  <TableHead className="text-sm font-bold text-center">Time Deposits</TableHead>
                  <TableHead className="text-sm font-bold text-right">Loan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.cash)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.current)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.savings)}</TableCell>
                  <TableCell className="text-sm text-center">{fmtUsd(totals.usd.td)}</TableCell>
                  <TableCell className="text-sm text-right">{fmtUsd(totals.usd.loan)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Cash detail */}
      <Section title="Cash">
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
            {showKhrTotal && (
              <TableRow>
                <TableCell className="text-sm">Cash</TableCell>
                <TableCell className="text-sm">KHR</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(cashPosition.khr.opening)}</TableCell>
                <TableCell className="text-sm text-right">{cashPosition.khr.debitCount}</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(cashPosition.khr.debit)}</TableCell>
                <TableCell className="text-sm text-right">{cashPosition.khr.creditCount}</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(cashPosition.khr.credit)}</TableCell>
                <TableCell className="text-sm text-right font-medium">{fmtKhr(cashPosition.khr.balance)}</TableCell>
              </TableRow>
            )}
            {showUsdTotal && (
              <TableRow>
                <TableCell className="text-sm">Cash</TableCell>
                <TableCell className="text-sm">USD</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(cashPosition.usd.opening)}</TableCell>
                <TableCell className="text-sm text-right">{cashPosition.usd.debitCount}</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(cashPosition.usd.debit)}</TableCell>
                <TableCell className="text-sm text-right">{cashPosition.usd.creditCount}</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(cashPosition.usd.credit)}</TableCell>
                <TableCell className="text-sm text-right font-medium">{fmtUsd(cashPosition.usd.balance)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>

      {/* Current Accounts detail */}
      <Section title="Current Accounts">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">Bank</TableHead>
              <TableHead className="text-sm font-bold">Account No.</TableHead>
              <TableHead className="text-sm font-bold">Currency</TableHead>
              <TableHead className="text-sm font-bold text-right">No. of Debits</TableHead>
              <TableHead className="text-sm font-bold text-right">Debit</TableHead>
              <TableHead className="text-sm font-bold text-right">No. of Credits</TableHead>
              <TableHead className="text-sm font-bold text-right">Credit</TableHead>
              <TableHead className="text-sm font-bold text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.currents.filter((a) => inCurrency(a.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-sm text-gray-400 py-4">No current accounts</TableCell>
              </TableRow>
            ) : (
              accounts.currents.filter((a) => inCurrency(a.currency)).map((a) => {
                const f = a.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={a.id}>
                    <TableCell className="text-sm">{a.bank}</TableCell>
                    <TableCell className="text-sm font-mono">{a.accountNo}</TableCell>
                    <TableCell className="text-sm">{a.currency}</TableCell>
                    <TableCell className="text-sm text-right">0</TableCell>
                    <TableCell className="text-sm text-right">{f(0)}</TableCell>
                    <TableCell className="text-sm text-right">0</TableCell>
                    <TableCell className="text-sm text-right">{f(0)}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{f(a.balance)}</TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Section>

      {/* Savings Accounts detail */}
      <Section title="Savings Accounts">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">Bank</TableHead>
              <TableHead className="text-sm font-bold">Account No.</TableHead>
              <TableHead className="text-sm font-bold">Currency</TableHead>
              <TableHead className="text-sm font-bold text-right">No. of Debits</TableHead>
              <TableHead className="text-sm font-bold text-right">Debit</TableHead>
              <TableHead className="text-sm font-bold text-right">No. of Credits</TableHead>
              <TableHead className="text-sm font-bold text-right">Credit</TableHead>
              <TableHead className="text-sm font-bold text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.savings.filter((a) => inCurrency(a.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-sm text-gray-400 py-4">No savings accounts</TableCell>
              </TableRow>
            ) : (
              accounts.savings.filter((a) => inCurrency(a.currency)).map((a) => {
                const f = a.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={a.id}>
                    <TableCell className="text-sm">{a.bank}</TableCell>
                    <TableCell className="text-sm font-mono">{a.accountNo}</TableCell>
                    <TableCell className="text-sm">{a.currency}</TableCell>
                    <TableCell className="text-sm text-right">0</TableCell>
                    <TableCell className="text-sm text-right">{f(0)}</TableCell>
                    <TableCell className="text-sm text-right">0</TableCell>
                    <TableCell className="text-sm text-right">{f(0)}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{f(a.balance)}</TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Section>

      {/* Time Deposits detail (different columns) */}
      <Section title="Time Deposits">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">Bank</TableHead>
              <TableHead className="text-sm font-bold">Account No.</TableHead>
              <TableHead className="text-sm font-bold">Deposit Title</TableHead>
              <TableHead className="text-sm font-bold">Maturity Date</TableHead>
              <TableHead className="text-sm font-bold">Currency</TableHead>
              <TableHead className="text-sm font-bold text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockTimeDeposits.filter((t) => inCurrency(t.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-gray-400 py-4">No time deposits</TableCell>
              </TableRow>
            ) : (
              mockTimeDeposits.filter((t) => inCurrency(t.currency)).map((t) => {
                const f = t.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm">{t.bank}</TableCell>
                    <TableCell className="text-sm font-mono">{t.accountNo}</TableCell>
                    <TableCell className="text-sm">{t.depositTitle || ""}</TableCell>
                    <TableCell className="text-sm">{t.maturityDate}</TableCell>
                    <TableCell className="text-sm">{t.currency}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{f(t.balance)}</TableCell>
                  </TableRow>
                )
              })
            )}
            {showKhrTotal && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={5} className="text-sm">Total (KHR)</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(totals.khr.td)}</TableCell>
              </TableRow>
            )}
            {showUsdTotal && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={5} className="text-sm">Total (USD)</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(totals.usd.td)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>

      {/* Loan detail */}
      <Section title="Loan">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">Bank</TableHead>
              <TableHead className="text-sm font-bold">Account No.</TableHead>
              <TableHead className="text-sm font-bold">Loan Title</TableHead>
              <TableHead className="text-sm font-bold">Maturity Date</TableHead>
              <TableHead className="text-sm font-bold">Currency</TableHead>
              <TableHead className="text-sm font-bold text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockLoans.filter((l) => inCurrency(l.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-gray-400 py-4">No loans</TableCell>
              </TableRow>
            ) : (
              mockLoans.filter((l) => inCurrency(l.currency)).map((l) => {
                const f = l.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={l.id}>
                    <TableCell className="text-sm">{l.bank}</TableCell>
                    <TableCell className="text-sm font-mono">{l.accountNo}</TableCell>
                    <TableCell className="text-sm">{l.loanTitle || ""}</TableCell>
                    <TableCell className="text-sm">{l.maturityDate}</TableCell>
                    <TableCell className="text-sm">{l.currency}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{f(l.loanBalance)}</TableCell>
                  </TableRow>
                )
              })
            )}
            {showKhrTotal && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={5} className="text-sm">Total (KHR)</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(totals.khr.loan)}</TableCell>
              </TableRow>
            )}
            {showUsdTotal && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={5} className="text-sm">Total (USD)</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(totals.usd.loan)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <p className="text-sm text-gray-700 mb-2">{title}</p>
      <div className="border rounded-md overflow-hidden">
        {children}
      </div>
    </div>
  )
}
