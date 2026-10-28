"use client"

import { useState } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ExchangeRateTag } from "@/components/shared/ExchangeRateTag"
import { Maximize2, Minimize2, Printer, FileText, Mail, Trash2, Pencil, X, Plus } from "lucide-react"
import type { Bill, BillPayment } from "@/lib/mockData/bills.mock"
import { BillPreview } from "@/components/purchases/BillPreview"
import { SendEmailDialog } from "@/components/shared/SendEmailDialog"
import { CancelPaymentDialog } from "@/components/shared/CancelPaymentDialog"
import { CreditConfirmationModal, type CreditMethod } from "@/components/sales/CreditConfirmationModal"
import { SearchBankTxnByDateModal } from "@/components/sales/SearchBankTxnByDateModal"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { mockCheques, saveCheques, type Cheque } from "@/lib/mockData/cheques.mock"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

const statusColors: Record<string, string> = {
  Open: "bg-blue-100 text-blue-700 border-blue-200",
  Paid: "bg-green-100 text-green-700 border-green-200",
  Overdue: "bg-red-100 text-red-700 border-red-200",
  Pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
}

interface BillDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bill: Bill
  onDelete?: (id: string) => void
  onEdit?: (id: string) => void
  onUpdate?: (bill: Bill) => void
  /** Read-only view — hides Edit/Delete actions and the Debit Confirmation dropdown. */
  previewOnly?: boolean
}

