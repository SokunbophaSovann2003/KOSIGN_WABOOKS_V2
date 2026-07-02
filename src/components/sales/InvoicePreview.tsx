"use client"

import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Printer } from "lucide-react"
import type { Invoice } from "@/lib/mockData/invoices.mock"
import { InvoicePreviewBody } from "./InvoicePreviewBody"

interface InvoicePreviewProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  invoice: Invoice | null
  onPrint?: () => void
}

export function InvoicePreview({ open, onOpenChange, invoice, onPrint }: InvoicePreviewProps) {
  if (!invoice) return null

  function handlePrint() {
    if (onPrint) onPrint()
    else window.print()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-5 pb-3 border-b flex-shrink-0 flex-row items-center justify-between space-y-0">
          <DialogTitle>Invoice Preview</DialogTitle>
          <Button variant="outline" size="sm" onClick={handlePrint} className="mr-8">
            <Printer className="h-4 w-4 mr-1.5" /> Print
          </Button>
        </DialogHeader>

        <div id="invoice-print-area" className="flex-1 overflow-y-auto bg-gray-100 p-6">
          <div className="shadow-xs">
            <InvoicePreviewBody invoice={invoice} />
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 px-6 py-3 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
