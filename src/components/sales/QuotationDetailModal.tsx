"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Maximize2,
  Minimize2,
  Printer,
  FileText,
  Mail,
  Trash2,
  Pencil,
  X,
  Calendar as CalendarIcon,
  ChevronDown,
} from "lucide-react"

const STATUS_OPTIONS = ["Pending", "In Progress", "On Hold", "Complete"] as const
import type { Quotation } from "@/lib/mockData/quotations.mock"
import { QuotationPreview } from "@/components/sales/QuotationPreview"
import { SendEmailDialog } from "@/components/shared/SendEmailDialog"
import { ExchangeRatePill } from "@/components/shared/ExchangeRatePill"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

interface QuotationDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  quotation: Quotation
  onDelete: (id: string) => void
  onEdit?: (id: string) => void
  onConvertToInvoice?: (q: Quotation) => void
  onUpdate?: (q: Quotation) => void
}

export function QuotationDetailModal({
  open,
  onOpenChange,
  quotation,
  onDelete,
  onEdit,
  onUpdate,
}: QuotationDetailModalProps) {
  const companyName = useCompanyProfileStore((s) => s.form.nameEn)
  const [isMaximized, setIsMaximized] = useState(false)
  const [showEmail, setShowEmail] = useState(false)
  const q = quotation

  const v1LabelStyle: React.CSSProperties = {
    color: "#494949",
    fontSize: "13px",
    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
    margin: 0,
  }

  const subtotal = q.items.reduce((sum, item) => sum + item.amount, 0)
  const totalTax = q.items.reduce((sum, item) => sum + item.tax, 0)
  const total = subtotal + totalTax
  const cur = q.currency === "USD" ? "$" : "R"
  const dec = q.currency === "USD" ? 2 : 0
  const exchangeRate = 4026
  const totalKHR =
    q.currency === "USD" ? Math.round(total * exchangeRate) : Math.round(total)

  const printQuotationTemplate = () => {
    const source = document.getElementById("quotation-print-content")
    if (!source) {
      toast.error("Print content not ready, please try again")
      return
    }

    const clone = source.cloneNode(true) as HTMLElement
    clone.removeAttribute("id")
    clone.removeAttribute("aria-hidden")
    clone.removeAttribute("style")
    clone.classList.add("quotation-print-root")

    const styleNodes = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((node) => node.outerHTML)
      .join("\n")

    const oldIframe = document.getElementById("quotation-print-iframe")
    if (oldIframe) oldIframe.remove()

    const iframe = document.createElement("iframe")
    iframe.id = "quotation-print-iframe"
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
        body > .quotation-print-root {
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
        body > .quotation-print-root > div {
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
        body > .quotation-print-root > div > .mt-3 { margin-top: 2mm !important; }
        body > .quotation-print-root > div > .mt-6,
        body > .quotation-print-root > div > .mt-10 { margin-top: auto !important; padding-top: 6mm !important; }
        body > .quotation-print-root > div > .mb-4 { margin-bottom: 2mm !important; }
        body > .quotation-print-root > div > .mb-3 { margin-bottom: 2mm !important; }
        body > .quotation-print-root > div > *:last-child { margin-top: auto !important; }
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
  <title>Quotation ${q.documentNo}</title>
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

  const handlePrint = () => printQuotationTemplate()
  const handlePdf = () => {
    toast.info("Use the Print dialog → 'Save as PDF' to export")
    printQuotationTemplate()
  }
  const handleEmail = () => setShowEmail(true)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          hideClose
          className={cn(
            "overflow-hidden flex flex-col p-0 gap-0 bg-white",
            isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-[1240px] max-h-[90vh]"
          )}
        >
          {/* Title bar */}
          <DialogHeader className="flex-shrink-0 px-6 py-4 border-b">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-semibold">Quotation Details</DialogTitle>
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
            {/* Title row: Quotation No. + actions */}
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                Quotation No. {q.documentNo}
              </h1>
              {/* div.btn-area — 244 × 32, 13px Noto Serif, #494949 */}
              <div
                className="btn-area flex items-center"
                style={{
                  width: "244px",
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

            {/* V1 two-column form: left = Name + Billing, right = div.right (840 × auto, ml 30) */}
            <div className="flex items-start">
              {/* Left column (270 wide) */}
              <div className="flex-shrink-0" style={{ width: "270px" }}>
                <div>
                  <p style={v1LabelStyle}>
                    Name <span style={{ color: "#E11D48", fontSize: "16px", lineHeight: 1, verticalAlign: "middle" }}>•</span>
                  </p>
                  <input
                    value={q.name}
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
                {q.currency === "USD" && (
                  <div style={{ marginTop: "6px" }}>
                    <ExchangeRatePill
                      rate={exchangeRate}
                      readOnly
                      width="270px"
                      height="30px"
                      className="exchange-rate inner"
                    />
                  </div>
                )}
                <div style={{ marginTop: q.currency === "USD" ? "24px" : "60px" }}>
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
                    {q.billingInfo}
                  </div>
                </div>
              </div>

              {/* Right column: div.right — flex-1 (fills remaining width), ml 30, 13px Noto Serif, #494949 */}
              <div
                className="right flex-1 min-w-0"
                style={{
                  margin: "0 0 0 30px",
                  color: "#494949",
                  fontSize: "13px",
                  fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                }}
              >
                {/* div.tax-infor-box — full width, margin 7px 0 0 */}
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
                    <span style={{ color: "#494949", fontWeight: 600 }}>{q.taxId || ""}</span>
                    <span style={{ color: "#494949", fontWeight: 700 }}>Representative</span>
                    <span style={{ color: "#494949", fontWeight: 600 }}>{q.representative || ""}</span>
                    <span style={{ color: "#494949", fontWeight: 700 }}>Currency</span>
                    <span style={{ color: "#494949", fontWeight: 600 }}>{q.currency}</span>
                  </div>
                  <div className="text-right">
                    <p style={{ color: "#888", fontSize: "13px", margin: 0 }}>Amount</p>
                    <p
                      className="balance-due cGreen won"
                      style={{
                        color: "#009688",
                        fontSize: "36px",
                        lineHeight: 1.2,
                        margin: "12px 0 0",
                        fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                      }}
                    >
                      {cur}{total.toLocaleString(undefined, { minimumFractionDigits: dec })}
                    </p>
                  </div>
                </div>

                {/* div.invoice-form-box — full width, 23px top / 30px bottom margin */}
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
                  {/* Top row: Issue | Due | Status | (empty) */}
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <p style={v1LabelStyle}>Issue Date</p>
                      <div className="relative" style={{ marginTop: "6px" }}>
                        <Input value={q.issueDate} readOnly className="bg-[#F5F5F5] pr-8 h-[30px] text-[13px]" />
                        <CalendarIcon className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <p style={v1LabelStyle}>Due Date</p>
                      <div className="relative" style={{ marginTop: "6px" }}>
                        <Input value={q.dueDate} readOnly className="bg-[#F5F5F5] pr-8 h-[30px] text-[13px]" />
                        <CalendarIcon className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <p style={v1LabelStyle}>Status</p>
                      <div style={{ marginTop: "6px" }}>
                        {onUpdate ? (
                          <Select
                            value={q.status}
                            onValueChange={(value) => {
                              onUpdate({ ...q, status: value as Quotation["status"] })
                              toast.success(`Status updated to ${value}`)
                            }}
                          >
                            <SelectTrigger className="bg-[#F5F5F5] h-[30px] text-[13px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {STATUS_OPTIONS.map((s) => (
                                <SelectItem key={s} value={s} className="text-sm">{s}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <div className="relative">
                            <Input value={q.status} readOnly className="bg-[#F5F5F5] pr-8 h-[30px] text-[13px]" />
                            <ChevronDown className="h-4 w-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        )}
                      </div>
                    </div>
                    <div />
                  </div>

                  {/* Bottom row: Description (col-span 2) | (empty) */}
                  <div className="grid grid-cols-4 gap-4" style={{ marginTop: "12px" }}>
                    <div className="col-span-2">
                      <p style={v1LabelStyle}>Description</p>
                      <div style={{ marginTop: "6px" }}>
                        <Input
                          value={q.description || ""}
                          readOnly
                          className="bg-[#F5F5F5] h-[30px] text-[13px]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Line items table — 100% width, 13px Noto Serif, #494949 */}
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
                    <th className="text-left font-semibold px-4 py-2.5 w-[22%]">Item</th>
                    <th className="text-left font-semibold px-4 py-2.5 w-[14%]">Specification</th>
                    <th className="text-left font-semibold px-4 py-2.5 w-[10%]">Quantity</th>
                    <th className="text-left font-semibold px-4 py-2.5 w-[12%]">Unit Price</th>
                    <th className="text-left font-semibold px-4 py-2.5 w-[10%]">
                      <span className="inline-flex items-center gap-1">
                        Discount <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                      </span>
                    </th>
                    <th className="text-left font-semibold px-4 py-2.5 w-[12%]">Amount</th>
                    <th className="text-left font-semibold px-4 py-2.5 w-[8%]">Tax</th>
                    <th className="text-left font-semibold px-4 py-2.5 w-[12%]">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {q.items.map((item) => (
                    <tr key={item.id} className="border-t border-gray-100">
                      <td className="px-3 py-2">
                        <Input value={item.item} readOnly className="bg-[#F5F5F5]" />
                      </td>
                      <td className="px-3 py-2">
                        <Input value={item.specification || ""} readOnly className="bg-[#F5F5F5]" />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.quantity}
                          readOnly
                          className="bg-[#F5F5F5] text-right"
                        />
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
                            q.discountMode === "amount"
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
                        <Input
                          value={item.tax.toLocaleString(undefined, { minimumFractionDigits: dec })}
                          readOnly
                          className="bg-[#F5F5F5] text-right"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input value={item.remarks || ""} readOnly className="bg-[#F5F5F5]" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Attachments */}
            {q.attachments && q.attachments.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {q.attachments.map((file) => (
                  <a
                    key={file}
                    href="#"
                    className="text-sm text-[#0069B9] underline hover:text-[#0057A0]"
                    onClick={(e) => e.preventDefault()}
                  >
                    {file}
                  </a>
                ))}
              </div>
            )}

            {/* Notes + Totals */}
            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-7">
                <p style={v1LabelStyle}>Notes</p>
                <textarea
                  value={q.notes || ""}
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
                {/* div.invoice-summary.disabled — 340 × auto, #F5F5F5, 13px Noto Serif, #575757, padding 15px */}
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
                    <span>{cur}{subtotal.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span>Tax</span>
                    <span>{cur}{totalTax.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span>Total</span>
                    <span>{cur}{total.toLocaleString(undefined, { minimumFractionDigits: dec })}</span>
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
          <div className="flex-shrink-0 px-6 py-4 border-t flex items-center justify-end">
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
                onClick={() => onDelete(q.id)}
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
              <a
                id="edit"
                href="#"
                onClick={(e) => { e.preventDefault(); onEdit?.(q.id); onOpenChange(false) }}
                className="btn-st common edit showOnview inline-flex items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 no-underline"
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
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {(() => {
        const bodyLines = [
          `Dear ${q.name},`,
          ``,
          `Quotation arrived from ${companyName},`,
          ``,
          `• Document Type : Quotation`,
          `• Document No.  : ${q.documentNo}`,
          `• Issue Date    : ${q.issueDate}`,
          `• Amount        : ${cur}${total.toLocaleString(undefined, { minimumFractionDigits: dec })}`,
          ``,
          `Please review the attached document.`,
        ].join("\n")
        return (
          <SendEmailDialog
            open={showEmail}
            onOpenChange={setShowEmail}
            documentType="Quotation"
            documentNo={q.documentNo}
            contactId={q.contactId}
            recipientName={q.name}
            defaultSubject={`Issued Quotation ${q.documentNo} to ${q.name}.`}
            defaultBody={bodyLines}
            previewContent={<QuotationPreview quotation={q} />}
            onSend={() => toast.success("Quotation sent successfully")}
          />
        )
      })()}

      {/* Hidden print container */}
      <div
        id="quotation-print-content"
        style={{ position: "fixed", left: "-99999px", top: 0, width: "210mm" }}
        aria-hidden="true"
      >
        <QuotationPreview quotation={q} />
      </div>
    </>
  )
}
