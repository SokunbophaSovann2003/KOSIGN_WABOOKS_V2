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
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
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

export default function DailyFinancialPage() {
  const { t } = useTranslation()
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
  // Report is gated behind Search — show a prompt until the user runs the first inquiry.
  const [hasSearched, setHasSearched] = useState(false)

  const cashBookEntries = useCashBookStore((s) => s.entries)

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
    setHasSearched(true)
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
    exportToExcel(rows, `daily_financial_${format(new Date(), "dd-MM-yyyy")}.xlsx`, t("reports.dailyFinancial.title"))
  }

  function handlePrint() {
    printTable(t("reports.dailyFinancial.title"), `${t("reports.dailyFinancial.asOf")} ${formatAsOf(applied.asOf)}`)
  }

  const showKhr = applied.currency === "all" || applied.currency === "KHR"
  const showUsd = applied.currency === "all" || applied.currency === "USD"
  const showNick = applied.showNickname
  const showInt = applied.includeInternal

  return (
    <div>
      <PageHeader
        title={t("reports.dailyFinancial.title")}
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4">
        <div className="flex items-center gap-2">
          <Label className="text-[13px] text-gray-600">{t("reports.dailyFinancial.asOf")}</Label>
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
              <Label key={c} htmlFor={`daily-fin-cur-${c}`} className="flex items-center gap-1.5 cursor-pointer text-[13px] font-normal">
                <RadioGroupItem value={c} id={`daily-fin-cur-${c}`} />
                {c === "all" ? t("reports.common.all") : c}
              </Label>
            ))}
          </RadioGroup>
        </div>
        <div className="flex flex-wrap items-center gap-3 ml-auto">
          <label className="flex items-center gap-1.5 cursor-pointer text-[13px] whitespace-nowrap">
            <input
              type="checkbox"
              checked={showNicknameInput}
              onChange={(e) => setShowNicknameInput(e.target.checked)}
              className="accent-primary"
            />
            {t("reports.dailyFinancial.showNickname")}
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-[13px] whitespace-nowrap">
            <input
              type="checkbox"
              checked={activeOnlyInput}
              onChange={(e) => setActiveOnlyInput(e.target.checked)}
              className="accent-primary"
            />
            {t("reports.dailyFinancial.activeOnly")}
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-[13px] whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeInternalInput}
              onChange={(e) => setIncludeInternalInput(e.target.checked)}
              className="accent-primary"
            />
            {t("reports.dailyFinancial.includeInternal")}
          </label>
          <Button size="sm" variant="outline" className="h-[30px] text-xs" onClick={handleSearch}>
            <Search className="h-3.5 w-3.5 mr-1" /> {t("reports.common.search")}
          </Button>
        </div>
      </div>


      {!hasSearched ? (
        <div className="flex items-center justify-center text-sm text-gray-400 min-h-[400px]">
          {t("reports.dailyFinancial.pleaseSearch")}
        </div>
      ) : (
      <>
      {/* Centered title + Excel / Print actions (right) */}
      <div className="relative text-center mb-2">
        <h2 className="text-2xl font-semibold text-gray-800">{t("reports.dailyFinancial.title")}</h2>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleExport} title={t("reports.dailyFinancial.excel")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
          <div className="h-5 w-px bg-gray-200" />
          <Button variant="ghost" size="icon" onClick={handlePrint} title={t("common.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="border rounded-md px-4 py-2 mb-6 text-sm">
        <span className="font-semibold">{t("reports.dailyFinancial.asOf")}</span> {formatAsOf(applied.asOf)}{" "}
        <span className="font-semibold ml-3">{t("reports.common.colCurrency")}</span>{" "}
        {applied.currency === "all" ? t("reports.common.all") : applied.currency}
      </div>

      {/* Financial Status — KHR */}
      {showKhr && (
        <div className="mb-6">
          <SectionHeader>
            <span className="font-semibold">{t("reports.dailyFinancial.financialStatus")}</span>
            <span className="ml-4 text-gray-600">{t("reports.dailyFinancial.khrTotal")} <span className="font-semibold ml-1">{fmtKhr(totals.khr.total)}</span></span>
          </SectionHeader>
          <div className="border border-gray-200 rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.currentAccounts")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.savingsAccounts")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.cash")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.timeDeposits")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.loan")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="hover:bg-[#f2f9ff]">
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtKhr(totals.khr.current)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtKhr(totals.khr.savings)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtKhr(totals.khr.cash)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtKhr(totals.khr.td)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{totals.khr.loan === 0 ? "" : fmtKhr(totals.khr.loan)}</TableCell>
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
            <span className="font-semibold">{t("reports.dailyFinancial.financialStatus")}</span>
            <span className="ml-4 text-gray-600">{t("reports.dailyFinancial.usdTotal")} <span className="font-semibold ml-1">{fmtUsd(totals.usd.total)}</span></span>
          </SectionHeader>
          <div className="border border-gray-200 rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.currentAccounts")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.savingsAccounts")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.cash")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-center">{t("reports.dailyFinancial.timeDeposits")}</TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.loan")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="hover:bg-[#f2f9ff]">
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtUsd(totals.usd.current)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtUsd(totals.usd.savings)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtUsd(totals.usd.cash)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-center font-mono">{fmtUsd(totals.usd.td)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{totals.usd.loan === 0 ? "" : fmtUsd(totals.usd.loan)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Current Accounts */}
      <BankAccountSection
        title={t("reports.dailyFinancial.currentAccounts")}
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
        title={t("reports.dailyFinancial.savingsAccounts")}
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
        <SectionHeader><span className="font-semibold">{t("reports.dailyFinancial.cash")}</span></SectionHeader>
        <div className="border border-gray-200 rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colType")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.common.colCurrency")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colOpeningBalance")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colNoOfDebits")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colDebit")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colNoOfCredits")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colCredit")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colBalance")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {showKhr && (
                <TableRow className="hover:bg-[#f2f9ff]">
                  <TableCell className="py-3 text-xs text-gray-700">{t("reports.dailyFinancial.cash")}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700">KHR</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{fmtKhr(cashPosition.khr.opening)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{cashPosition.khr.debitCount}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{fmtKhr(cashPosition.khr.debit)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{cashPosition.khr.creditCount}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{fmtKhr(cashPosition.khr.credit)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-900 text-right font-medium font-mono">{fmtKhr(cashPosition.khr.balance)}</TableCell>
                </TableRow>
              )}
              {showUsd && (
                <TableRow className="hover:bg-[#f2f9ff]">
                  <TableCell className="py-3 text-xs text-gray-700">{t("reports.dailyFinancial.cash")}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700">USD</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{fmtUsd(cashPosition.usd.opening)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{cashPosition.usd.debitCount}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{fmtUsd(cashPosition.usd.debit)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{cashPosition.usd.creditCount}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{fmtUsd(cashPosition.usd.credit)}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-900 text-right font-medium font-mono">{fmtUsd(cashPosition.usd.balance)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Time Deposit */}
      <div className="mb-6">
        <SectionHeader><span className="font-semibold">{t("reports.dailyFinancial.timeDeposit")}</span></SectionHeader>
        <div className="border border-gray-200 rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colBank")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colAccountNo")}</TableHead>
                {showNick && <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colAccountNickname")}</TableHead>}
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colDepositTitle")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colMaturityDate")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.common.colCurrency")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colBalance")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockTimeDeposits.filter((t) => inCurrency(t.currency)).map((t) => {
                const f = t.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={t.id} className="hover:bg-[#f2f9ff]">
                    <TableCell className="py-3 text-xs text-gray-700">{t.bank}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700 font-mono">{t.accountNo}</TableCell>
                    {showNick && <TableCell className="py-3 text-xs text-gray-700">{t.accountNickname}</TableCell>}
                    <TableCell className="py-3 text-xs text-gray-700">{t.depositTitle || ""}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700">{t.maturityDate}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700">{t.currency}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-900 text-right font-medium font-mono">{f(t.balance)}</TableCell>
                  </TableRow>
                )
              })}
              {showKhr && (
                <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] border-t border-gray-200 border-b-0 font-semibold">
                  <TableCell colSpan={showNick ? 6 : 5} className="py-3 text-sm text-gray-900">{t("common.totalKhr")}</TableCell>
                  <TableCell className="py-3 text-sm text-gray-900 text-right font-mono">{fmtKhr(totals.khr.td)}</TableCell>
                </TableRow>
              )}
              {showUsd && (
                <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] font-semibold">
                  <TableCell colSpan={showNick ? 6 : 5} className="py-3 text-sm text-gray-900">{t("common.totalUsd")}</TableCell>
                  <TableCell className="py-3 text-sm text-gray-900 text-right font-mono">{fmtUsd(totals.usd.td)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Loan */}
      <div className="mb-6">
        <SectionHeader><span className="font-semibold">{t("reports.dailyFinancial.loan")}</span></SectionHeader>
        <div className="border border-gray-200 rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colBank")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colAccountNo")}</TableHead>
                {showNick && <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colAccountNickname")}</TableHead>}
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colLoanTitle")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colMaturityDate")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.common.colCurrency")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colLineOfCredit")}</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colBalance")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockLoans.filter((l) => inCurrency(l.currency)).map((l) => {
                const f = l.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={l.id} className="hover:bg-[#f2f9ff]">
                    <TableCell className="py-3 text-xs text-gray-700">{l.bank}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700 font-mono">{l.accountNo}</TableCell>
                    {showNick && <TableCell className="py-3 text-xs text-gray-700">{l.accountNickname}</TableCell>}
                    <TableCell className="py-3 text-xs text-gray-700">{l.loanTitle || ""}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700">{l.maturityDate}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700">{l.currency}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{f(l.loanCommitment)}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-900 text-right font-medium font-mono">{f(l.loanBalance)}</TableCell>
                  </TableRow>
                )
              })}
              {showKhr && (
                <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] border-t border-gray-200 border-b-0 font-semibold">
                  <TableCell colSpan={showNick ? 7 : 6} className="py-3 text-sm text-gray-900">{t("common.totalKhr")}</TableCell>
                  <TableCell className="py-3 text-sm text-gray-900 text-right font-mono">{fmtKhr(totals.khr.loan)}</TableCell>
                </TableRow>
              )}
              {showUsd && (
                <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] font-semibold">
                  <TableCell colSpan={showNick ? 7 : 6} className="py-3 text-sm text-gray-900">{t("common.totalUsd")}</TableCell>
                  <TableCell className="py-3 text-sm text-gray-900 text-right font-mono">{fmtUsd(totals.usd.loan)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      </>
      )}
    </div>
  )
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-2 text-sm">
      <span className="inline-block w-1 h-4 bg-primary rounded-sm" />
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
  const { t } = useTranslation()
  // Columns: Bank, Account No., (Nickname), Currency, NoDebits, Debit, (NoIntDebits, IntDebit), NoCredits, Credit, (NoIntCredits, IntCredit), Balance
  // Fixed (always-shown) columns = 8; +1 for nickname, +4 for the internal-transfer columns.
  const totalCols = 8 + (showNick ? 1 : 0) + (showInt ? 4 : 0)
  // Total row label spans everything before the Balance cell.
  const footerColspan = totalCols - 1

  return (
    <div className="mb-6">
      <SectionHeader><span className="font-semibold">{title}</span></SectionHeader>
      <div className="border border-gray-200 rounded-md overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colBank")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colAccountNo")}</TableHead>
              {showNick && <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.dailyFinancial.colAccountNickname")}</TableHead>}
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.common.colCurrency")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colNoOfDebits")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colDebit")}</TableHead>
              {showInt && <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colNoOfInternalDebits")}</TableHead>}
              {showInt && <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colInternalDebit")}</TableHead>}
              <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colNoOfCredits")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colCredit")}</TableHead>
              {showInt && <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colNoOfInternalCredits")}</TableHead>}
              {showInt && <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colInternalCredit")}</TableHead>}
              <TableHead className="h-11 text-xs font-semibold text-gray-700 text-right">{t("reports.dailyFinancial.colBalance")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={totalCols} className="text-center text-xs text-gray-400"><div className="flex items-center justify-center h-[120px]">{t("reports.dailyFinancial.noAccounts")}</div></TableCell>
              </TableRow>
            ) : (
              accounts.map((a) => {
                const f = a.currency === "USD" ? fmtUsd : fmtKhr
                return (
                  <TableRow key={a.id} className="hover:bg-[#f2f9ff]">
                    <TableCell className="py-3 text-xs text-gray-700">{a.bank}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700 font-mono">{a.accountNo}</TableCell>
                    {showNick && <TableCell className="py-3 text-xs text-gray-700">{a.accountNickname}</TableCell>}
                    <TableCell className="py-3 text-xs text-gray-700">{a.currency}</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">0</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{f(0)}</TableCell>
                    {showInt && <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">0</TableCell>}
                    {showInt && <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{f(0)}</TableCell>}
                    <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">0</TableCell>
                    <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{f(0)}</TableCell>
                    {showInt && <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">0</TableCell>}
                    {showInt && <TableCell className="py-3 text-xs text-gray-700 text-right font-mono">{f(0)}</TableCell>}
                    <TableCell className="py-3 text-xs text-gray-900 text-right font-medium font-mono">{f(a.balance)}</TableCell>
                  </TableRow>
                )
              })
            )}
            {showKhr && (
              <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] border-t border-gray-200 border-b-0 font-semibold">
                <TableCell colSpan={footerColspan} className="py-3 text-sm text-gray-900">{t("common.totalKhr")}</TableCell>
                <TableCell className="py-3 text-sm text-gray-900 text-right font-mono">{fmtKhr(khrTotal)}</TableCell>
              </TableRow>
            )}
            {showUsd && (
              <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb] font-semibold">
                <TableCell colSpan={footerColspan} className="py-3 text-sm text-gray-900">{t("common.totalUsd")}</TableCell>
                <TableCell className="py-3 text-sm text-gray-900 text-right font-mono">{fmtUsd(usdTotal)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
