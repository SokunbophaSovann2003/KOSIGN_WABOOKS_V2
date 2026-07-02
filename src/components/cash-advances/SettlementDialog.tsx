"use client"

import { useEffect, useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { useAuthStore } from "@/stores/authStore"
import { formatCurrency } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import type {
  CashAdvanceLedger,
  CashAdvanceSettlement,
  CashAdvanceTransaction,
  SignatureRow,
} from "@/types/cashAdvances.types"
import { SignatureGrid, FormRow, EMPTY_SIGNATURE } from "./SignatureGrid"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  ledger: CashAdvanceLedger
  selectedTransactionIds?: string[]
  existingSettlement?: CashAdvanceSettlement
}

export function SettlementDialog({
  open,
  onOpenChange,
  ledger,
  selectedTransactionIds = [],
  existingSettlement,
}: Props) {
  const isView = !!existingSettlement
  const createSettlement = useCashAdvancesStore((s) => s.createSettlement)
  const deleteSettlement = useCashAdvancesStore((s) => s.deleteSettlement)
  const currentUserName = useAuthStore((s) => s.user?.name)
  const showConfirm = useConfirmStore((s) => s.show)

  const [subject, setSubject] = useState("")
  const [description, setDescription] = useState("")
  const [signatures, setSignatures] = useState<SignatureRow>(EMPTY_SIGNATURE)

  const viewTxs = useMemo<CashAdvanceTransaction[]>(() => {
    if (!existingSettlement) return []
    return ledger.transactions.filter((t) =>
      existingSettlement.transactionIds.includes(t.id),
    )
  }, [existingSettlement, ledger.transactions])

  const createTxs = useMemo(
    () =>
      ledger.transactions.filter(
        (t) => selectedTransactionIds.includes(t.id) && !t.settlementId,
      ),
    [ledger.transactions, selectedTransactionIds],
  )

  const txs = isView ? viewTxs : createTxs

  const totalCredit = useMemo(() => {
    if (existingSettlement?.totalCredit !== undefined) return existingSettlement.totalCredit
    return txs.filter((t) => t.type === "Credit").reduce((s, t) => s + t.amount, 0)
  }, [txs, existingSettlement])

  const totalDebit = useMemo(() => {
    if (existingSettlement?.totalDebit !== undefined) return existingSettlement.totalDebit
    return txs.filter((t) => t.type === "Debit").reduce((s, t) => s + t.amount, 0)
  }, [txs, existingSettlement])

  const netTotal = totalCredit - totalDebit

  const balanceForwarded = useMemo(() => {
    if (existingSettlement?.balanceForwarded !== undefined) return existingSettlement.balanceForwarded
    const sortedAll = [...ledger.transactions].sort((a, b) =>
      a.date.localeCompare(b.date),
    )
    const firstSelectedIdx = sortedAll.findIndex((t) =>
      selectedTransactionIds.includes(t.id),
    )
    return firstSelectedIdx > 0 ? sortedAll[firstSelectedIdx - 1].balance : 0
  }, [ledger.transactions, selectedTransactionIds, existingSettlement])

  const endingBalance =
    existingSettlement?.endingBalance ?? balanceForwarded + netTotal

  const expenseBreakdown = useMemo(() => {
    const credits = txs.filter((t) => t.type === "Credit")
    const groups = new Map<string, { count: number; total: number }>()
    for (const t of credits) {
      const key = t.purposeAccount?.trim() || "Uncategorized"
      const existing = groups.get(key) ?? { count: 0, total: 0 }
      groups.set(key, { count: existing.count + 1, total: existing.total + t.amount })
    }
    return Array.from(groups.entries())
      .map(([purpose, v]) => ({ purpose, ...v }))
      .sort((a, b) => b.total - a.total)
  }, [txs])

  const breakdownTotal = expenseBreakdown.reduce((s, b) => s + b.total, 0)

  const placeholder = useMemo(() => {
    const sym = ledger.currency === "USD" ? "$" : "R"
    const sign = netTotal < 0 ? "-" : ""
    const amt = Math.abs(netTotal).toLocaleString(undefined, {
      minimumFractionDigits: ledger.currency === "USD" ? 2 : 0,
    })
    return `Cash Advances Statement of ${txs.length} transaction(s), ${sign}${sym}${amt} (Click here if you want to edit.)`
  }, [txs.length, netTotal, ledger.currency])

  useEffect(() => {
    if (!open) return
    if (existingSettlement) {
      setSubject(existingSettlement.subject ?? "")
      setDescription(existingSettlement.description ?? "")
      setSignatures(existingSettlement.signatures ?? {
        ...EMPTY_SIGNATURE,
        requester: existingSettlement.requestedBy,
      })
    } else {
      setSubject("")
      setDescription("")
      setSignatures({
        ...EMPTY_SIGNATURE,
        requester: currentUserName ?? "",
      })
    }
  }, [open, currentUserName, existingSettlement])

  const updateSig = <K extends keyof SignatureRow>(k: K, v: SignatureRow[K]) =>
    setSignatures((s) => ({ ...s, [k]: v }))

  const handleSave = () => {
    if (createTxs.length === 0) return toast.error("No unsettled transactions selected")
    const result = createSettlement(
      ledger.id,
      createTxs.map((t) => t.id),
      signatures.requester || currentUserName || "—",
      { subject, description, signatures },
    )
    if (!result) return toast.error("Could not create settlement")
    toast.success(`Settlement ${result.documentNo} created`)
    onOpenChange(false)
  }

  const handleDelete = async () => {
    if (!existingSettlement) return
    const confirmed = await showConfirm(`Delete settlement ${existingSettlement.documentNo}? Linked transactions will become Open again.`)
    if (!confirmed) return
    deleteSettlement(ledger.id, existingSettlement.id)
    toast.success(`Settlement ${existingSettlement.documentNo} deleted`)
    onOpenChange(false)
  }

  const documentNoDisplay = existingSettlement?.documentNo ?? "ADV_NEW_(auto)"
  const authorDisplay =
    existingSettlement?.requestedBy ?? currentUserName ?? "—"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isView ? "View Cash Advances Statement" : "Cash Advances Statement"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2 text-sm">
          <SignatureGrid value={signatures} onChange={updateSig} readOnly={isView} />

          <div className="text-center">
            <h2 className="text-lg font-bold">Cash Advances Statement</h2>
          </div>

          <div className="flex items-center justify-between text-xs">
            <div>
              <span className="text-gray-500">Document No.</span>{" "}
              <span className="font-bold">{documentNoDisplay}</span>
            </div>
            <div className="flex gap-6">
              <div>
                <span className="text-gray-500">Ledger</span>{" "}
                <span className="font-semibold">{ledger.name}</span>
              </div>
              <div>
                <span className="text-gray-500">Author</span>{" "}
                <span className="font-semibold">{authorDisplay}</span>
              </div>
            </div>
          </div>

          <FormRow label="Subject">
            <Textarea
              rows={2}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={placeholder}
              readOnly={isView}
            />
          </FormRow>

          <FormRow label="Description">
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={placeholder}
              readOnly={isView}
            />
          </FormRow>

          <div className="rounded-md border overflow-hidden">
            <div className="grid grid-cols-4 bg-gray-100 text-xs font-medium text-gray-600">
              <div className="p-2">Balance Forwarded</div>
              <div className="p-2 text-center">Credit</div>
              <div className="p-2 text-center">Debit</div>
              <div className="p-2 text-right">Balance</div>
            </div>
            <div className="grid grid-cols-4 text-sm">
              <div className="p-3">{formatCurrency(balanceForwarded, ledger.currency)}</div>
              <div className="p-3 text-center">{formatCurrency(totalCredit, ledger.currency)}</div>
              <div className="p-3 text-center">{formatCurrency(totalDebit, ledger.currency)}</div>
              <div className={`p-3 text-right font-semibold ${endingBalance < 0 ? "text-red-600" : ""}`}>
                {endingBalance < 0 ? "-" : ""}
                {formatCurrency(Math.abs(endingBalance), ledger.currency)}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <Label className="text-sm font-semibold">Details</Label>
            </div>
            <div className="rounded-md border overflow-hidden">
              <div className="grid grid-cols-[110px_1fr_100px_100px_140px_1fr] bg-gray-100 text-xs font-medium text-gray-600">
                <div className="p-2">Date</div>
                <div className="p-2">Merchant</div>
                <div className="p-2 text-right">Credit</div>
                <div className="p-2 text-right">Debit</div>
                <div className="p-2">Purpose</div>
                <div className="p-2">Description</div>
              </div>
              {txs.length === 0 ? (
                <div className="p-6 text-center text-gray-400 text-sm">
                  No transactions
                </div>
              ) : (
                txs.map((t) => (
                  <div
                    key={t.id}
                    className="grid grid-cols-[110px_1fr_100px_100px_140px_1fr] text-sm border-t"
                  >
                    <div className="p-3">{t.date}</div>
                    <div className="p-3 truncate">{t.name}</div>
                    <div className="p-3 text-right">
                      {t.type === "Credit" ? formatCurrency(t.amount, ledger.currency) : formatCurrency(0, ledger.currency)}
                    </div>
                    <div className="p-3 text-right">
                      {t.type === "Debit" ? formatCurrency(t.amount, ledger.currency) : formatCurrency(0, ledger.currency)}
                    </div>
                    <div className="p-3 text-gray-600 truncate">{t.purposeAccount || "—"}</div>
                    <div className="p-3 text-gray-600 truncate">{t.description || "—"}</div>
                  </div>
                ))
              )}
              <div className="grid grid-cols-[110px_1fr_100px_100px_140px_1fr] text-sm border-t bg-gray-50 font-semibold">
                <div className="p-3">Total</div>
                <div className="p-3" />
                <div className="p-3 text-right">{formatCurrency(totalCredit, ledger.currency)}</div>
                <div className="p-3 text-right">{formatCurrency(totalDebit, ledger.currency)}</div>
                <div className="p-3" />
                <div className="p-3" />
              </div>
            </div>
          </div>

          {expenseBreakdown.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <Label className="text-sm font-semibold">Expense Breakdown by Purpose</Label>
                <span className="text-xs text-gray-400 ml-1">
                  (where the advance was actually spent)
                </span>
              </div>
              <div className="rounded-md border overflow-hidden">
                <div className="grid grid-cols-[1fr_80px_140px_100px] bg-gray-100 text-xs font-medium text-gray-600">
                  <div className="p-2">Purpose / Account</div>
                  <div className="p-2 text-right">Items</div>
                  <div className="p-2 text-right">Amount</div>
                  <div className="p-2 text-right">% of total</div>
                </div>
                {expenseBreakdown.map((b) => {
                  const pct = breakdownTotal > 0 ? (b.total / breakdownTotal) * 100 : 0
                  return (
                    <div
                      key={b.purpose}
                      className="grid grid-cols-[1fr_80px_140px_100px] text-sm border-t"
                    >
                      <div className="p-3 text-gray-700">{b.purpose}</div>
                      <div className="p-3 text-right text-gray-500">{b.count}</div>
                      <div className="p-3 text-right font-medium">
                        {formatCurrency(b.total, ledger.currency)}
                      </div>
                      <div className="p-3 text-right text-gray-500">
                        {pct.toFixed(0)}%
                      </div>
                    </div>
                  )
                })}
                <div className="grid grid-cols-[1fr_80px_140px_100px] text-sm border-t bg-gray-50 font-semibold">
                  <div className="p-3">Total receipts</div>
                  <div className="p-3 text-right">
                    {expenseBreakdown.reduce((s, b) => s + b.count, 0)}
                  </div>
                  <div className="p-3 text-right">
                    {formatCurrency(breakdownTotal, ledger.currency)}
                  </div>
                  <div className="p-3 text-right">100%</div>
                </div>
              </div>
            </div>
          )}

          {isView && existingSettlement && (
            <div className="text-xs text-gray-500 flex justify-between border-t pt-3">
              <span>Requested by <span className="font-medium text-gray-700">{existingSettlement.requestedBy}</span></span>
              <span>{existingSettlement.requestedOn}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          {isView && (
            <Button
              variant="outline"
              className="text-red-600 hover:text-red-700 hover:bg-red-50 mr-auto"
              onClick={handleDelete}
            >
              Delete
            </Button>
          )}
          {isView && (
            <Button variant="outline" onClick={() => window.print()}>
              Print
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {isView ? "Close" : "Cancel"}
          </Button>
          {!isView && (
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={handleSave}
              disabled={createTxs.length === 0}
            >
              Save
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
