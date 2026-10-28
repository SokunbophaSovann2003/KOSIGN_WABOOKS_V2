"use client"

import { useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AssigneeDropdown } from "@/components/shared/AssigneeDropdown"
import { ArrowLeft, Plus, Download, Pencil, Trash2, FileCheck2, Send } from "lucide-react"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { CashAdvanceLedgerDialog } from "@/components/cash-advances/CashAdvanceLedgerDialog"
import { CashAdvanceTxDialog } from "@/components/cash-advances/CashAdvanceTxDialog"
import { SettlementDialog } from "@/components/cash-advances/SettlementDialog"
import { CashAdvanceRequestDialog } from "@/components/cash-advances/CashAdvanceRequestDialog"
import { cn, formatCurrency } from "@/lib/utils"
import { exportToExcel } from "@/lib/export-excel"
import { format } from "date-fns"
import { toast } from "sonner"
import type { CashAdvanceSettlement, CashAdvanceRequest, CashAdvanceTransaction } from "@/types/cashAdvances.types"

export default function CashAdvanceDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { id } = params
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

  if (!ledger) {
    return (
      <div>
        <PageHeader title="Cash Advance Detail" description="Ledger not found" />
        <div className="bg-white rounded-lg border flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-3">Ledger not found</p>
            <Link href="/banking/cash-advances">
              <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
            </Link>
          </div>
        </div>
      </div>
    )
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
    const rows = ledger.transactions.map((t, idx) => ({
      "No.": idx + 1,
      "Date": t.date,
      "Name": t.name,
      "Purpose/Account": t.purposeAccount,
      "Type": t.type,
      "Amount": t.amount,
      "Balance": t.balance,
      "Description": t.description,
      "Reference": t.reference,
      "Settlement": t.settlementId ? "Settled" : "Open",
    }))
    exportToExcel(rows, `${ledger.name}_transactions_${format(new Date(), "dd-MM-yyyy")}.xlsx`, "Transactions")
  }

  const handleDeleteTx = async (txId: string, name: string) => {
    const confirmed = await showConfirm(`Delete transaction "${name}"? Any linked Cash Book entry will be removed too.`)
    if (!confirmed) return
    deleteTx(ledger.id, txId)
    setSelected((prev) => {
      const next = new Set(prev)
      next.delete(txId)
      return next
    })
    toast.success("Transaction deleted")
  }

  const handleDeleteLedger = async () => {
    if (ledger.transactions.length > 0) {
      return toast.error("Cannot delete: ledger still has transactions")
    }
    const confirmed = await showConfirm(`Delete ledger "${ledger.name}"?`)
    if (!confirmed) return
    deleteLedger(ledger.id)
    toast.success("Ledger deleted")
    router.push("/banking/cash-advances")
  }

  const requests = ledger.requests ?? []

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Link href="/banking/cash-advances">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-gray-800">{ledger.name}</h1>
          <p className="text-sm text-gray-500">
            {ledger.bankAccount || "No bank account"} &middot; {ledger.currency}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-gray-400">Balance</p>
            <p className={cn("text-lg font-bold", ledger.balance < 0 ? "text-red-600" : ledger.balance > 0 ? "text-green-600" : "text-gray-400")}>
              {formatCurrency(ledger.balance, ledger.currency)}
            </p>
          </div>
          <AssigneeDropdown assignees={ledger.assignees} />
          <Button variant="outline" size="sm" onClick={() => setEditLedgerOpen(true)}>
            <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
          </Button>
          <Button variant="outline" size="sm" className="text-red-500" onClick={handleDeleteLedger}>
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
          </Button>
        </div>
      </div>

      <Tabs defaultValue="transactions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="transactions">Transactions ({ledger.transactions.length})</TabsTrigger>
          <TabsTrigger value="settlements">Settlements ({ledger.settlements.length})</TabsTrigger>
          <TabsTrigger value="requests">Requests ({requests.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions">
          <div className="flex justify-between items-center gap-2 mb-3">
            <div className="text-sm text-gray-500">
              {selectedCount > 0 ? (
                <span className="font-medium text-gray-700">{selectedCount} selected</span>
              ) : (
                <span>&nbsp;</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExportTx}>
                <Download className="h-4 w-4 mr-1" /> Excel
              </Button>
              {selectedCount === 1 && selectedTx?.type === "Debit" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRequestOpen(true)}
                >
                  <Send className="h-4 w-4 mr-1" /> Request
                </Button>
              )}
              {selectedCount >= 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSettlementOpen(true)}
                >
                  <FileCheck2 className="h-4 w-4 mr-1" /> Settle
                </Button>
              )}
              <Button
                size="sm"
                className="bg-[#0069B9] hover:bg-[#0057A0]"
                onClick={() => setTxDialogOpen(true)}
              >
                <Plus className="h-4 w-4 mr-1" /> Debit
              </Button>
            </div>
          </div>
          <div className="bg-white rounded-lg border">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={allSelectableSelected}
                    onCheckedChange={toggleAll}
                    disabled={selectableTxs.length === 0}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Purpose/Account</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {ledger.transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-gray-400 py-12">
                      No transactions yet. Click Add to create one.
                    </TableCell>
                  </TableRow>
                ) : ledger.transactions.map((t) => {
                  const isSettled = !!t.settlementId
                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        {!isSettled && (
                          <Checkbox
                            checked={selected.has(t.id)}
                            onCheckedChange={() => toggleOne(t.id)}
                            aria-label={`Select ${t.name}`}
                          />
                        )}
                      </TableCell>
                      <TableCell className="text-sm">{t.date}</TableCell>
                      <TableCell className="text-sm font-medium">{t.name}</TableCell>
                      <TableCell className="text-sm text-gray-500">{t.purposeAccount || "—"}</TableCell>
                      <TableCell className={cn("text-sm text-right font-medium", t.type === "Credit" ? "text-green-600" : "text-red-600")}>
                        {t.type === "Credit" ? "+" : "-"}{formatCurrency(t.amount, ledger.currency)}
                      </TableCell>
                      <TableCell className="text-sm text-right">{formatCurrency(t.balance, ledger.currency)}</TableCell>
                      <TableCell className="text-sm text-gray-500 font-mono">{t.reference || "—"}</TableCell>
                      <TableCell>
                        {isSettled ? (
                          <Badge variant="outline" className="text-[10px] bg-gray-50">Settled</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-600 border-amber-200">Open</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {!isSettled && (
                          <div className="flex items-center gap-0.5">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-[30px] w-7 text-gray-500 hover:text-gray-700"
                              onClick={() => setEditingTx(t)}
                              aria-label="Edit transaction"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-[30px] w-7 text-red-500"
                              onClick={() => handleDeleteTx(t.id, t.name)}
                              aria-label="Delete transaction"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="settlements">
          <div className="bg-white rounded-lg border">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Document No.</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead className="text-right">Transactions</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead>Requested On</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {ledger.settlements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-400 py-12">No settlements yet.</TableCell>
                  </TableRow>
                ) : ledger.settlements.map((s) => (
                  <TableRow
                    key={s.id}
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => setViewSettlement(s)}
                  >
                    <TableCell className="text-sm">{s.date}</TableCell>
                    <TableCell className="text-sm font-mono text-blue-600 hover:underline">{s.documentNo}</TableCell>
                    <TableCell className="text-sm max-w-[280px] truncate">{s.subject}</TableCell>
                    <TableCell className="text-sm text-right">{s.noOfTransactions}</TableCell>
                    <TableCell className="text-sm">{s.requestedBy}</TableCell>
                    <TableCell className="text-sm text-gray-500">{s.requestedOn}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="requests">
          <div className="bg-white rounded-lg border">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Document No.</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead>Requested On</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-400 py-12">No requests yet.</TableCell>
                  </TableRow>
                ) : requests.map((r) => {
                  const status = r.status ?? "Pending"
                  const statusClass =
                    status === "Approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : status === "Rejected" ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                  return (
                    <TableRow
                      key={r.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => setViewRequest(r)}
                    >
                      <TableCell className="text-sm">{r.date}</TableCell>
                      <TableCell className="text-sm font-mono text-blue-600 hover:underline">{r.documentNo}</TableCell>
                      <TableCell className="text-sm max-w-[280px] truncate">{r.subject}</TableCell>
                      <TableCell className="text-sm text-right">{formatCurrency(r.requestingAmount, ledger.currency)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-[10px] font-medium", statusClass)}>{status}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{r.requestedBy}</TableCell>
                      <TableCell className="text-sm text-gray-500">{r.requestedOn}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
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
