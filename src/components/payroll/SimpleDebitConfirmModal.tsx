"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DatePicker } from "@/components/shared/DatePicker"
import { Search, X } from "lucide-react"
import { mockBankTransactions } from "@/lib/mockData/bankTransactions.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { parseDDMMYYYY } from "@/lib/utils"
import { subDays } from "date-fns"
import { toast } from "@/lib/ui/app-toast"
import type { PayrollEntry } from "@/types/payroll.types"

interface SimpleDebitConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: PayrollEntry | null
  onConfirm?: (entry: PayrollEntry, payload: { transactionIds: string[]; fee: number; total: number }) => void
  /** Revert a previously-confirmed debit back to the selectable state. */
  onUndo?: (entry: PayrollEntry) => void
}

const RANGE_OPTIONS = [
  { value: "manual", label: "Enter Manually" },
  { value: "7", label: "Last 1 week" },
  { value: "30", label: "Last 1 month" },
  { value: "90", label: "Last 3 months" },
]

export function SimpleDebitConfirmModal({ open, onOpenChange, entry, onConfirm, onUndo }: SimpleDebitConfirmModalProps) {
  const [range, setRange] = useState("7")
  const [account, setAccount] = useState("all")
  const [search, setSearch] = useState("")
  const [showEqual, setShowEqual] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [fee, setFee] = useState(0)
  // Manual ("Enter Manually") custom date range — applied (manualFrom/To) vs the
  // draft edited inside the popover (draftFrom/To), confirmed via the popover's button.
  const [manualOpen, setManualOpen] = useState(false)
  const [manualFrom, setManualFrom] = useState("")
  const [manualTo, setManualTo] = useState("")
  const [draftFrom, setDraftFrom] = useState("")
  const [draftTo, setDraftTo] = useState("")
  const manualRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setRange("7")
    setAccount("all")
    setSearch("")
    setShowEqual(true)
    setSelected(new Set())
    setFee(0)
    setManualOpen(false)
    // Default custom range: 10 years back → today.
    const today = new Date()
    const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const tenYearsAgo = new Date(today.getFullYear() - 10, today.getMonth(), today.getDate())
    setManualFrom(iso(tenYearsAgo))
    setManualTo(iso(today))
    setDraftFrom(iso(tenYearsAgo))
    setDraftTo(iso(today))
  }, [open, entry?.id])

  function openManual() {
    setRange("manual")
    setDraftFrom(manualFrom)
    setDraftTo(manualTo)
    setManualOpen(true)
  }
  function confirmManual() {
    setManualFrom(draftFrom)
    setManualTo(draftTo)
    setManualOpen(false)
  }

  const currency = entry?.currency ?? "USD"
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const fmt = (n: number) => `${sym}${n.toLocaleString(undefined, { minimumFractionDigits: dec })}`

  const accounts = useMemo(
    () => (currency === "USD" ? mockUSDAccounts : mockKHRAccounts),
    [currency],
  )

  // Candidate debit (withdrawal) transactions matching the dialog's filters.
  const transactions = useMemo(() => {
    if (!entry) return []
    // Date bounds: presets use a single cutoff; "Enter Manually" uses the custom from–to range.
    let fromDate: Date | null = null
    let toDate: Date | null = null
    if (range === "manual") {
      if (manualFrom) fromDate = new Date(manualFrom)
      if (manualTo) toDate = new Date(manualTo)
    } else if (range !== "all") {
      fromDate = subDays(new Date(), Number(range))
    }
    const q = search.trim().toLowerCase()
    return mockBankTransactions.filter((tx) => {
      if (tx.currency !== currency) return false
      if (tx.withdrawal <= 0) return false
      try {
        const txDate = parseDDMMYYYY(tx.date)
        if (fromDate && txDate < fromDate) return false
        if (toDate && txDate > toDate) return false
      } catch { return false }
      if (account !== "all" && tx.accountNo !== account) return false
      if (showEqual && Math.abs(tx.withdrawal - entry.netSalary) > 0.001) return false
      if (q && !(`${tx.remarks} ${tx.accountNickname} ${tx.bank}`.toLowerCase().includes(q))) return false
      return true
    })
  }, [entry, currency, range, manualFrom, manualTo, account, showEqual, search])

  const selectedTotal = useMemo(
    () => transactions.filter((t) => selected.has(t.id)).reduce((s, t) => s + t.withdrawal, 0),
    [transactions, selected],
  )

  // Auto-calculate the Fee from the selection: Total Selected Amount − Net Salary
  // (signed — negative when the selected debits are below net salary, 0 when equal).
  // Recomputes whenever the selection changes; the field stays manually editable.
  useEffect(() => {
    if (!entry) return
    const autoFee = selectedTotal - entry.netSalary
    setFee(Number(autoFee.toFixed(currency === "USD" ? 2 : 0)))
  }, [selectedTotal, entry, currency])

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function handleConfirm() {
    if (selected.size === 0) {
      toast.error("Select at least one transaction to confirm")
      return
    }
    if (entry) onConfirm?.(entry, { transactionIds: [...selected], fee, total: selectedTotal })
    toast.success("Debit confirmed")
    onOpenChange(false)
  }

  function handleUndo() {
    if (entry) onUndo?.(entry)
    toast.success("Debit confirmation undone")
  }

  // Already-confirmed re-open: read-only view of the confirmed transaction(s).
  const isConfirmed = !!entry?.debitConfirmed
  const conf = entry?.debitConfirmation
  const confirmedTxs = useMemo(
    () => (conf ? mockBankTransactions.filter((tx) => conf.transactionIds.includes(tx.id)) : []),
    [conf],
  )
  const rows = isConfirmed ? confirmedTxs : transactions
  const displayFee = isConfirmed ? (conf?.fee ?? 0) : fee
  const displayTotal = isConfirmed ? (conf?.total ?? 0) : selectedTotal
  const displayCount = isConfirmed ? (conf?.transactionIds.length ?? 0) : selected.size

  if (!entry) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[1100px] max-w-[1100px] h-[700px] p-0 overflow-hidden gap-0 flex flex-col" hideClose>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b">
          <DialogTitle className="text-base font-bold text-gray-900">Simple Debit Confirmation</DialogTitle>
          <button onClick={() => onOpenChange(false)} className="text-gray-400 hover:text-gray-600" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary card — borderless, inset within the dialog padding */}
        <div className="mx-5 mt-4 rounded-lg bg-gray-100 px-5 py-3 grid grid-cols-3 gap-x-6 gap-y-2 text-[15px]">
          <SummaryItem label="Month/Year" value={entry.date} />
          <SummaryItem label="No. of employees" value={`${entry.noOfEmployees}`} />
          <span />
          <SummaryItem label="Total Earnings" value={fmt(entry.totalEarnings)} />
          <SummaryItem label="Deductions" value={fmt(entry.totalDeductions)} />
          <SummaryItem label="Net Salary" value={fmt(entry.netSalary)} valueClassName="text-red-600 font-semibold" />
        </div>

        {/* Filters — hidden on the read-only confirmed view */}
        {!isConfirmed && (
        <div className="flex items-center gap-2 px-5 py-3">
          <div className="relative" ref={manualRef}>
            <Select
              value={range}
              onValueChange={(v) => { if (v === "manual") openManual(); else { setRange(v); setManualOpen(false) } }}
            >
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                {RANGE_OPTIONS.map((o) => (
                  // onClick reopens the date popover even when "Enter Manually" is already selected.
                  <SelectItem key={o.value} value={o.value} onClick={o.value === "manual" ? openManual : undefined}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {manualOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 rounded-md border bg-white p-3 shadow-lg">
                <div className="flex items-center gap-2">
                  <DatePicker value={draftFrom} onChange={setDraftFrom} className="w-40" />
                  <span className="text-gray-400">~</span>
                  <DatePicker value={draftTo} onChange={setDraftTo} className="w-40" />
                </div>
                <div className="mt-3 flex justify-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setManualOpen(false)}>Cancel</Button>
                  <Button
                    size="sm"
                    className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
                    onClick={confirmManual}
                  >
                    Confirm
                  </Button>
                </div>
              </div>
            )}
          </div>
          <Select value={account} onValueChange={setAccount}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts</SelectItem>
              {accounts.map((a) => <SelectItem key={a.id} value={a.accountNo}>{a.accountNickname}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="relative w-80">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Please enter keyword for search"
              className="pl-8"
            />
          </div>
          <label className="ml-auto flex items-center gap-2 text-sm text-gray-700 whitespace-nowrap cursor-pointer">
            <Checkbox checked={showEqual} onCheckedChange={(v) => setShowEqual(!!v)} />
            Show equal amounts
          </label>
        </div>
        )}

        {/* Transactions table */}
        <div className={`mx-5 mb-3 border rounded-md overflow-hidden flex-1 min-h-0 flex flex-col ${isConfirmed ? "mt-4" : ""}`}>
          <div className="overflow-auto flex-1 min-h-0 flex flex-col">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 text-gray-700 sticky top-0">
                <tr>
                  {!isConfirmed && <th className="w-10 px-3 py-2"></th>}
                  <th className="px-3 py-2 text-left font-semibold">Date</th>
                  <th className="px-3 py-2 text-left font-semibold">Type</th>
                  <th className="px-3 py-2 text-left font-semibold">Remarks</th>
                  <th className="px-3 py-2 text-right font-semibold">Debit</th>
                </tr>
              </thead>
              {rows.length > 0 && (
                <tbody>
                  {rows.map((tx) => (
                    <tr key={tx.id} className="border-t hover:bg-gray-50">
                      {!isConfirmed && (
                        <td className="px-3 py-2 text-center">
                          <Checkbox checked={selected.has(tx.id)} onCheckedChange={() => toggle(tx.id)} />
                        </td>
                      )}
                      <td className="px-3 py-2">{tx.date}</td>
                      <td className="px-3 py-2">{tx.bank} {tx.accountNo}</td>
                      <td className="px-3 py-2 truncate max-w-[360px]">{tx.remarks}</td>
                      <td className="px-3 py-2 text-right font-medium">{fmt(tx.withdrawal)}</td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
            {rows.length === 0 && (
              <div className="flex-1 flex items-center justify-center text-gray-400">No transaction found.</div>
            )}
          </div>
        </div>

        {/* Selection summary — single-row, 6-column table: label cell (gray header bg) + value cell, ×3 */}
        <div className="mx-5 mb-4 grid grid-cols-[auto_1fr_auto_1fr_auto_1fr] border rounded-md overflow-hidden text-sm">
          <FooterLabel>Fee(-)</FooterLabel>
          <FooterValue>
            <Input
              readOnly
              tabIndex={-1}
              value={displayFee.toLocaleString(undefined, { minimumFractionDigits: dec })}
              className="text-right bg-gray-50 text-gray-900 font-medium cursor-default focus-visible:ring-0"
            />
          </FooterValue>
          <FooterLabel>Total Selected Amount</FooterLabel>
          <FooterValue>
            <Input
              readOnly
              tabIndex={-1}
              value={displayTotal.toLocaleString(undefined, { minimumFractionDigits: dec })}
              className="text-right bg-gray-50 text-gray-900 font-medium cursor-default focus-visible:ring-0"
            />
          </FooterValue>
          <FooterLabel>No. of Transaction selected</FooterLabel>
          <FooterValue last>
            <Input
              readOnly
              tabIndex={-1}
              value={`${displayCount} transaction(s)`}
              className="text-right bg-gray-50 cursor-default focus-visible:ring-0"
            />
          </FooterValue>
        </div>

        {/* Footer actions — Close/Undo once confirmed, Cancel/Confirm otherwise */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t">
          {isConfirmed ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
              <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleUndo}>Undo</Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleConfirm}>Confirm</Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function SummaryItem({ label, value, valueClassName }: { label: string; value: string; valueClassName?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      {/* Explicit hex (not a text-gray-* utility): globals.css forces all grayscale
          utilities to #494949, which would make the label identical to its value. */}
      <span className="text-[#9aa1ab] font-semibold">{label}</span>
      <span className={valueClassName ?? "text-gray-900 font-semibold"}>{value}</span>
    </div>
  )
}

/** Gray "header" cell holding a footer field's label. */
function FooterLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-gray-50 px-4 py-3 flex items-center whitespace-nowrap text-gray-500">
      {children}
    </div>
  )
}

/** White value cell for a footer field. */
function FooterValue({ children, className }: { children: React.ReactNode; className?: string; last?: boolean }) {
  return (
    <div className={`px-2 flex items-center ${className ?? ""}`}>
      {children}
    </div>
  )
}
