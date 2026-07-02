"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Maximize2, Minimize2, Plus, Trash2, ChevronDown, Paperclip, X } from "lucide-react"
import { SplitButton } from "@/components/shared/SplitButton"
import { AttachmentField } from "@/components/shared/AttachmentField"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { generateQuotationNo } from "@/lib/utils/docNumber"
import { listContactsSync } from "@/lib/api/contacts"
import type { Item } from "@/lib/mockData/items.mock"
import type { DiscountMode, Quotation, QuotationItem } from "@/lib/mockData/quotations.mock"
import { ItemCombobox } from "@/components/shared/ItemCombobox"
import { ContactCombobox } from "@/components/shared/ContactCombobox"
import { ExchangeRatePill } from "@/components/shared/ExchangeRatePill"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { usePaymentTermsDates } from "@/hooks/usePaymentTermsDates"
import { useAuthStore } from "@/stores/authStore"

interface NewQuotationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (quotation: Quotation) => void
  editTarget?: Quotation | null
  initialContactId?: string
  mode?: "create" | "edit" | "copy"
}

const emptyItem: QuotationItem = {
  id: "",
  item: "",
  specification: "",
  quantity: 1,
  uom: "",
  unitPrice: 0,
  discount: 0,
  amount: 0,
  tax: 0,
  remarks: "",
}

