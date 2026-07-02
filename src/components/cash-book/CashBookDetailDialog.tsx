"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import type { CashBookEntry } from "@/types/cashBook.types"
import { formatDate, formatCurrency } from "@/lib/utils"
import { FileText, Paperclip, Lock, Pencil, Trash2 } from "lucide-react"
// Badge kept for potential future use

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: CashBookEntry | null
  onEdit?: (entry: CashBookEntry) => void
  onDelete?: (entry: CashBookEntry) => void
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_1fr] items-start gap-3 py-2">
      <span className="text-sm text-gray-500 pt-0.5">{label}</span>
      <div className="text-sm text-gray-900">{children}</div>
    </div>
  )
}

export function CashBookDetailDialog({ open, onOpenChange, entry, onEdit, onDelete }: Props) {
  if (!entry) return null

  const isCredit = entry.entryType === "credit"
  const isDebit = entry.entryType === "debit"
  const amount = isCredit ? entry.credit : isDebit ? entry.debit : null

  const typeLabel =
    entry.entryType === "credit" ? "Credit (Cash In)" :
    entry.entryType === "debit" ? "Debit (Cash Out)" :
    entry.entryType === "opening_balance" ? "Opening Balance" :
    "Closing Balance"

  const typeColor =
    entry.entryType === "credit" ? "bg-green-100 text-green-700 border-green-200" :
    entry.entryType === "debit" ? "bg-red-100 text-red-700 border-red-200" :
    entry.entryType === "opening_balance" ? "bg-blue-100 text-blue-700 border-blue-200" :
    "bg-gray-100 text-gray-600 border-gray-200"

  const refDisplay = entry.sourceLabel?.replace(/^Invoice\s+|^Bill\s+/, "") || entry.referenceNo || "—"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <DialogTitle className="text-base font-semibold text-gray-900">
              {refDisplay}
            </DialogTitle>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${typeColor}`}>
              {typeLabel}
            </span>
            {entry.sourceRef && (
              <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                <Lock className="h-3 w-3" /> Linked
              </span>
            )}
          </div>
        </DialogHeader>

        <Separator />

        <div className="divide-y divide-gray-100">
          {entry.date && (
            <DetailRow label="Date">{formatDate(entry.date)}</DetailRow>
          )}

          {amount !== null && (
            <DetailRow label="Amount">
              <span className={`font-semibold text-base ${isCredit ? "text-green-600" : isDebit ? "text-red-600" : "text-gray-800"}`}>
                {formatCurrency(amount, entry.currency)}
              </span>
              <span className="ml-2 text-xs text-gray-400">{entry.currency}</span>
            </DetailRow>
          )}

          <DetailRow label="Balance">
            <span className="font-semibold">{formatCurrency(entry.balance, entry.currency)}</span>
          </DetailRow>

          {entry.contactName && (
            <DetailRow label="Contact">{entry.contactName}</DetailRow>
          )}

          {entry.purposeAccount && (
            <DetailRow label="Purpose / Account">
              <span className="text-[#0069B9]">{entry.purposeAccount}</span>
            </DetailRow>
          )}

          {entry.description && (
            <DetailRow label="Description">
              <span className="text-gray-700 whitespace-pre-wrap">{entry.description}</span>
            </DetailRow>
          )}

          {entry.sourceLabel && (
            <DetailRow label="Source Document">
              <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100 font-mono">
                {entry.sourceLabel}
              </span>
            </DetailRow>
          )}

          {entry.attachedExpense && (
            <DetailRow label="Attached Expense">
              <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100">
                <FileText className="h-3 w-3" />
                {entry.attachedExpense.kind === "receipt" ? "Receipt" : "Bill"} · {entry.attachedExpense.documentNo}
              </span>
            </DetailRow>
          )}

          {entry.attachments && entry.attachments.length > 0 && (
            <DetailRow label="Proof">
              <div className="flex flex-col gap-1">
                {entry.attachments.map((name, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 text-xs text-blue-600">
                    <Paperclip className="h-3 w-3" />
                    {name}
                  </span>
                ))}
              </div>
            </DetailRow>
          )}

          <Separator className="my-1" />

          {entry.author && (
            <DetailRow label="Author">{entry.author}</DetailRow>
          )}

          {entry.createdAt && (
            <DetailRow label="Created At">
              {new Date(entry.createdAt).toLocaleString("en-GB", {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit", second: "2-digit",
              })}
            </DetailRow>
          )}

          {entry.lastModifiedAt && (
            <DetailRow label="Last Modified">
              <div>
                {new Date(entry.lastModifiedAt).toLocaleString("en-GB", {
                  day: "2-digit", month: "2-digit", year: "numeric",
                  hour: "2-digit", minute: "2-digit", second: "2-digit",
                })}
                {entry.lastModifiedBy && (
                  <span className="block text-xs text-gray-400 mt-0.5">{entry.lastModifiedBy}</span>
                )}
              </div>
            </DetailRow>
          )}
        </div>

        {!entry.sourceRef &&
          entry.entryType !== "opening_balance" &&
          entry.entryType !== "closing_balance" && (
          <div className="flex justify-end gap-2 pt-2">
            {onEdit && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => { onOpenChange(false); onEdit(entry) }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
            {onDelete && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                onClick={() => { onOpenChange(false); onDelete(entry) }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
