"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreVertical, Pencil, Trash2, Printer } from "lucide-react"
import { mockBankTransactions, saveBankTransactions, type BankTransaction } from "@/lib/mockData/bankTransactions.mock"
import { toast } from "@/lib/ui/app-toast"
import { useConfirmStore } from "@/stores/confirmStore"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction: BankTransaction | null
  onEdit: () => void
  onDeleted?: () => void
}

export function TransactionDetailsDialog({ open, onOpenChange, transaction, onEdit, onDeleted }: Props) {
  const showConfirm = useConfirmStore((s) => s.show)

  if (!transaction) return null
  const t = transaction
  const sym = t.currency === "USD" ? "$" : "R"
  const fmt = (v: number) =>
    t.currency === "USD"
      ? `${sym}${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      : `${sym}${v.toLocaleString()}`

  const handleDelete = async () => {
    const confirmed = await showConfirm("Delete this transaction?")
    if (!confirmed) return
    const i = mockBankTransactions.findIndex((x) => x.id === t.id)
    if (i >= 0) mockBankTransactions.splice(i, 1)
    saveBankTransactions()
    toast.success("Transaction deleted")
    onOpenChange(false)
    onDeleted?.()
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold flex-1 text-center">Transaction Details</h3>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-[30px] w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => { onOpenChange(false); onEdit() }}>
                  <Pencil className="h-4 w-4 mr-2" /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDelete} className="text-red-600 focus:text-red-600">
                  <Trash2 className="h-4 w-4 mr-2" /> Delete
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-2" /> Print
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="border rounded-md divide-y">
            <Row label="Date/Time" value={`${t.date}${t.time ? " " + t.time : ""}`} />
            <Row label="Bank/Account No." value={`${t.bank} / ${t.accountNo}`} />
            <Row label="Deposit" value={t.deposit > 0 ? fmt(t.deposit) : ""} />
            <Row label="Withdrawal" value={t.withdrawal > 0 ? fmt(t.withdrawal) : ""} />
            <Row label="Balance" value={t.balance ? fmt(t.balance) : ""} />
            <Row label="Remarks" value={t.remarks} />
            <Row label="Memo" value={t.memo} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[160px_1fr] items-stretch text-sm">
      <div className="bg-gray-50 px-3 py-2 text-gray-600">{label}</div>
      <div className="px-3 py-2 text-right">{value || "—"}</div>
    </div>
  )
}
