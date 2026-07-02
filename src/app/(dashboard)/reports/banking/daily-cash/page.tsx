"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { DatePicker } from "@/components/shared/DatePicker"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ArrowLeft, FileSpreadsheet, Printer, Search } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { mockTimeDeposits } from "@/lib/mockData/timeDeposits.mock"
import { mockLoans } from "@/lib/mockData/loans.mock"
import { useCashBookStore } from "@/stores/cashBookStore"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"
import { useTranslation } from "@/hooks/useTranslation"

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
  const { t } = useTranslation()
  const [asOfInput, setAsOfInput] = useState<string>(todayIso())
  const [currencyInput, setCurrencyInput] = useState<CurrencyFilter>("all")
  const [applied, setApplied] = useState<{ asOf: string; currency: CurrencyFilter }>({
    asOf: todayIso(),
    currency: "all",
  })
  // Report is gated behind Search — show a prompt until the user runs the first inquiry.
  const [hasSearched, setHasSearched] = useState(false)

  const cashBookEntries = useCashBookStore((s) => s.entries)

  /** Cash position from cash book — opening, debits in period, credits in period, closing balance. */
  const cashPosition = useMemo(() => {
    function compute(currency: "USD" | "KHR") {
      const sorted = [...cashBookEntries]
        .filter((e) => e.currency === currency)
        .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))

      const opening = sorted.find((e) => e.entryType === "opening_balance")?.balance ?? 0
      let debit = 0, credit = 0, debitCount = 0, creditCount = 0
      for (const e of sorted) {
        if (e.entryType !== "debit" && e.entryType !== "credit") continue
        if ((e.date ?? "") > applied.asOf) continue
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
    setHasSearched(true)
  }

  function handleExport() {
    const colSection = t("reports.dailyCash.colSection")
    const colType = t("reports.dailyCash.colType")
    const colBank = t("reports.dailyCash.colBank")
    const colAccountNo = t("reports.dailyCash.colAccountNo")
    const colCurrency = t("reports.common.colCurrency")
    const colBalance = t("reports.dailyCash.colBalance")
    const colDepositTitle = t("reports.dailyCash.colDepositTitle")
    const colLoanTitle = t("reports.dailyCash.colLoanTitle")
    const colMaturityDate = t("reports.dailyCash.colMaturityDate")
    const rows: Record<string, unknown>[] = []
    rows.push({ [colSection]: t("reports.dailyCash.cash"), [colType]: t("reports.dailyCash.cash"), [colCurrency]: "KHR", [colBalance]: cashPosition.khr.balance })
    rows.push({ [colSection]: t("reports.dailyCash.cash"), [colType]: t("reports.dailyCash.cash"), [colCurrency]: "USD", [colBalance]: cashPosition.usd.balance })
    accounts.currents.forEach((a) => {
      rows.push({ [colSection]: t("reports.dailyCash.currentAccounts"), [colBank]: a.bank, [colAccountNo]: a.accountNo, [colCurrency]: a.currency, [colBalance]: a.balance })
    })
    accounts.savings.forEach((a) => {
      rows.push({ [colSection]: t("reports.dailyCash.savingsAccounts"), [colBank]: a.bank, [colAccountNo]: a.accountNo, [colCurrency]: a.currency, [colBalance]: a.balance })
    })
    mockTimeDeposits.forEach((t2) => {
      rows.push({ [colSection]: t("reports.dailyCash.timeDeposits"), [colBank]: t2.bank, [colAccountNo]: t2.accountNo, [colDepositTitle]: t2.depositTitle, [colMaturityDate]: t2.maturityDate, [colCurrency]: t2.currency, [colBalance]: t2.balance })
    })
    mockLoans.forEach((l) => {
      rows.push({ [colSection]: t("reports.dailyCash.loan"), [colBank]: l.bank, [colAccountNo]: l.accountNo, [colLoanTitle]: l.loanTitle, [colMaturityDate]: l.maturityDate, [colCurrency]: l.currency, [colBalance]: l.loanBalance })
    })
    exportToExcel(rows, `daily_cash_${format(new Date(), "dd-MM-yyyy")}.xlsx`, t("reports.dailyCash.title"))
  }

  function handlePrint() {
    printTable(t("reports.dailyCash.title"), `${t("reports.dailyCash.asOf")} ${formatAsOf(applied.asOf)}`)
  }

  const showKhrTotal = applied.currency === "all" || applied.currency === "KHR"
  const showUsdTotal = applied.currency === "all" || applied.currency === "USD"

  return (
    <div>
      <PageHeader
        title={t("reports.dailyCash.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Link href="/reports">
            <Button variant="outline" size="sm" className="text-xs border-[#0069B9] hover:bg-[#0069B9]/5">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> {t("common.back")}
            </Button>
          </Link>
        }
      />

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Label className="text-[13px] text-gray-600">{t("reports.dailyCash.asOf")}</Label>
          <DatePicker value={asOfInput} onChange={setAsOfInput} className="w-40" clearable={false} />
        </div>
        <div className="flex items-center gap-3">
          <Label className="text-[13px] text-gray-600">{t("reports.common.colCurrency")}</Label>
          <RadioGroup
            value={currencyInput}
            onValueChange={(v) => setCurrencyInput(v as typeof currencyInput)}
            className="flex items-center gap-3"
          >
            {(["all", "USD", "KHR"] as const).map((c) => (
              <Label key={c} htmlFor={`daily-cash-cur-${c}`} className="flex items-center gap-1.5 cursor-pointer text-[13px] font-normal">
                <RadioGroupItem value={c} id={`daily-cash-cur-${c}`} />
                {c === "all" ? t("reports.common.all") : c}
              </Label>
            ))}
          </RadioGroup>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto h-[30px] text-xs"
          onClick={handleSearch}
        >
          <Search className="h-3.5 w-3.5 mr-1" /> {t("reports.common.search")}
        </Button>
      </div>


      {!hasSearched ? (
        <div className="flex items-center justify-center text-sm text-gray-400 min-h-[400px]">
          {t("reports.dailyCash.pleaseSearch")}
        </div>
      ) : (
      <>
      {/* Centered title + Excel / Print actions (right) */}
      <div className="relative text-center mb-2">
        <h2 className="text-2xl font-semibold text-gray-800">{t("reports.dailyCash.title")}</h2>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleExport} title={t("reports.dailyCash.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
          <div className="h-5 w-px bg-gray-200" />
          <Button variant="ghost" size="icon" onClick={handlePrint} title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="border rounded-md px-4 py-2 mb-6 text-sm">
        <span className="font-semibold">{t("reports.dailyCash.asOf")}</span> {formatAsOf(applied.asOf)}{" "}
        <span className="font-semibold ml-3">{t("reports.dailyCash.currencyLabel")}</span>{" "}
        {applied.currency === "all" ? t("reports.common.all") : applied.currency}
      </div>

      {/* KHR Total summary table */}
      {showKhrTotal && (
        <div className="mb-6">
          <p className="text-sm mb-2">
            <span className="font-medium text-gray-700">{t("reports.dailyCash.khrTotal")}</span>{" "}
            <span className="ml-2 text-gray-600">: {fmtKhr(totals.khr.total)}</span>
          </p>
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.cash")}</TableHead>
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.currentAccounts")}</TableHead>
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.savingsAccounts")}</TableHead>
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.timeDeposits")}</TableHead>
                  <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.loan")}</TableHead>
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
            <span className="font-medium text-gray-700">{t("reports.dailyCash.usdTotal")}</span>{" "}
            <span className="ml-2 text-gray-600">: {fmtUsd(totals.usd.total)}</span>
          </p>
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.cash")}</TableHead>
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.currentAccounts")}</TableHead>
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.savingsAccounts")}</TableHead>
                  <TableHead className="text-sm font-bold text-center">{t("reports.dailyCash.timeDeposits")}</TableHead>
                  <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.loan")}</TableHead>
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
      <Section title={t("reports.dailyCash.cash")}>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colType")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.common.colCurrency")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colOpeningBalance")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colNoOfDebits")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colDebit")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colNoOfCredits")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colCredit")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colBalance")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {showKhrTotal && (
              <TableRow>
                <TableCell className="text-sm">{t("reports.dailyCash.cash")}</TableCell>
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
                <TableCell className="text-sm">{t("reports.dailyCash.cash")}</TableCell>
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
      <Section title={t("reports.dailyCash.currentAccounts")}>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colBank")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colAccountNo")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.common.colCurrency")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colNoOfDebits")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colDebit")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colNoOfCredits")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colCredit")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colBalance")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.currents.filter((a) => inCurrency(a.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-sm text-gray-400"><div className="flex items-center justify-center h-[120px]">{t("reports.dailyCash.noCurrentAccounts")}</div></TableCell>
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
      <Section title={t("reports.dailyCash.savingsAccounts")}>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colBank")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colAccountNo")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.common.colCurrency")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colNoOfDebits")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colDebit")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colNoOfCredits")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colCredit")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colBalance")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.savings.filter((a) => inCurrency(a.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-sm text-gray-400"><div className="flex items-center justify-center h-[120px]">{t("reports.dailyCash.noSavingsAccounts")}</div></TableCell>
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
      <Section title={t("reports.dailyCash.timeDeposits")}>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colBank")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colAccountNo")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colDepositTitle")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colMaturityDate")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.common.colCurrency")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colBalance")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockTimeDeposits.filter((td) => inCurrency(td.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-gray-400"><div className="flex items-center justify-center h-[120px]">{t("reports.dailyCash.noTimeDeposits")}</div></TableCell>
              </TableRow>
            ) : (
              mockTimeDeposits.filter((td) => inCurrency(td.currency)).map((td) => {
                const f = td.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={td.id}>
                    <TableCell className="text-sm">{td.bank}</TableCell>
                    <TableCell className="text-sm font-mono">{td.accountNo}</TableCell>
                    <TableCell className="text-sm">{td.depositTitle || ""}</TableCell>
                    <TableCell className="text-sm">{td.maturityDate}</TableCell>
                    <TableCell className="text-sm">{td.currency}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{f(td.balance)}</TableCell>
                  </TableRow>
                )
              })
            )}
            {showKhrTotal && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={5} className="text-sm">{t("common.totalKhr")}</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(totals.khr.td)}</TableCell>
              </TableRow>
            )}
            {showUsdTotal && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={5} className="text-sm">{t("common.totalUsd")}</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(totals.usd.td)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>

      {/* Loan detail */}
      <Section title={t("reports.dailyCash.loan")}>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colBank")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colAccountNo")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colLoanTitle")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.dailyCash.colMaturityDate")}</TableHead>
              <TableHead className="text-sm font-bold">{t("reports.common.colCurrency")}</TableHead>
              <TableHead className="text-sm font-bold text-right">{t("reports.dailyCash.colBalance")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockLoans.filter((l) => inCurrency(l.currency)).length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-gray-400"><div className="flex items-center justify-center h-[120px]">{t("reports.dailyCash.noLoans")}</div></TableCell>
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
                <TableCell colSpan={5} className="text-sm">{t("common.totalKhr")}</TableCell>
                <TableCell className="text-sm text-right">{fmtKhr(totals.khr.loan)}</TableCell>
              </TableRow>
            )}
            {showUsdTotal && (
              <TableRow className="bg-gray-50/60 font-semibold">
                <TableCell colSpan={5} className="text-sm">{t("common.totalUsd")}</TableCell>
                <TableCell className="text-sm text-right">{fmtUsd(totals.usd.loan)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>
      </>
      )}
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