export function NewQuotationModal({ open, onOpenChange, onSave, editTarget, initialContactId, mode }: NewQuotationModalProps) {
  const effectiveMode: "create" | "edit" | "copy" = mode ?? (editTarget ? "edit" : "create")
  const [isMaximized, setIsMaximized] = useState(false)
  const [attachedFiles, setAttachedFiles] = useState<File[]>([])
  const [existingAttachments, setExistingAttachments] = useState<string[]>([])
  const [contactId, setContactId] = useState("")
  const [taxId, setTaxId] = useState("")
  const [representative, setRepresentative] = useState("")
  const [currency, setCurrency] = useState<"USD" | "KHR">("KHR")
  const [billingInfo, setBillingInfo] = useState("")
  const [documentNo, setDocumentNo] = useState(generateQuotationNo())
  const {
    paymentTerms,
    issueDate,
    dueDate,
    setPaymentTerms,
    setIssueDate,
    setDueDate,
    resetAll: resetPaymentTermsDates,
  } = usePaymentTermsDates({
    initialPaymentTerms: "net_30",
    initialIssueDate: new Date().toISOString().split("T")[0],
  })
  const [status, setStatus] = useState<"Pending" | "In Progress" | "On Hold" | "Complete">("Pending")
  const [description, setDescription] = useState("")
  const [notes, setNotes] = useState("Payment Method: Bank Transfer\nBank: ACLEDA Bank")
  const [exchangeRate, setExchangeRate] = useState(4026)
  const [items, setItems] = useState<QuotationItem[]>([{ ...emptyItem, id: "1" }])
  const [discountMode, setDiscountMode] = useState<DiscountMode>("rate")

  function computeAmount(qty: number, price: number, disc: number, mode: DiscountMode): number {
    const gross = qty * price
    if (mode === "amount") return Math.max(0, gross - disc)
    return gross * (1 - disc / 100)
  }

  useEffect(() => {
    if (!open) return
    if (editTarget) {
      setContactId(editTarget.contactId)
      setTaxId(editTarget.taxId)
      setRepresentative(editTarget.representative)
      setCurrency(editTarget.currency)
      setBillingInfo(editTarget.billingInfo)
      setDocumentNo(editTarget.documentNo)
      resetPaymentTermsDates({
        paymentTerms: editTarget.paymentTerms ?? "net_30",
        issueDate: editTarget.issueDate,
        dueDate: editTarget.dueDate,
      })
      setStatus(editTarget.status)
      setDescription(editTarget.description)
      setNotes(editTarget.notes)
      setItems(editTarget.items.length > 0 ? editTarget.items : [{ ...emptyItem, id: "1" }])
      setDiscountMode(editTarget.discountMode ?? "rate")
      setExchangeRate(4026)
      setAttachedFiles([])
      setExistingAttachments(editTarget?.attachments ?? [])
    } else {
      setContactId("")
      setTaxId("")
      setRepresentative("")
      setCurrency("KHR")
      setBillingInfo("")
      setDocumentNo(generateQuotationNo())
      resetPaymentTermsDates({
        paymentTerms: "net_30",
        issueDate: new Date().toISOString().split("T")[0],
        dueDate: "",
      })
      setStatus("Pending")
      setDescription("")
      setNotes("Payment Method: Bank Transfer\nBank: ACLEDA Bank")
      setItems([{ ...emptyItem, id: "1" }])
      setDiscountMode("rate")
      setExchangeRate(4026)
      setAttachedFiles([])
      setExistingAttachments([])
    }
  }, [editTarget, open])

  useEffect(() => {
    if (open && !editTarget && initialContactId) {
      const contact = listContactsSync({ includeDeleted: true }).find((c) => c.id === initialContactId)
      if (!contact) return
      setContactId(initialContactId)
      setTaxId(contact.taxId ?? "")
      setRepresentative(contact.representative?.nameEn ?? "")
      setCurrency(contact.currency)
      setBillingInfo(
        `${contact.companyNameEn}\n${contact.address.line1}\n${contact.address.city}, ${contact.address.country}`
      )
    }
  }, [open, editTarget, initialContactId])

  const contactName = listContactsSync({ includeDeleted: true }).find((c) => c.id === contactId)?.displayName || editTarget?.name || ""

  function handleContactSelect(cId: string) {
    setContactId(cId)
    const contact = listContactsSync({ includeDeleted: true }).find((c) => c.id === cId)
    if (!contact) return
    setTaxId(contact.taxId ?? "")
    setRepresentative(contact.representative?.nameEn ?? "")
    setCurrency(contact.currency)
    setBillingInfo(
      `${contact.companyNameEn}\n${contact.address.line1}\n${contact.address.city}, ${contact.address.country}`
    )
  }

  function updateItem(index: number, field: keyof QuotationItem, value: string | number) {
    setItems((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      if (field !== "amount") {
        const qty = Number(updated[index].quantity) || 0
        const price = Number(updated[index].unitPrice) || 0
        const disc = Number(updated[index].discount) || 0
        updated[index].amount = computeAmount(qty, price, disc, discountMode)
      }
      return updated
    })
  }

  function applyItem(index: number, src: Item) {
    setItems((prev) => {
      const updated = [...prev]
      const row = { ...updated[index] }
      row.item = src.name
      row.specification = src.specification
      row.uom = src.uom
      row.unitPrice = src.unitPrice
      row.remarks = src.description
      const qty = Number(row.quantity) || 0
      const disc = Number(row.discount) || 0
      row.amount = computeAmount(qty, row.unitPrice, disc, discountMode)
      updated[index] = row
      return updated
    })
  }

  function changeDiscountMode(mode: DiscountMode) {
    setDiscountMode(mode)
    setItems((prev) => prev.map((row) => {
      const qty = Number(row.quantity) || 0
      const price = Number(row.unitPrice) || 0
      const disc = Number(row.discount) || 0
      return { ...row, amount: computeAmount(qty, price, disc, mode) }
    }))
  }

  function addItem() {
    setItems((prev) => [...prev, { ...emptyItem, id: String(prev.length + 1) }])
  }

  function removeItem(index: number) {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0)
  const totalTax = items.reduce((sum, item) => sum + item.tax, 0)
  const total = subtotal + totalTax
  const cur = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const totalKHR = currency === "USD" ? Math.round(total * exchangeRate) : Math.round(total)

  const v1LabelStyle: React.CSSProperties = {
    color: "#494949",
    fontSize: "13px",
    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
    margin: 0,
  }

  function resetToBlankCreate() {
    setContactId("")
    setTaxId("")
    setRepresentative("")
    setCurrency("USD")
    setBillingInfo("")
    setDocumentNo(generateQuotationNo())
    resetPaymentTermsDates({
      paymentTerms: "net_30",
      issueDate: new Date().toISOString().split("T")[0],
      dueDate: "",
    })
    setStatus("Pending")
    setDescription("")
    setNotes("Payment Method: Bank Transfer\nBank: ACLEDA Bank")
    setItems([{ ...emptyItem, id: "1" }])
    setDiscountMode("rate")
    setExchangeRate(4026)
    setAttachedFiles([])
    setExistingAttachments([])
  }

  function handleSave(keepOpen = false) {
    if (!contactId) {
      toast.error("Please select a contact")
      return
    }
    const id = editTarget?.id ?? String(Date.now())
    const quotation: Quotation = {
      id,
      date: editTarget?.date ?? new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, "-"),
      name: contactName,
      currency,
      amount: total,
      amountKHR: currency === "KHR" ? total : Math.round(total * exchangeRate),
      status,
      description,
      documentNo,
      author: editTarget?.author ?? (useAuthStore.getState().user?.name ?? "Admin"),
      lastModifiedDate: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, "-"),
      lastModifiedBy: useAuthStore.getState().user?.name ?? "Admin",
      contactId,
      taxId,
      representative,
      billingInfo,
      paymentTerms,
      issueDate,
      dueDate,
      notes,
      items,
      discountMode,
      attachments: [...existingAttachments, ...attachedFiles.map((f) => f.name)],
    }
    onSave(quotation)
    toast.success(effectiveMode === "edit" ? "Quotation updated successfully" : "Quotation saved successfully")
    if (keepOpen) {
      resetToBlankCreate()
    } else {
      onOpenChange(false)
    }
  }

  const titleLabel = effectiveMode === "edit" ? "Edit Quotation" : effectiveMode === "copy" ? "Copy Quotation" : "New Quotation"
  const whiteInputBg: React.CSSProperties = {
    backgroundColor: "#FFFFFF",
    color: "#494949",
    fontSize: "13px",
    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
  }

  return (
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
            <DialogTitle className="text-base font-semibold">{titleLabel}</DialogTitle>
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
          {/* V1 two-column form: left = Contact + Billing, right = div.right */}
          <div className="flex items-start">
            {/* Left column (270 wide) */}
            <div className="flex-shrink-0" style={{ width: "270px" }}>
              <div>
                <p style={v1LabelStyle}>
                  Name <span style={{ color: "#E11D48", fontSize: "16px", lineHeight: 1, verticalAlign: "middle" }}>•</span>
                </p>
                <div style={{ marginTop: "6px", width: "270px" }}>
                  <ContactCombobox value={contactId} onSelect={(c) => handleContactSelect(c.id)} excludeDeleted={false} triggerClassName="h-[30px] text-[13px]" fallbackLabel={editTarget?.name} />
                </div>
                {contactId && currency === "USD" && (
                  <div style={{ marginTop: "6px" }}>
                    <ExchangeRatePill
                      rate={exchangeRate}
                      onChange={setExchangeRate}
                      width="270px"
                      className="exchange-rate inner"
                    />
                  </div>
                )}
              </div>
              <div style={{ marginTop: contactId && currency === "USD" ? "24px" : "60px" }}>
                <p style={v1LabelStyle}>Billing Information</p>
                <textarea
                  value={billingInfo}
                  onChange={(e) => setBillingInfo(e.target.value)}
                  className="block whitespace-pre-line rounded-md border border-gray-200 outline-none focus:outline-none resize-none"
                  style={{
                    ...whiteInputBg,
                    padding: "7px",
                    margin: "6px 0 0",
                    width: "270px",
                    height: "94px",
                    color: "#575757",
                  }}
                />
              </div>
            </div>

            {/* Right column: div.right — fills remaining, ml 30 */}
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
                  <span style={{ color: "#494949", fontWeight: 600 }}>{taxId || ""}</span>
                  <span style={{ color: "#494949", fontWeight: 700 }}>Representative</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{representative || ""}</span>
                  <span style={{ color: "#494949", fontWeight: 700 }}>Currency</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{currency || ""}</span>
                </div>
                <div className="text-right">
                  <p style={{ color: "#888", fontSize: "13px", margin: 0 }}>Amount</p>
                  <p
                    className="balance-due"
                    style={{
                      color: total > 0 ? "#009688" : "#9CA3AF",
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
                {/* Row 1: Quotation No. / Issue Date / Due Date / Status */}
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p style={v1LabelStyle}>
                      Quotation No. <span style={{ color: "#E11D48" }}>*</span>
                    </p>
                    <div style={{ marginTop: "6px" }}>
                      <Input
                        value={documentNo}
                        onChange={(e) => setDocumentNo(e.target.value)}
                        className="h-[30px] text-[13px] bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>
                      Issue Date <span style={{ color: "#E11D48" }}>*</span>
                    </p>
                    <div className="relative" style={{ marginTop: "6px" }}>
                      <DatePicker
                        value={issueDate}
                        onChange={setIssueDate}
                        className="h-[30px] text-[13px] bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Due Date</p>
                    <div className="relative" style={{ marginTop: "6px" }}>
                      <DatePicker
                        value={dueDate}
                        onChange={setDueDate}
                        min={issueDate || undefined}
                        className="h-[30px] text-[13px] bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Status</p>
                    <div style={{ marginTop: "6px" }}>
                      <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
                        <SelectTrigger className="bg-white h-[30px] text-[13px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pending">Pending</SelectItem>
                          <SelectItem value="In Progress">In Progress</SelectItem>
                          <SelectItem value="On Hold">On Hold</SelectItem>
                          <SelectItem value="Complete">Complete</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Row 2: Description (col-span 2) */}
                <div className="grid grid-cols-4 gap-4" style={{ marginTop: "12px" }}>
                  <div className="col-span-2">
                    <p style={v1LabelStyle}>Description</p>
                    <div style={{ marginTop: "6px" }}>
                      <Input
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Enter a description..."
                        className="h-[30px] text-[13px] bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Line items table */}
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
                  <th className="text-left font-semibold px-3 py-2.5 w-[20%]">Item</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[12%]">Specification</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[8%]">Quantity</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[7%]">UOM</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[10%]">Unit Price</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[10%]">
                    <DropdownMenu>
                      <DropdownMenuTrigger className="inline-flex items-center gap-1 hover:text-gray-900 focus:outline-none">
                        Discount
                        <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        <DropdownMenuItem
                          onClick={() => changeDiscountMode("amount")}
                          className={cn(discountMode === "amount" && "text-blue-600 font-semibold")}
                        >
                          Discount Amount
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => changeDiscountMode("rate")}
                          className={cn(discountMode === "rate" && "text-blue-600 font-semibold")}
                        >
                          Discount Rate
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[10%]">Amount</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[8%]">Tax</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[10%]">Remarks</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[5%]"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={item.id} className="border-t border-gray-100">
                    <td className="px-2 py-2">
                      <ItemCombobox value={item.item} onSelect={(src) => applyItem(idx, src)} onTextChange={(v) => updateItem(idx, "item", v)} />
                    </td>
                    <td className="px-2 py-2">
                      <Input value={item.specification} onChange={(e) => updateItem(idx, "specification", e.target.value)} className="h-[30px] text-[13px] bg-white" />
                    </td>
                    <td className="px-2 py-2">
                      <Input type="number" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", Number(e.target.value))} className="h-[30px] text-[13px] bg-white text-right" min={0} />
                    </td>
                    <td className="px-2 py-2">
                      <Input value={item.uom} onChange={(e) => updateItem(idx, "uom", e.target.value)} className="h-[30px] text-[13px] bg-white text-center" />
                    </td>
                    <td className="px-2 py-2">
                      <Input type="number" value={item.unitPrice} onChange={(e) => updateItem(idx, "unitPrice", Number(e.target.value))} className="h-[30px] text-[13px] bg-white text-right" min={0} step="0.01" />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        type="number"
                        value={item.discount}
                        onChange={(e) => updateItem(idx, "discount", Number(e.target.value))}
                        className="h-[30px] text-[13px] bg-white text-right"
                        min={0}
                        max={discountMode === "rate" ? 100 : undefined}
                        step={discountMode === "amount" ? "0.01" : "1"}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        type="number"
                        value={item.amount}
                        onChange={(e) => updateItem(idx, "amount", Number(e.target.value))}
                        className="h-[30px] text-[13px] bg-white text-right"
                        min={0}
                        step="0.01"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input type="number" value={item.tax} onChange={(e) => updateItem(idx, "tax", Number(e.target.value))} className="h-[30px] text-[13px] bg-white text-right" min={0} step="0.01" />
                    </td>
                    <td className="px-2 py-2">
                      <Input value={item.remarks} onChange={(e) => updateItem(idx, "remarks", e.target.value)} className="h-[30px] text-[13px] bg-white" />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <div className="flex justify-center">
                        {idx === items.length - 1 ? (
                          <Button
                            size="icon"
                            className="h-5 w-5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full shadow-xs p-0 [&_svg]:size-3"
                            onClick={addItem}
                            aria-label="Add row"
                          >
                            <Plus className="text-white" strokeWidth={3} />
                          </Button>
                        ) : (
                          <Button variant="ghost" size="icon" className="h-[30px] w-7 text-red-500" onClick={() => removeItem(idx)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Attach */}
          <div className="space-y-2">
            {existingAttachments.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {existingAttachments.map((name, idx) => (
                  <span key={`existing-${idx}`} className="inline-flex items-center gap-1 text-[#0069B9] text-[13px]">
                    <Paperclip className="h-3.5 w-3.5" />
                    <span className="truncate max-w-[220px]">{name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setExistingAttachments((prev) => prev.filter((_, i) => i !== idx))
                        toast.success("File removed")
                      }}
                      className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-blue-500 text-white hover:bg-blue-600"
                      aria-label={`Remove ${name}`}
                    >
                      <X className="h-3 w-3" strokeWidth={3} />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <AttachmentField files={attachedFiles} onChange={setAttachedFiles} />
          </div>

          {/* Notes + Totals */}
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-7">
              <p style={v1LabelStyle}>Notes</p>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="block resize-none rounded-md border border-gray-200 outline-none focus:outline-none"
                style={{
                  ...whiteInputBg,
                  margin: "6px 0 0",
                  width: "280px",
                  height: "64px",
                  padding: "7px",
                }}
              />
            </div>
            <div className="col-span-5 flex justify-end">
              {/* div.invoice-summary — same as detail but slightly lighter background since this is edit */}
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

        {/* Footer */}
        <div className="flex-shrink-0 px-6 py-4 border-t flex items-center justify-end gap-2">
          <Button
            variant="outline"
            className="h-[30px] text-[13px]"
            style={{ fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif' }}
            onClick={() => onOpenChange(false)}
          >
            {effectiveMode === "edit" ? "Cancel" : "Close"}
          </Button>
          {effectiveMode === "edit" ? (
            <Button
              className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0] text-[13px] !text-white hover:!text-white"
              style={{ fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif' }}
              onClick={() => handleSave(false)}
            >
              Save
            </Button>
          ) : (
            <SplitButton
              options={[
                { label: "Save", onClick: () => handleSave(false) },
                { label: "Save & New", onClick: () => handleSave(true) },
              ]}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
