"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Maximize2, Minimize2, Printer, FileText, Mail, Trash2, Pencil, Plus, X, ChevronDown } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { CancelPaymentDialog } from "@/components/shared/CancelPaymentDialog"
import { InvoicePreviewBody } from "@/components/sales/InvoicePreviewBody"
import { SendEmailDialog } from "@/components/shared/SendEmailDialog"
import { CreditConfirmationModal, type CreditMethod } from "@/components/sales/CreditConfirmationModal"
import { SearchBankTxnByDateModal } from "@/components/sales/SearchBankTxnByDateModal"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Invoice, InvoicePayment } from "@/lib/mockData/invoices.mock"
import { mockCheques, saveCheques, type Cheque } from "@/lib/mockData/cheques.mock"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { lockCreditConfirmationByBankTxnId } from "@/lib/mockData/creditConfirmations.mock"
import { useAuthStore } from "@/stores/authStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

interface InvoiceDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  invoice: Invoice
  onDelete: (id: string) => void
  onEdit?: (id: string) => void
  onUpdate?: (invoice: Invoice) => void
  readOnly?: boolean
}

export function InvoiceDetailModal({ open, onOpenChange, invoice: inv, onDelete, onEdit, onUpdate, readOnly }: InvoiceDetailModalProps) {
  const companyName = useCompanyProfileStore((s) => s.form.nameEn)
  const [showEmail, setShowEmail] = useState(false)
  const [isMaximized, setIsMaximized] = useState(false)
  const [creditMethod, setCreditMethod] = useState<CreditMethod | null>(null)
  const [showTransferPicker, setShowTransferPicker] = useState(false)
  const [cancelPaymentId, setCancelPaymentId] = useState<string | null>(null)

  const cur = inv.currency === "USD" ? "$" : "R"
  const dec = inv.currency === "USD" ? 2 : 0
  const typeLabel = inv.type === "tax" ? "Tax Invoice" : "Commercial Invoice"

  const printInvoiceTemplate = () => {
    const source = document.getElementById("invoice-print-content")
    if (!source) {
      toast.error("Print content not ready, please try again")
      return
    }

    const clone = source.cloneNode(true) as HTMLElement
    clone.removeAttribute("id")
    clone.removeAttribute("aria-hidden")
    clone.removeAttribute("style")
    clone.classList.add("invoice-print-root")

    const styleNodes = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((node) => node.outerHTML)
      .join("\n")

    const oldIframe = document.getElementById("invoice-print-iframe")
    if (oldIframe) oldIframe.remove()

    const iframe = document.createElement("iframe")
    iframe.id = "invoice-print-iframe"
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
        body > .invoice-print-root {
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
        body > .invoice-print-root > div {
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
        body > .invoice-print-root > div > .mt-5 { margin-top: 3mm !important; }
        body > .invoice-print-root > div > .mt-10 { margin-top: auto !important; padding-top: 6mm !important; }
        body > .invoice-print-root > div > .mb-6 { margin-bottom: 3mm !important; }
        body > .invoice-print-root > div > .mb-4 { margin-bottom: 2mm !important; }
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
  <title>${typeLabel} ${inv.invoiceNo}</title>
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

  const handlePrint = () => printInvoiceTemplate()
  const handlePdf = () => {
    toast.info("Use the Print dialog → 'Save as PDF' to export")
    printInvoiceTemplate()
  }
  const handleEmail = () => {
    setShowEmail(true)
  }
  const handleEdit = () => {
    if (onEdit) {
      onEdit(inv.id)
      onOpenChange(false)
    } else {
      toast.info("Edit mode coming soon")
    }
  }

  const totalKHR = inv.currency === "USD"
    ? Math.round(inv.total * (inv.exchangeRate || 0))
    : Math.round(inv.total)

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className={cn(
          "overflow-hidden flex flex-col p-0 gap-0",
          isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-6xl max-h-[90vh]"
        )}
      >
        {/* Top Title Bar */}
        <DialogHeader className="flex-shrink-0 px-6 py-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-semibold">{typeLabel} Details</DialogTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-7 text-gray-500"
                onClick={() => setIsMaximized(!isMaximized)}
                aria-label={isMaximized ? "Restore" : "Maximize"}
              >
                {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-7 text-gray-500"
                onClick={() => onOpenChange(false)}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Title row: Invoice No + actions + status */}
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              INVOICE No. {inv.invoiceNo}
            </h1>
            <div className="flex items-start gap-6">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="h-[30px] px-3 border-gray-200" onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-1.5" /> Print
                </Button>
                <Button variant="outline" size="sm" className="h-[30px] px-3 border-gray-200" onClick={handlePdf}>
                  <FileText className="h-4 w-4 mr-1.5 text-red-500" /> PDF
                </Button>
                <Button variant="outline" size="sm" className="h-[30px] px-3 border-gray-200" onClick={handleEmail}>
                  <Mail className="h-4 w-4 mr-1.5" /> Email
                </Button>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Invoice Status</p>
                <p
                  className={cn(
                    "text-3xl font-bold leading-tight mt-0.5",
                    inv.status === "Paid" && "text-emerald-500",
                    inv.status === "Open" && "text-blue-500",
                    inv.status === "Partially Paid" && "text-amber-500",
                    inv.status === "Overdue" && "text-red-500",
                    inv.status === "On Hold" && "text-gray-400"
                  )}
                >
                  {inv.status.toUpperCase()}
                </p>
              </div>
            </div>
          </div>

          {/* Contact / Tax-info row */}
          <div className="grid grid-cols-12 gap-x-8 gap-y-3">
            <div className="col-span-5 space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs text-gray-600">
                  Contact <span className="text-red-500">*</span>
                </label>
                <Input
                  value={inv.contactName}
                  readOnly
                  className="bg-gray-50"
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 h-10 px-3 bg-gray-50 border border-gray-200 rounded-md text-sm">
                  <span className="font-medium">1 USD</span>
                  <span>{"🇺🇸"}</span>
                  <span className="text-gray-400">=</span>
                </div>
                <div className="flex-1 flex items-center gap-2 h-10 px-3 bg-gray-50 border border-gray-200 rounded-md text-sm">
                  <span className="flex-1 text-right font-medium">
                    {(inv.exchangeRate || 0).toLocaleString()} KHR
                  </span>
                  <span>{"🇰🇭"}</span>
                </div>
              </div>
            </div>

            <div className="col-span-7 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 content-start pt-1">
              <span className="text-sm text-gray-500">Tax ID</span>
              <span className="text-sm font-semibold text-gray-900">{inv.taxId || "—"}</span>
              <span className="text-sm text-gray-500">Representative</span>
              <span className="text-sm font-semibold text-gray-900">{inv.representative || "—"}</span>
              <span className="text-sm text-gray-500">Currency</span>
              <span className="text-sm font-semibold text-gray-900">{inv.currency}</span>
            </div>
          </div>

          {/* Billing Information + invoice meta fields */}
          <div className="grid grid-cols-12 gap-x-8 gap-y-4">
            <div className="col-span-5 space-y-1.5">
              <label className="text-xs text-gray-600">Billing Information</label>
              <Textarea
                value={inv.billingInfo}
                readOnly
                rows={5}
                className="bg-gray-50 resize-none whitespace-pre-line min-h-[120px]"
              />
            </div>

            <div className="col-span-7 space-y-3">
              <div className="grid grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-600">Invoice No.</label>
                  <Input value={inv.invoiceNo} readOnly className="bg-gray-50" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-600">Payment Terms</label>
                  <div className="relative">
                    <Input value={inv.paymentTerms} readOnly className="bg-gray-50 pr-8" />
                    <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-600">Issue Date</label>
                  <Input value={inv.issueDate} readOnly className="bg-gray-50" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-600">Due Date</label>
                  <Input value={inv.dueDate} readOnly className="bg-gray-50" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-600">Purpose/Account</label>
                  <div className="relative">
                    <Input value={inv.purposeAccount || ""} readOnly className="bg-gray-50 pr-8" />
                    <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-600">Project/Site</label>
                  <div className="relative">
                    <Input
                      value={inv.items?.[0]?.projectSite || ""}
                      readOnly
                      className="bg-gray-50 pr-8"
                    />
                    <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-600">Description</label>
                  <Input
                    value={inv.description || ""}
                    readOnly
                    className="bg-gray-50"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payment receipt link(s) */}
          {(inv.payments?.length ?? 0) > 0 && (
            <div className="space-y-1">
              {inv.payments!.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <a
                    href="#"
                    className="text-[#0069B9] font-semibold hover:underline"
                    onClick={(e) => e.preventDefault()}
                  >
                    Received by {p.method === "Transfer" ? (p.bank || "Bank") : p.method}
                    {" — "}
                    {cur}{p.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}
                    {p.reference ? ` (${p.reference})` : ""}
                    {" "}
                    {p.date}
                  </a>
                  {!readOnly && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-gray-400 hover:text-red-600"
                      aria-label="Cancel credit"
                      onClick={() => setCancelPaymentId(p.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Line items table */}
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="text-left font-medium px-4 py-2.5 w-[28%]">Item</th>
                  <th className="text-left font-medium px-4 py-2.5 w-[14%]">Quantity</th>
                  <th className="text-left font-medium px-4 py-2.5 w-[12%]">Unit Price</th>
                  <th className="text-left font-medium px-4 py-2.5 w-[10%]">
                    <span className="inline-flex items-center gap-1">
                      Discount <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                    </span>
                  </th>
                  <th className="text-left font-medium px-4 py-2.5 w-[12%]">Amount</th>
                  <th className="text-left font-medium px-4 py-2.5 w-[12%]">
                    <span className="inline-flex items-center gap-1">
                      Taxation <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                    </span>
                  </th>
                  <th className="text-left font-medium px-4 py-2.5 w-[12%]">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {inv.items.map((item) => (
                  <tr key={item.id} className="border-t border-gray-100">
                    <td className="px-3 py-2">
                      <Input value={item.item} readOnly className="bg-gray-50" />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={item.quantity}
                          readOnly
                          className="bg-gray-50 text-right flex-1 min-w-0"
                        />
                        <Input
                          value={item.uom || ""}
                          readOnly
                          className="bg-gray-50 w-14 px-2 text-center"
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: dec })}
                        readOnly
                        className="bg-gray-50 text-right"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={
                          inv.discountMode === "amount"
                            ? item.discount.toLocaleString(undefined, { minimumFractionDigits: dec })
                            : item.discount.toFixed(2)
                        }
                        readOnly
                        className="bg-gray-50 text-right"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={item.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}
                        readOnly
                        className="bg-gray-50 text-right"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="relative">
                        <Input
                          value={item.taxation || ""}
                          readOnly
                          className="bg-gray-50 pr-7"
                        />
                        <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={item.remarks || ""}
                        readOnly
                        className="bg-gray-50"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Note + Totals */}
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-7 space-y-1.5">
              <label className="text-xs text-gray-600">Note</label>
              <Textarea
                value={inv.notes || ""}
                readOnly
                rows={5}
                className="bg-gray-50 resize-none min-h-[120px]"
              />
            </div>
            <div className="col-span-5">
              <div className="border border-gray-200 rounded-md bg-white divide-y divide-gray-100">
                <div className="flex justify-between items-center px-4 py-2.5">
                  <span className="text-sm font-semibold text-gray-700">Subtotal</span>
                  <span className="text-sm font-semibold">
                    {cur}{inv.subtotal.toLocaleString(undefined, { minimumFractionDigits: dec })}
                  </span>
                </div>
                <div className="flex justify-between items-center px-4 py-2.5">
                  <span className="text-sm text-gray-600">Tax</span>
                  <span className="text-sm">
                    {cur}{inv.tax.toLocaleString(undefined, { minimumFractionDigits: dec })}
                  </span>
                </div>
                <div className="flex justify-between items-center px-4 py-2.5">
                  <span className="text-sm text-gray-600">Total</span>
                  <span className="text-sm">
                    {cur}{inv.total.toLocaleString(undefined, { minimumFractionDigits: dec })}
                  </span>
                </div>
                <div className="flex justify-between items-center px-4 py-3">
                  <span className="text-base font-bold text-gray-900">Total</span>
                  <span className="text-base font-bold text-gray-900">
                    R {totalKHR.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        {!readOnly && (
          <div className="flex-shrink-0 px-6 py-4 border-t flex items-center justify-between gap-3">
            <div>
              {Math.max(0, inv.total - (inv.paidAmount ?? 0)) > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-[30px] border-[#0069B9] text-[#0069B9] hover:bg-blue-50">
                      <Plus className="h-3.5 w-3.5 mr-1" /> Credit Confirmation
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-36">
                    <DropdownMenuItem onClick={() => setCreditMethod("Cash")}>Cash</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setCreditMethod("Cheque")}>Cheque</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowTransferPicker(true)}>Transfer</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-[30px] text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => onDelete(inv.id)}
              >
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </Button>
              <Button
                variant="outline"
                className="h-[30px] text-[#0069B9] border-[#0069B9] hover:bg-blue-50"
                onClick={handleEdit}
              >
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
    <div
      id="invoice-print-content"
      style={{ position: "fixed", left: "-99999px", top: 0, width: "210mm" }}
      aria-hidden="true"
    >
      <InvoicePreviewBody invoice={inv} />
    </div>
    {creditMethod && (
      <CreditConfirmationModal
        open={!!creditMethod}
        onOpenChange={(o) => !o && setCreditMethod(null)}
        method={creditMethod}
        currency={inv.currency}
        outstandingAmount={Math.max(0, inv.total - (inv.paidAmount ?? 0))}
        invoiceNo={inv.invoiceNo}
        onConfirm={(payload) => {
          let chequeId: string | undefined
          if (payload.method === "Cheque" && payload.bank && payload.reference) {
            const dateDDMM = /^\d{4}-\d{2}-\d{2}$/.test(payload.date)
              ? payload.date.split("-").reverse().join("-")
              : payload.date
            const newCheque: Cheque = {
              id: `cq-${Date.now()}`,
              date: dateDDMM,
              type: "Credit",
              name: inv.contactName,
              currency: inv.currency,
              amount: payload.amount,
              issuedBank: payload.bank,
              chequeNo: payload.reference,
              purposeAccount: "A/R Received",
              status: "Issued",
              description: `Invoice ${inv.invoiceNo}`,
              proof: "",
            }
            mockCheques.unshift(newCheque)
            saveCheques()
            chequeId = newCheque.id
          }

          const payment: InvoicePayment = {
            id: `pay-${Date.now()}`,
            method: payload.method,
            date: payload.date,
            amount: payload.amount,
            reference: payload.reference,
            bank: payload.bank,
            chequeId,
          }
          const newPaid = (inv.paidAmount ?? 0) + payload.amount
          const isFullyPaid = newPaid + 0.001 >= inv.total
          const now = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
          const nextStatus: Invoice["status"] = isFullyPaid
            ? "Paid"
            : inv.status === "Overdue"
              ? "Overdue"
              : "Partially Paid"
          const updated: Invoice = {
            ...inv,
            paidAmount: newPaid,
            payments: [...(inv.payments ?? []), payment],
            status: nextStatus,
            lastModifiedDate: now,
            lastModifiedBy: useAuthStore.getState().user?.name ?? "Admin",
          }
          onUpdate?.(updated)
          const sym = inv.currency === "USD" ? "$" : "R"
          const dec2 = inv.currency === "USD" ? 2 : 0
          const chequeMsg = chequeId ? ` · Cheque created` : ""
          toast.success(
            isFullyPaid
              ? `Invoice ${inv.invoiceNo} fully paid (${sym}${payload.amount.toLocaleString(undefined, { minimumFractionDigits: dec2 })} via ${payload.method})${chequeMsg}`
              : `Credit of ${sym}${payload.amount.toLocaleString(undefined, { minimumFractionDigits: dec2 })} recorded via ${payload.method}${chequeMsg}`
          )
        }}
      />
    )}
    <SearchBankTxnByDateModal
      open={showTransferPicker}
      onOpenChange={setShowTransferPicker}
      invoiceCurrency={inv.currency}
      excludeInvoiceId={inv.id}
      outstandingAmount={Math.max(0, inv.total - (inv.paidAmount ?? 0))}
      onConfirm={(selectedTxns) => {
        if (selectedTxns.length === 0) return
        const linkedSum = selectedTxns.reduce((s, t) => s + t.deposit, 0)
        const outstanding = Math.max(0, inv.total - (inv.paidAmount ?? 0))
        const applyAmount = Math.min(linkedSum, outstanding)
        const payment: InvoicePayment = {
          id: `pay-${Date.now()}`,
          method: "Transfer",
          date: selectedTxns[0].date,
          amount: applyAmount,
          reference: selectedTxns.length === 1 ? `${selectedTxns[0].bank} ${selectedTxns[0].accountNo}` : `${selectedTxns.length} txns`,
          bank: selectedTxns[0].bank,
          bankTxnIds: selectedTxns.map((t) => t.id),
        }
        const newPaid = (inv.paidAmount ?? 0) + applyAmount
        const isFullyPaid = newPaid + 0.001 >= inv.total
        const now = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
        const nextStatus: Invoice["status"] = isFullyPaid
          ? "Paid"
          : inv.status === "Overdue"
            ? "Overdue"
            : "Partially Paid"
        onUpdate?.({
          ...inv,
          paidAmount: newPaid,
          payments: [...(inv.payments ?? []), payment],
          status: nextStatus,
          lastModifiedDate: now,
          lastModifiedBy: useAuthStore.getState().user?.name ?? "Admin",
        })
        selectedTxns.forEach((t) => lockCreditConfirmationByBankTxnId(t.id, inv.invoiceNo, inv.contactName))
        const sym = inv.currency === "USD" ? "$" : "R"
        const dec2 = inv.currency === "USD" ? 2 : 0
        toast.success(
          isFullyPaid
            ? `Invoice ${inv.invoiceNo} fully paid (${sym}${applyAmount.toLocaleString(undefined, { minimumFractionDigits: dec2 })} via Transfer · ${selectedTxns.length} bank txn${selectedTxns.length > 1 ? "s" : ""} linked)`
            : `${sym}${applyAmount.toLocaleString(undefined, { minimumFractionDigits: dec2 })} linked via Transfer (${selectedTxns.length} txn${selectedTxns.length > 1 ? "s" : ""})`
        )
      }}
    />
    <CancelPaymentDialog
      open={!!cancelPaymentId}
      onOpenChange={(o) => !o && setCancelPaymentId(null)}
      direction="credit"
      onConfirm={() => {
        const target = inv.payments?.find((p) => p.id === cancelPaymentId)
        if (!target || !onUpdate) { setCancelPaymentId(null); return }
        const remaining = (inv.payments ?? []).filter((p) => p.id !== cancelPaymentId)
        const newPaid = Math.max(0, (inv.paidAmount ?? 0) - target.amount)
        const now = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
        const nextStatus: Invoice["status"] = newPaid <= 0
          ? (inv.status === "Overdue" ? "Overdue" : "Open")
          : inv.status === "Paid"
            ? "Partially Paid"
            : inv.status
        onUpdate({
          ...inv,
          payments: remaining,
          paidAmount: newPaid,
          status: nextStatus,
          lastModifiedDate: now,
          lastModifiedBy: useAuthStore.getState().user?.name ?? "Admin",
        })
        toast.success(`${target.method} credit of ${cur}${target.amount.toLocaleString(undefined, { minimumFractionDigits: dec })} cancelled`)
        setCancelPaymentId(null)
      }}
    />
    {(() => {
      const bodyLines = [
        `Dear ${inv.contactName},`,
        ``,
        `${typeLabel} arrived from ${companyName},`,
        ``,
        `• Document Type : ${typeLabel}`,
        `• Document No.  : ${inv.invoiceNo}`,
        `• Issue Date    : ${inv.issueDate}`,
        `• Amount        : ${cur}${inv.total.toLocaleString(undefined, { minimumFractionDigits: dec })}`,
        ``,
        `Please review the attached document.`,
      ].join("\n")
      return (
        <SendEmailDialog
          open={showEmail}
          onOpenChange={setShowEmail}
          documentType={typeLabel}
          documentNo={inv.invoiceNo}
          contactId={inv.contactId}
          recipientName={inv.contactName}
          defaultSubject={`Issued ${typeLabel} ${inv.invoiceNo} to ${inv.contactName}.`}
          defaultBody={bodyLines}
          previewContent={<InvoicePreviewBody invoice={inv} />}
          onSend={() => toast.success("Invoice sent successfully")}
        />
      )
    })()}
    </>
  )
}