export function BillDetailModal({ open, onOpenChange, bill, onDelete, onEdit, onUpdate, previewOnly = false }: BillDetailModalProps) {
  const companyName = useCompanyProfileStore((s) => s.form.nameEn)
  const [isMaximized, setIsMaximized] = useState(false)
  const [showEmail, setShowEmail] = useState(false)
  const [cancelPaymentId, setCancelPaymentId] = useState<string | null>(null)
  const [debitMethod, setDebitMethod] = useState<CreditMethod | null>(null)
  const [showTransferPicker, setShowTransferPicker] = useState(false)
  const outstanding = Math.max(0, bill.total - (bill.paidAmount ?? 0))
  const cur = bill.currency === "USD" ? "$" : "R"
  const dec = bill.currency === "USD" ? 2 : 0

  const showSpec = bill.items.some((it) => (it.specification ?? "").trim() !== "")
  const showUom = bill.items.some((it) => (it.uom ?? "").trim() !== "")
  const showTaxation = bill.items.some((it) => (it.taxation ?? "").trim() !== "")
  const showTax = bill.items.some((it) => (it.taxAmount ?? 0) !== 0)
  const showRemarks = bill.items.some((it) => (it.remarks ?? "").trim() !== "")

  const printBillTemplate = () => {
    const source = document.getElementById("bill-print-content")
    if (!source) {
      toast.error("Print content not ready, please try again")
      return
    }

    // Clone the rendered Bill HTML so the print frame gets the exact rendered data
    const clone = source.cloneNode(true) as HTMLElement
    clone.removeAttribute("id")
    clone.removeAttribute("aria-hidden")
    clone.removeAttribute("style")
    clone.classList.add("bill-print-root")

    // Copy every stylesheet + inline style block so Tailwind, Khmer fonts, etc. are available in the iframe
    const styleNodes = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((node) => node.outerHTML)
      .join("\n")

    // Remove any previous iframe and create a fresh, hidden one
    const oldIframe = document.getElementById("bill-print-iframe")
    if (oldIframe) oldIframe.remove()

    const iframe = document.createElement("iframe")
    iframe.id = "bill-print-iframe"
    iframe.setAttribute("aria-hidden", "true")
    iframe.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;"
    document.body.appendChild(iframe)

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) {
      toast.error("Unable to create print frame")
      iframe.remove()
      return
    }

    const printOnlyCss = `
      <style>
        @page {
          size: A4 portrait;
          margin: 0;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          width: 210mm !important;
          height: 297mm !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body { display: block !important; overflow: hidden !important; }
        body > .bill-print-root {
          width: 210mm !important;
          max-width: none !important;
          height: 297mm !important;
          max-height: 297mm !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
          transform: none !important;
          zoom: 1 !important;
          box-sizing: border-box !important;
          page-break-after: avoid !important;
          page-break-inside: avoid !important;
          break-after: avoid !important;
          break-inside: avoid !important;
        }
        body > .bill-print-root > div {
          width: 210mm !important;
          min-width: 210mm !important;
          max-width: 210mm !important;
          height: 297mm !important;
          max-height: 297mm !important;
          min-height: 0 !important;
          margin: 0 !important;
          padding: 8mm !important;
          background: #ffffff !important;
          box-shadow: none !important;
          overflow: hidden !important;
          transform: none !important;
          zoom: 1 !important;
          box-sizing: border-box !important;
          font-size: 11pt !important;
          line-height: 1.35 !important;
          color: #111827 !important;
          display: flex !important;
          flex-direction: column !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        body > .bill-print-root > div > .mt-3 { margin-top: 2mm !important; }
        body > .bill-print-root > div > .mt-6,
        body > .bill-print-root > div > .mt-10 { margin-top: auto !important; padding-top: 6mm !important; }
        body > .bill-print-root > div > .mb-4 { margin-bottom: 2mm !important; }
        body > .bill-print-root > div > .mb-3 { margin-bottom: 2mm !important; }
        body > .bill-print-root > div > *:last-child { margin-top: auto !important; }
        body table {
          width: 100% !important;
          border-collapse: collapse !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        body table th,
        body table td { font-size: 9pt !important; }
        body img { max-width: 100% !important; height: auto !important; }
        ::-webkit-scrollbar { display: none; }
      </style>
    `

    doc.open()
    doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Bill ${bill.billNo}</title>
  ${styleNodes}
  ${printOnlyCss}
</head>
<body>${clone.outerHTML}</body>
</html>`)
    doc.close()

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } catch (err) {
        console.error("Print failed", err)
        toast.error("Print failed — see console")
      } finally {
        setTimeout(() => iframe.remove(), 1500)
      }
    }

    if (doc.readyState === "complete") {
      setTimeout(triggerPrint, 400)
    } else {
      iframe.addEventListener("load", () => setTimeout(triggerPrint, 400), { once: true })
    }
  }

  const handlePrint = () => printBillTemplate()
  const handlePdf = () => {
    toast.info("Use the Print dialog → 'Save as PDF' to export")
    printBillTemplate()
  }
  const handleEmail = () => {
    setShowEmail(true)
  }
  const handleEdit = () => {
    if (onEdit) {
      onEdit(bill.id)
      onOpenChange(false)
    } else {
      toast.info("Edit mode coming soon")
    }
  }

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("overflow-hidden flex flex-col", isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-6xl max-h-[90vh]")}>
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle>Bill Details</DialogTitle>
            <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => setIsMaximized(!isMaximized)}>
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-5 pr-1">
          <div className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">Bill No.</span>
              <span className="text-sm font-mono font-semibold text-[#0069B9]">{bill.billNo}</span>
              <Badge variant="outline" className={cn("text-xs", statusColors[bill.status])}>{bill.status}</Badge>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" className="h-[30px]" onClick={handlePrint}><Printer className="h-3.5 w-3.5 mr-1" /> Print</Button>
              <Button variant="ghost" size="sm" className="h-[30px]" onClick={handlePdf}><FileText className="h-3.5 w-3.5 mr-1" /> PDF</Button>
              <Button variant="ghost" size="sm" className="h-[30px]" onClick={handleEmail}><Mail className="h-3.5 w-3.5 mr-1" /> Email</Button>
              {!previewOnly && outstanding > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-[30px] border-[#0069B9] text-[#0069B9] hover:bg-blue-50 ml-1">
                      <Plus className="h-3.5 w-3.5 mr-1" /> Debit Confirmation
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem onClick={() => setDebitMethod("Cash")}>Cash</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setDebitMethod("Cheque")}>Cheque</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowTransferPicker(true)}>Transfer</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          <div className="grid grid-cols-5 gap-6">
            <div className="col-span-2 space-y-3">
              <div><p className="text-xs text-gray-400">Contacts</p><p className="text-sm font-medium">{bill.name}</p></div>
              <ExchangeRateTag rate={bill.exchangeRate} />
              <div><p className="text-xs text-gray-400">Issuer Information</p><p className="text-sm text-gray-700 whitespace-pre-line">{bill.issuerInfo}</p></div>
            </div>
            <div className="col-span-3 space-y-3">
              <div className="flex justify-between items-start">
                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  <div><p className="text-xs text-gray-400">Tax ID</p><p className="text-sm font-mono">{bill.taxId || "\u2014"}</p></div>
                  <div><p className="text-xs text-gray-400">Representative</p><p className="text-sm">{bill.representative || "\u2014"}</p></div>
                  <div><p className="text-xs text-gray-400">Currency</p><p className="text-sm">{bill.currency}</p></div>
                  <div><p className="text-xs text-gray-400">Payment Terms</p><p className="text-sm">{bill.paymentTerms}</p></div>
                </div>
                <div className="text-right min-w-[120px]">
                  <p className="text-xs text-gray-400">BALANCE DUE</p>
                  <p className={cn("text-2xl font-bold", outstanding <= 0 ? "text-gray-400" : "text-green-500")}>
                    {cur}{outstanding.toLocaleString(undefined, { minimumFractionDigits: dec })}
                  </p>
                  {(bill.paidAmount ?? 0) > 0 && outstanding > 0 && (
                    <p className="text-[10px] text-gray-400 mt-0.5">Paid {cur}{(bill.paidAmount ?? 0).toLocaleString(undefined, { minimumFractionDigits: dec })}</p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3 pt-2">
                <div><p className="text-xs text-gray-400">Bill No.</p><p className="text-sm font-mono">{bill.billNo}</p></div>
                <div><p className="text-xs text-gray-400">Issue Date</p><p className="text-sm">{bill.issueDate}</p></div>
                <div><p className="text-xs text-gray-400">Due Date</p><p className="text-sm">{bill.dueDate}</p></div>
                <div><p className="text-xs text-gray-400">Purpose/Account</p><p className="text-sm">{bill.purposeAccount || "\u2014"}</p></div>
              </div>
              {bill.projectSite && <div><p className="text-xs text-gray-400">Project/Site</p><p className="text-sm">{bill.projectSite}</p></div>}
            </div>
          </div>

          {(bill.payments?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-2">
              {bill.payments!.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 text-sm text-[#0069B9] font-medium"
                >
                  {p.method} {cur}{p.amount.toLocaleString(undefined, { minimumFractionDigits: dec })} ({p.date})
                  <button
                    type="button"
                    aria-label={`Cancel ${p.method} payment`}
                    className="h-4 w-4 rounded-full bg-gray-300 hover:bg-gray-400 text-white flex items-center justify-center"
                    onClick={() => setCancelPaymentId(p.id)}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {bill.items.length > 0 && (
            <div className="rounded-md border">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Item</TableHead>
                  {showSpec && <TableHead>Specification</TableHead>}
                  <TableHead className="text-right">Qty</TableHead>
                  {showUom && <TableHead>UOM</TableHead>}
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  {showTaxation && <TableHead>Taxation</TableHead>}
                  {showTax && <TableHead className="text-right">Tax</TableHead>}
                  {showRemarks && <TableHead>Remarks</TableHead>}
                </TableRow></TableHeader>
                <TableBody>
                  {bill.items.map(item => (
                    <TableRow key={item.id}>
                      <TableCell className="text-sm">{item.item}</TableCell>
                      {showSpec && <TableCell className="text-sm text-gray-500">{item.specification || "\u2014"}</TableCell>}
                      <TableCell className="text-sm text-right">{item.quantity}</TableCell>
                      {showUom && <TableCell className="text-sm">{item.uom || "\u2014"}</TableCell>}
                      <TableCell className="text-sm text-right">{cur}{item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: dec })}</TableCell>
                      <TableCell className="text-sm text-right font-medium">{cur}{item.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}</TableCell>
                      {showTaxation && <TableCell className="text-xs text-gray-500">{item.taxation || "\u2014"}</TableCell>}
                      {showTax && <TableCell className="text-sm text-right">{cur}{item.taxAmount.toLocaleString(undefined, { minimumFractionDigits: dec })}</TableCell>}
                      {showRemarks && <TableCell className="text-sm text-gray-500">{item.remarks || "\u2014"}</TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {bill.notes && <div><p className="text-xs text-gray-400 mb-1">Notes</p><p className="text-sm text-gray-700 whitespace-pre-line bg-gray-50 rounded-lg p-3">{bill.notes}</p></div>}

          <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-sm border rounded-lg p-4 bg-gray-50">
              <div className="flex justify-between"><span className="text-gray-500">Subtotal:</span><span>{cur}{bill.subtotal.toLocaleString(undefined, { minimumFractionDigits: dec })}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Tax:</span><span>{cur}{bill.tax.toLocaleString(undefined, { minimumFractionDigits: dec })}</span></div>
              <div className="flex justify-between font-bold border-t pt-1.5"><span>Total:</span><span className="text-green-600">{cur}{bill.total.toLocaleString(undefined, { minimumFractionDigits: dec })}</span></div>
              <div className="flex justify-between text-xs text-gray-400 pt-1"><span>Total (KHR):</span><span>R{bill.totalKHR.toLocaleString()}</span></div>
            </div>
          </div>
        </div>

        {!previewOnly && (
          <DialogFooter className="flex-shrink-0 pt-3 justify-between">
            <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => onDelete?.(bill.id)}><Trash2 className="h-4 w-4 mr-1" /> Delete</Button>
            <Button variant="outline" onClick={handleEdit}><Pencil className="h-4 w-4 mr-1" /> Edit</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
    {debitMethod && (
      <CreditConfirmationModal
        open={!!debitMethod}
        onOpenChange={(o) => !o && setDebitMethod(null)}
        method={debitMethod}
        currency={bill.currency}
        outstandingAmount={outstanding}
        invoiceNo={bill.billNo}
        direction="debit"
        onConfirm={(payload) => {
          if (!onUpdate) { setDebitMethod(null); return }
          // For Cheque: auto-create a new Cheque entry (Type: Debit) and link it via chequeId
          let chequeId: string | undefined
          if (payload.method === "Cheque" && payload.bank && payload.reference) {
            const dateDDMM = /^\d{4}-\d{2}-\d{2}$/.test(payload.date)
              ? payload.date.split("-").reverse().join("-")
              : payload.date
            const newCheque: Cheque = {
              id: `cq-${Date.now()}`,
              date: dateDDMM,
              type: "Debit",
              name: bill.name,
              currency: bill.currency,
              amount: payload.amount,
              issuedBank: payload.bank,
              chequeNo: payload.reference,
              purposeAccount: "A/P Paid",
              status: "Issued",
              description: `Bill ${bill.billNo}`,
              proof: "",
            }
            mockCheques.unshift(newCheque)
            saveCheques()
            chequeId = newCheque.id
          }
          const payment: BillPayment = {
            id: `pay-${Date.now()}`,
            method: payload.method,
            date: payload.date,
            amount: payload.amount,
            reference: payload.reference,
            bank: payload.bank,
            chequeId,
          }
          const newPaid = (bill.paidAmount ?? 0) + payload.amount
          const isFullyPaid = newPaid + 0.001 >= bill.total
          const nextStatus: Bill["status"] = isFullyPaid ? "Paid" : bill.status === "Overdue" ? "Overdue" : "Open"
          onUpdate({
            ...bill,
            paidAmount: newPaid,
            payments: [...(bill.payments ?? []), payment],
            status: nextStatus,
          })
          setDebitMethod(null)
          const chequeMsg = chequeId ? ` · Cheque created` : ""
          toast.success(
            isFullyPaid
              ? `Bill ${bill.billNo} fully paid (${cur}${payload.amount.toLocaleString(undefined, { minimumFractionDigits: dec })} via ${payload.method})${chequeMsg}`
              : `Debit of ${cur}${payload.amount.toLocaleString(undefined, { minimumFractionDigits: dec })} recorded via ${payload.method}${chequeMsg}`
          )
        }}
      />
    )}
    <SearchBankTxnByDateModal
      open={showTransferPicker}
      onOpenChange={setShowTransferPicker}
      kind="debit"
      invoiceCurrency={bill.currency}
      excludeInvoiceId={bill.id}
      outstandingAmount={outstanding}
      onConfirm={(selectedTxns) => {
        if (selectedTxns.length === 0 || !onUpdate) return
        const linkedSum = selectedTxns.reduce((s, t) => s + t.withdrawal, 0)
        const applyAmount = Math.min(linkedSum, outstanding)
        const refList = selectedTxns.map((t) => `${t.bank} ${t.accountNo} (${t.date})`).join("; ")
        const payment: BillPayment = {
          id: `pay-${Date.now()}`,
          method: "Transfer",
          date: selectedTxns[0].date,
          amount: applyAmount,
          reference: selectedTxns.length === 1 ? `${selectedTxns[0].bank} ${selectedTxns[0].accountNo}` : `${selectedTxns.length} txns`,
          bank: selectedTxns[0].bank,
          bankTxnIds: selectedTxns.map((t) => t.id),
        }
        const newPaid = (bill.paidAmount ?? 0) + applyAmount
        const isFullyPaid = newPaid + 0.001 >= bill.total
        const nextStatus: Bill["status"] = isFullyPaid ? "Paid" : bill.status === "Overdue" ? "Overdue" : "Open"
        onUpdate({
          ...bill,
          paidAmount: newPaid,
          payments: [...(bill.payments ?? []), payment],
          status: nextStatus,
        })
        toast.success(
          isFullyPaid
            ? `Bill ${bill.billNo} fully paid (${cur}${applyAmount.toLocaleString(undefined, { minimumFractionDigits: dec })} via Transfer · ${selectedTxns.length} bank txn${selectedTxns.length > 1 ? "s" : ""} linked)`
            : `${cur}${applyAmount.toLocaleString(undefined, { minimumFractionDigits: dec })} linked via Transfer (${selectedTxns.length} txn${selectedTxns.length > 1 ? "s" : ""})`
        )
      }}
    />
    <CancelPaymentDialog
      open={!!cancelPaymentId}
      onOpenChange={(o) => !o && setCancelPaymentId(null)}
      direction="debit"
      onConfirm={() => {
        const target = bill.payments?.find((p) => p.id === cancelPaymentId)
        if (!target || !onUpdate) { setCancelPaymentId(null); return }
        const remaining = (bill.payments ?? []).filter((p) => p.id !== cancelPaymentId)
        const newPaid = Math.max(0, (bill.paidAmount ?? 0) - target.amount)
        const nextStatus: Bill["status"] = newPaid <= 0
          ? (bill.status === "Paid" ? "Open" : bill.status)
          : bill.status === "Paid"
            ? "Open"
            : bill.status
        onUpdate({ ...bill, payments: remaining, paidAmount: newPaid, status: nextStatus })
        toast.success(`${target.method} debit of ${cur}${target.amount.toLocaleString(undefined, { minimumFractionDigits: dec })} cancelled`)
        setCancelPaymentId(null)
      }}
    />
    {(() => {
      const bodyLines = [
        `Dear ${bill.name},`,
        ``,
        `Bill arrived from ${companyName},`,
        ``,
        `• Document Type : Bill`,
        `• Document No.  : ${bill.billNo}`,
        `• Issue Date    : ${bill.issueDate}`,
        `• Amount        : ${cur}${bill.total.toLocaleString(undefined, { minimumFractionDigits: dec })}`,
        ``,
        `Please review the attached document.`,
      ].join("\n")
      return (
        <SendEmailDialog
          open={showEmail}
          onOpenChange={setShowEmail}
          documentType="Bill"
          documentNo={bill.billNo}
          contactId={bill.contactId}
          recipientName={bill.name}
          defaultSubject={`Issued Bill ${bill.billNo} to ${bill.name}.`}
          defaultBody={bodyLines}
          previewContent={<BillPreview bill={bill} />}
          onSend={() => toast.success("Bill sent successfully")}
        />
      )
    })()}
    <div
      id="bill-print-content"
      style={{ position: "fixed", left: "-99999px", top: 0, width: "210mm" }}
      aria-hidden="true"
    >
      <BillPreview bill={bill} />
    </div>
    </>
  )
}
