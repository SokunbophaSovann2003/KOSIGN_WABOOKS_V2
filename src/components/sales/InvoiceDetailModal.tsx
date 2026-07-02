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
import { CancelPaymentDialog } from "@/components/shared/CancelPaymentDialog"
import { InvoicePreviewBody } from "@/components/sales/InvoicePreviewBody"
import { SendEmailDialog } from "@/components/shared/SendEmailDialog"
import { ExchangeRatePill } from "@/components/shared/ExchangeRatePill"
import { CreditConfirmationModal, type CreditMethod } from "@/components/sales/CreditConfirmationModal"
import { SearchBankTxnByDateModal } from "@/components/sales/SearchBankTxnByDateModal"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Invoice, InvoicePayment } from "@/lib/mockData/invoices.mock"
import { mockCheques, saveCheques, type Cheque } from "@/lib/mockData/cheques.mock"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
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
  const outstanding = Math.max(0, inv.total - (inv.paidAmount ?? 0))
  const statusColor =
    inv.status === "Paid" ? "#009688"
    : inv.status === "Open" ? "#3B82F6"
    : inv.status === "Partially Paid" ? "#F59E0B"
    : inv.status === "Overdue" ? "#EF4444"
    : "#9CA3AF"

  // Display payment dates as DD-MM-YYYY (stored as YYYY-MM-DD); leave other formats as-is.
  const formatPayDate = (d: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d)
    return m ? `${m[3]}-${m[2]}-${m[1]}` : d
  }
  const typeLabel = inv.type === "tax" ? "Tax Invoice" : "Commercial Invoice"

  const v1LabelStyle: React.CSSProperties = {
    color: "#494949",
    fontSize: "13px",
    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
    margin: 0,
  }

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
        // Keep this modal open when interacting with nested overlays (e.g. the
        // cancel-credit confirmation AlertDialog) — those clicks register as
        // "outside" and would otherwise dismiss the whole detail view.
        onPointerDownOutside={(e) => {
          if ((e.target as HTMLElement)?.closest?.('[role="alertdialog"]')) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if ((e.target as HTMLElement)?.closest?.('[role="alertdialog"]')) e.preventDefault()
        }}
        className={cn(
          "overflow-hidden flex flex-col p-0 gap-0 bg-white",
          isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-[1240px] max-h-[90vh]"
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
          {/* Title row: Invoice No. + actions */}
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              INVOICE No. {inv.invoiceNo}
            </h1>
            {/* div.btn-area — 13px Noto Serif, #494949 */}
            <div
              className="btn-area flex items-center"
              style={{
                height: "32px",
                color: "#494949",
                fontSize: "13px",
                fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                gap: "4px",
              }}
            >
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"
                style={{ width: "78px", height: "32px", color: "#494949", fontSize: "13px" }}
              >
                <Printer className="h-4 w-4 mr-1" /> Print
              </button>
              <button
                type="button"
                onClick={handlePdf}
                className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"
                style={{ width: "78px", height: "32px", color: "#494949", fontSize: "13px" }}
              >
                <FileText className="h-4 w-4 mr-1" /> PDF
              </button>
              <button
                type="button"
                onClick={handleEmail}
                className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"
                style={{ width: "78px", height: "32px", color: "#494949", fontSize: "13px" }}
              >
                <Mail className="h-4 w-4 mr-1" /> Email
              </button>
            </div>
          </div>

          {/* V1 two-column form: left = Contact + Exchange + Billing, right = div.right */}
          <div className="flex items-start">
            {/* Left column (270 wide) */}
            <div className="flex-shrink-0" style={{ width: "270px" }}>
              <div>
                <p style={v1LabelStyle}>
                  Name <span style={{ color: "#E11D48", fontSize: "16px", lineHeight: 1, verticalAlign: "middle" }}>•</span>
                </p>
                <input
                  value={inv.contactName}
                  readOnly
                  className="block rounded-md border border-gray-200 outline-none focus:outline-none"
                  style={{
                    backgroundColor: "#F5F5F5",
                    color: "#494949",
                    fontSize: "13px",
                    margin: "6px 0 0",
                    width: "270px",
                    height: "30px",
                    padding: "0 8px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                  }}
                />
              </div>
              {inv.currency === "USD" && (
                <div style={{ marginTop: "6px" }}>
                  <ExchangeRatePill
                    rate={inv.exchangeRate || 0}
                    readOnly
                    width="270px"
                    height="30px"
                    className="exchange-rate inner"
                  />
                </div>
              )}
              <div style={{ marginTop: inv.currency === "USD" ? "24px" : "60px" }}>
                <p style={v1LabelStyle}>Billing Information</p>
                <div
                  className="whitespace-pre-line rounded-md border border-gray-200 overflow-auto"
                  style={{
                    backgroundColor: "#F5F5F5",
                    color: "#575757",
                    fontSize: "13px",
                    padding: "7px",
                    margin: "6px 0 0",
                    width: "270px",
                    height: "94px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                  }}
                >
                  {inv.billingInfo}
                </div>
              </div>
            </div>

            {/* Right column: div.right — flex-1, ml 30, 13px Noto Serif, #494949 */}
            <div
              className="right flex-1 min-w-0"
              style={{
                margin: "0 0 0 30px",
                color: "#494949",
                fontSize: "13px",
                fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
              }}
            >
              {/* div.tax-infor-box */}
              <div
                className="tax-infor-box flex items-start justify-between"
                style={{
                  width: "100%",
                  margin: "7px 0 0",
                  color: "#494949",
                  fontSize: "13px",
                  fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                }}
              >
                <div className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3.5 content-start">
                  <span style={{ color: "#494949", fontWeight: 700 }}>Tax ID</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{inv.taxId || ""}</span>
                  <span style={{ color: "#494949", fontWeight: 700 }}>Representative</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{inv.representative || ""}</span>
                  <span style={{ color: "#494949", fontWeight: 700 }}>Currency</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{inv.currency}</span>
                </div>
                <div className="text-right">
                  {outstanding > 0 ? (
                    <>
                      <p style={{ color: "#888", fontSize: "13px", margin: 0 }}>BALANCE DUE</p>
                      <p
                        className="balance-due"
                        style={{
                          color: "#009688",
                          fontSize: "36px",
                          lineHeight: 1.2,
                          margin: "12px 0 0",
                          fontWeight: 700,
                          fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                        }}
                      >
                        {cur}{outstanding.toLocaleString(undefined, { minimumFractionDigits: dec })}
                      </p>
                    </>
                  ) : (
                    <>
                      <p style={{ color: "#888", fontSize: "13px", margin: 0 }}>Invoice Status</p>
                      <p
                        className="balance-due"
                        style={{
                          color: statusColor,
                          fontSize: "36px",
                          lineHeight: 1.2,
                          margin: "12px 0 0",
                          fontWeight: 700,
                          fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                        }}
                      >
                        {inv.status.toUpperCase()}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* div.invoice-form-box */}
              <div
                className="invoice-form-box"
                style={{
                  width: "100%",
                  margin: "31px 0 12px",
                  color: "#494949",
                  fontSize: "13px",
                  fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                }}
              >
                {/* Row 1: Invoice No. | Payment Terms | Issue Date | Due Date */}
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p style={v1LabelStyle}>Invoice No.</p>
                    <div style={{ marginTop: "6px" }}>
                      <Input value={inv.invoiceNo} readOnly className="bg-[#F5F5F5] h-[30px] text-[13px]" />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Payment Terms</p>
                    <div className="relative" style={{ marginTop: "6px" }}>
                      <Input value={inv.paymentTerms} readOnly className="bg-[#F5F5F5] pr-8 h-[30px] text-[13px]" />
                      <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Issue Date</p>
                    <div style={{ marginTop: "6px" }}>
                      <Input value={inv.issueDate} readOnly className="bg-[#F5F5F5] h-[30px] text-[13px]" />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Due Date</p>
                    <div style={{ marginTop: "6px" }}>
                      <Input value={inv.dueDate} readOnly className="bg-[#F5F5F5] h-[30px] text-[13px]" />
                    </div>
                  </div>
                </div>

                {/* Row 2: Purpose/Account | Project/Site | Description (col-span 2) */}
                <div className="grid grid-cols-4 gap-4" style={{ marginTop: "12px" }}>
                  <div>
                    <p style={v1LabelStyle}>Purpose/Account</p>
                    <div className="relative" style={{ marginTop: "6px" }}>
                      <Input value={inv.purposeAccount || ""} readOnly className="bg-[#F5F5F5] pr-8 h-[30px] text-[13px]" />
                      <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Project/Site</p>
                    <div className="relative" style={{ marginTop: "6px" }}>
                      <Input
                        value={inv.items?.[0]?.projectSite || ""}
                        readOnly
                        className="bg-[#F5F5F5] pr-8 h-[30px] text-[13px]"
                      />
                      <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                  <div className="col-span-2">
                    <p style={v1LabelStyle}>Description</p>
                    <div style={{ marginTop: "6px" }}>
                      <Input value={inv.description || ""} readOnly className="bg-[#F5F5F5] h-[30px] text-[13px]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Credit Confirmation (top) + payment receipt link(s) (below, horizontal) */}
          {((!readOnly && Math.max(0, inv.total - (inv.paidAmount ?? 0)) > 0) ||
            (inv.payments?.length ?? 0) > 0) && (
            <div className="space-y-2">
              {!readOnly && Math.max(0, inv.total - (inv.paidAmount ?? 0)) > 0 && (
                <div className="flex justify-start">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center rounded-md border bg-white hover:bg-blue-50"
                        style={{
                          height: "32px",
                          padding: "0 12px",
                          fontSize: "13px",
                          color: "#0069B9",
                          borderColor: "#0069B9",
                          fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                        }}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" /> Credit Confirmation
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-36">
                      <DropdownMenuItem onClick={() => setCreditMethod("Cash")}>Cash</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCreditMethod("Cheque")}>Cheque</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setShowTransferPicker(true)}>Transfer</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}

              {(inv.payments?.length ?? 0) > 0 && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                  {inv.payments!.map((p) => (
                    <div key={p.id} className="flex items-center gap-2 text-sm">
                      <span className="text-[#0069B9]">
                        <span className="font-semibold">
                          Received by {p.method === "Transfer" ? (p.bank || "Bank") : p.method}
                        </span>
                        {" - "}
                        {cur}{p.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}
                        {p.reference ? ` (${p.reference})` : ""}
                        {" "}
                        ({formatPayDate(p.date)})
                      </span>
                      {!readOnly && (
                        <button
                          type="button"
                          aria-label="Cancel credit"
                          onClick={() => setCancelPaymentId(p.id)}
                          className="inline-flex items-center justify-center h-[15px] w-[15px] shrink-0 rounded-full bg-gray-400 hover:bg-red-500 transition-colors"
                          style={{ color: "#fff" }}
                        >
                          <X className="h-3 w-3 block" strokeWidth={2.5} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Line items table — V1 style: 100% width, 13px Noto Serif, #494949 */}
          <div className="rounded-md border border-gray-200 overflow-hidden w-full">
            <table
              style={{
                width: "100%",
                color: "#494949",
                fontSize: "13px",
                fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                borderCollapse: "collapse",
              }}
            >
              <thead>
                <tr style={{ backgroundColor: "#EAEAEA", color: "#494949" }}>
                  <th className="text-left font-semibold px-4 py-2.5 w-[28%]">Item</th>
                  <th className="text-left font-semibold px-4 py-2.5 w-[14%]">Quantity</th>
                  <th className="text-left font-semibold px-4 py-2.5 w-[12%]">Unit Price</th>
                  <th className="text-left font-semibold px-4 py-2.5 w-[10%]">
                    <span className="inline-flex items-center gap-1">
                      Discount <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                    </span>
                  </th>
                  <th className="text-left font-semibold px-4 py-2.5 w-[12%]">Amount</th>
                  <th className="text-left font-semibold px-4 py-2.5 w-[12%]">
                    <span className="inline-flex items-center gap-1">
                      Taxation <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                    </span>
                  </th>
                  <th className="text-left font-semibold px-4 py-2.5 w-[12%]">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {inv.items.map((item) => (
                  <tr key={item.id} className="border-t border-gray-100">
                    <td className="px-3 py-2">
                      <Input value={item.item} readOnly className="bg-[#F5F5F5]" />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={item.quantity}
                          readOnly
                          className="bg-[#F5F5F5] text-right flex-1 min-w-0"
                        />
                        <Input
                          value={item.uom || ""}
                          readOnly
                          className="bg-[#F5F5F5] w-14 px-2 text-center"
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: dec })}
                        readOnly
                        className="bg-[#F5F5F5] text-right"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={
                          inv.discountMode === "amount"
                            ? `${cur}${item.discount.toLocaleString(undefined, { minimumFractionDigits: dec })}`
                            : `${item.discount.toFixed(2)}%`
                        }
                        readOnly
                        className="bg-[#F5F5F5] text-right"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={item.amount.toLocaleString(undefined, { minimumFractionDigits: dec })}
                        readOnly
                        className="bg-[#F5F5F5] text-right"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="relative">
                        <Input
                          value={item.taxation || ""}
                          readOnly
                          className="bg-[#F5F5F5] pr-7"
                        />
                        <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={item.remarks || ""}
                        readOnly
                        className="bg-[#F5F5F5]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Note + Totals */}
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-7">
              <p style={v1LabelStyle}>Note</p>
              <textarea
                value={inv.notes || ""}
                readOnly
                className="block resize-none rounded-md border border-gray-200 outline-none focus:outline-none"
                style={{
                  backgroundColor: "#F5F5F5",
                  color: "#494949",
                  fontSize: "13px",
                  margin: "6px 0 0",
                  width: "280px",
                  height: "64px",
                  padding: "7px",
                  fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                }}
              />
            </div>
            <div className="col-span-5 flex justify-end">
              {/* div.invoice-summary — 340 × auto, #F5F5F5, 13px Noto Serif, #575757, padding 15px */}
              <div
                className="invoice-summary rounded-md"
                style={{
                  width: "340px",
                  backgroundColor: "#F5F5F5",
                  color: "#575757",
                  fontSize: "13px",
                  fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                  padding: "15px",
                }}
              >
                <div className="flex justify-between items-center py-1">
                  <span>Subtotal</span>
                  <span>{cur}{inv.subtotal.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span>Tax</span>
                  <span>{cur}{inv.tax.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span>Total</span>
                  <span>{cur}{inv.total.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
                </div>
                <div className="flex justify-between items-center" style={{ marginTop: "6px" }}>
                  <span style={{ fontSize: "20px", fontWeight: 700, color: "#494949" }}>Total</span>
                  <span style={{ fontSize: "20px", fontWeight: 700, color: "#494949" }}>
                    R {totalKHR.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer — V1 btn-area style */}
        {!readOnly && (
          <div className="flex-shrink-0 px-6 py-4 border-t flex items-center justify-end gap-3">
            <div
              className="flex items-center"
              style={{
                gap: "8px",
                fontSize: "13px",
                fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
              }}
            >
              <button
                type="button"
                onClick={() => onDelete(inv.id)}
                className="inline-flex items-center justify-center rounded-md border bg-white hover:bg-red-50"
                style={{
                  width: "90px",
                  height: "32px",
                  fontSize: "13px",
                  color: "#E11D48",
                  borderColor: "#FECDD3",
                }}
              >
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </button>
              <button
                type="button"
                onClick={handleEdit}
                className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"
                style={{
                  width: "73px",
                  height: "32px",
                  color: "#55544F",
                  fontSize: "14.95px",
                  fontWeight: 700,
                  fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                  padding: 0,
                  backgroundColor: "#FFFFFF",
                }}
              >
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </button>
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
