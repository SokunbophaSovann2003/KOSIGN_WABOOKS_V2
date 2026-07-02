"use client"

import { useState } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ExchangeRateTag } from "@/components/shared/ExchangeRateTag"
import { Maximize2, Minimize2, Trash2, Pencil } from "lucide-react"
import type { Receipt } from "@/lib/mockData/receipts.mock"
import { cn } from "@/lib/utils"

const typeLabels: Record<string, string> = { taxable_person: "Taxable Person", non_taxable: "Non-Taxable Person", overseas_company: "Overseas Company" }

interface ReceiptDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  receipt: Receipt
  onDelete?: (id: string) => void
  onEdit?: (id: string) => void
  /** Read-only view — hides the Edit/Delete footer actions. */
  previewOnly?: boolean
}

function Field({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="py-2 border-b border-gray-50">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm text-gray-800 mt-0.5">{value || "—"}</p>
    </div>
  )
}

export function ReceiptDetailModal({ open, onOpenChange, receipt: r, onDelete, onEdit, previewOnly = false }: ReceiptDetailModalProps) {
  const [isMaximized, setIsMaximized] = useState(false)
  const cur = r.currency === "USD" ? "$" : "R"
  const dec = r.currency === "USD" ? 2 : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("overflow-hidden flex flex-col", isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-lg max-h-[90vh]")}>
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle>Receipt Details</DialogTitle>
            <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => setIsMaximized(!isMaximized)}>
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-1">
          <Field label="Receipt No." value={r.receiptNo} />
          <Field label="Date" value={r.date} />
          <Field label="Name" value={r.name} />
          <Field label="Type of Supplier" value={typeLabels[r.typeOfSupplier] || r.typeOfSupplier} />
          <Field label="Tax ID" value={r.taxId} />
          <Field label="Currency" value={r.currency} />
          {r.currency === "USD" && (
            <div className="py-2 border-b border-gray-50">
              <p className="text-xs text-gray-400">Rate</p>
              <ExchangeRateTag rate={r.exchangeRate} />
            </div>
          )}
          <Field label="Amount" value={`${cur}${r.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}`} />
          <Field label="Amount (KHR)" value={`R${r.amountKHR.toLocaleString()}`} />
          <Field label="Withholding Tax" value={r.withholdingTax} />
          <Field label="Tax Amount" value={`${cur}${r.taxAmount.toLocaleString(undefined, { minimumFractionDigits: dec })}`} />
          <Field label="Purpose/Account" value={r.purposeAccount} />
          <Field label="Description" value={r.description} />
          <Field label="Project/Site" value={r.projectSite} />
          <Field label="Payment method" value={r.paymentMethod} />
          {r.proof && <div className="py-2"><p className="text-xs text-gray-400">Proof</p><a href="#" className="text-sm text-blue-600 hover:underline">{r.proof}</a></div>}
        </div>

        {!previewOnly && (
          <DialogFooter className="flex-shrink-0 pt-3 justify-between">
            <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => onDelete?.(r.id)}><Trash2 className="h-4 w-4 mr-1" /> Delete</Button>
            <Button variant="outline" onClick={() => { onEdit?.(r.id); onOpenChange(false) }}><Pencil className="h-4 w-4 mr-1" /> Edit</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
