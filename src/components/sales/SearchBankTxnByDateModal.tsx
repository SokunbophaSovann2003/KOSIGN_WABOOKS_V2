"use client"

import { useMemo, useState, useEffect } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Search } from "lucide-react"
import { mockBankTransactions, type BankTransaction } from "@/lib/mockData/bankTransactions.mock"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { getConfirmedBankTxnIds } from "@/lib/mockData/creditConfirmations.mock"
import { cn, parseDDMMYYYYMs } from "@/lib/utils"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * "credit" → invoice payment received: shows bank deposits (incoming money).
   * "debit"  → bill payment sent: shows bank withdrawals (outgoing money).
   */
  kind?: "credit" | "debit"
  /** Currency of the parent invoice/bill (for outstanding display). */
  invoiceCurrency: "USD" | "KHR"
  /** The invoice/bill ID — to exclude its own already-linked txns from the "hide linked" filter. */
  excludeInvoiceId?: string
  /** Outstanding balance — used for display. */
  outstandingAmount: number
  onConfirm: (selected: BankTransaction[]) => void
}

function todayDDMMYYYY(): string {
  const d = new Date()
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
}

function fourYearsAgoDDMMYYYY(): string {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 4)
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
}

/**
 * Build a Set of bank-txn IDs already linked to any invoice or bill payment,
 * EXCEPT the document we're currently editing.
 */
function getLinkedTxnIds(excludeDocId?: string): Set<string> {
  const linked = new Set<string>()
  mockInvoices.forEach((inv) => {
    if (inv.id === excludeDocId) return
    inv.payments?.forEach((p) => {
      p.bankTxnIds?.forEach((id) => linked.add(id))
    })
  })
  mockBills.forEach((b) => {
    if (b.id === excludeDocId) return
    // Bills may use the same payment shape with bankTxnIds, if implemented.
    const payments = (b as unknown as { payments?: { bankTxnIds?: string[] }[] }).payments
    payments?.forEach((p) => {
      p.bankTxnIds?.forEach((id) => linked.add(id))
    })
  })
  return linked
}

export function SearchBankTxnByDateModal({
  open, onOpenChange, kind = "credit", invoiceCurrency, excludeInvoiceId, outstandingAmount, onConfirm,
}: Props) {
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!open) return
    setDateFrom(fourYearsAgoDDMMYYYY())
    setDateTo(todayDDMMYYYY())
    setSearch("")
    setSelected(new Set())
  }, [open])

  const linkedIds = useMemo(() => {
    if (!open) return new Set<string>()
    const invoiceBillIds = getLinkedTxnIds(excludeInvoiceId)
    // Also exclude bank txns already confirmed via Banking Credit/Debit Confirmation
    const confirmedIds = getConfirmedBankTxnIds()
    return new Set([...Array.from(invoiceBillIds), ...Array.from(confirmedIds)])
  }, [open, excludeInvoiceId])

  const rows = useMemo(() => {
    if (!open) return []
    // credit-mode → deposits (incoming); debit-mode → withdrawals (outgoing). Both currencies allowed.
    let list = mockBankTransactions.filter((t) => {
      if (linkedIds.has(t.id)) return false
      return kind === "credit" ? t.deposit > 0 : t.withdrawal > 0
    })
    if (dateFrom) {
      const f = parseDDMMYYYYMs(dateFrom)
      if (f) list = list.filter((t) => parseDDMMYYYYMs(t.date) >= f)
    }
    if (dateTo) {
      const f = parseDDMMYYYYMs(dateTo)
      if (f) list = list.filter((t) => parseDDMMYYYYMs(t.date) <= f)
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter((t) =>
        t.bank.toLowerCase().includes(q) ||
        t.accountNo.toLowerCase().includes(q) ||
        t.accountNickname.toLowerCase().includes(q) ||
        t.remarks.toLowerCase().includes(q)
      )
    }
    list.sort((a, b) => parseDDMMYYYYMs(b.date) - parseDDMMYYYYMs(a.date))
    return list
  }, [open, linkedIds, dateFrom, dateTo, search])

  function toggleRow(id: string) {
    const s = new Set(selected)
    if (s.has(id)) s.delete(id); else s.add(id)
    setSelected(s)
  }

  const selectedTxns = useMemo(
    () => rows.filter((r) => selected.has(r.id)),
    [rows, selected],
  )
  const amountOf = (t: BankTransaction) => kind === "credit" ? t.deposit : t.withdrawal
  // Sum picks per currency. We display per-currency so user knows what currencies are mixed.
  const usdSum = selectedTxns.filter((t) => t.currency === "USD").reduce((s, t) => s + amountOf(t), 0)
  const khrSum = selectedTxns.filter((t) => t.currency === "KHR").reduce((s, t) => s + amountOf(t), 0)
  const sym = invoiceCurrency === "USD" ? "$" : "R"
  const dec = invoiceCurrency === "USD" ? 2 : 0

  function handleConfirm() {
    if (selected.size === 0) return
    onConfirm(selectedTxns)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Search by Date</DialogTitle>
        </DialogHeader>

        {/* Filter row */}
        <div className="flex items-center gap-2">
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
          <div className="ml-auto relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="pl-7 w-56"
            />
          </div>
        </div>

        {/* Table */}
        <div className="border rounded max-h-[400px] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Account Number</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-gray-400"><div className="flex items-center justify-center h-[200px]">No unlinked {kind === "credit" ? "credits" : "debits"} found.</div></TableCell></TableRow>
              ) : rows.map((t) => {
                const isChecked = selected.has(t.id)
                return (
                  <TableRow
                    key={t.id}
                    className={cn("cursor-pointer hover:bg-gray-50", isChecked && "bg-blue-50/40")}
                    onClick={() => toggleRow(t.id)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={isChecked} onCheckedChange={() => toggleRow(t.id)} />
                    </TableCell>
                    <TableCell className="text-sm">{t.date}</TableCell>
                    <TableCell className="text-sm font-mono">{t.bank} {t.accountNo}</TableCell>
                    <TableCell className="text-sm">{t.currency}</TableCell>
                    <TableCell className="text-sm text-right font-medium">
                      {t.currency === "USD"
                        ? `$${amountOf(t).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                        : `R${amountOf(t).toLocaleString()}`}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600 max-w-[260px] truncate" title={t.remarks}>{t.remarks}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        {/* Selection summary */}
        {selected.size > 0 && (
          <div className="text-xs text-gray-600 flex items-center justify-between bg-blue-50 rounded px-3 py-2">
            <span>{selected.size} transaction(s) selected</span>
            <span>
              {usdSum > 0 && <span className="font-medium">${usdSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>}
              {usdSum > 0 && khrSum > 0 && " · "}
              {khrSum > 0 && <span className="font-medium">R{khrSum.toLocaleString()}</span>}
              {" · Outstanding: "}
              {sym}{outstandingAmount.toLocaleString(undefined, { minimumFractionDigits: dec })}
            </span>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={handleConfirm}
            disabled={selected.size === 0}
          >
            Confirmed
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
