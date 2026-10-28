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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ExchangeRatePill } from "@/components/shared/ExchangeRatePill"
import { Maximize2, Minimize2, Plus, Trash2, X } from "lucide-react"
import { SplitButton } from "@/components/shared/SplitButton"
import { AttachmentField } from "@/components/shared/AttachmentField"
import { generateBillNo } from "@/lib/utils/docNumber"
import { listContactsSync } from "@/lib/api/contacts"
import type { Item } from "@/lib/mockData/items.mock"
import type { Bill, BillItem, BillPayment } from "@/lib/mockData/bills.mock"
import { mockProjects } from "@/lib/mockData/projects.mock"
import { ItemCombobox } from "@/components/shared/ItemCombobox"
import { ContactCombobox } from "@/components/shared/ContactCombobox"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useAuthStore } from "@/stores/authStore"
import { PAYMENT_TERM_OPTIONS } from "@/lib/utils/paymentTerms"
import { usePaymentTermsDates } from "@/hooks/usePaymentTermsDates"

interface NewBillModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (bill: Bill) => void
  editTarget?: Bill | null
  initialContactId?: string
  mode?: "create" | "edit" | "copy"
}

const emptyItem: BillItem = {
  id: "",
  item: "",
  specification: "",
  quantity: 1,
  uom: "",
  unitPrice: 0,
  amount: 0,
  taxation: "VAT 0%",
  taxAmount: 0,
  remarks: "",
}

function toIso(d: string): string {
  const m = d.match(/^(\d{2})-(\d{2})-(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : d
}

function getTaxRate(taxation: string): number {
  if (taxation === "VAT 10%") return 0.1
  return 0
}

export function NewBillModal({ open, onOpenChange, onSave, editTarget, initialContactId, mode }: NewBillModalProps) {
  const effectiveMode: "create" | "edit" | "copy" = mode ?? (editTarget ? "edit" : "create")
  const debitPurposes = useActivePurposesByDirection("debit")
  const [isMaximized, setIsMaximized] = useState(false)
  const [attachedFiles, setAttachedFiles] = useState<File[]>([])
  const [contactId, setContactId] = useState("")
  const [taxId, setTaxId] = useState("")
  const [representative, setRepresentative] = useState("")
  const [currency, setCurrency] = useState<"USD" | "KHR">("USD")
  const [issuerInfo, setIssuerInfo] = useState("")
  const [billNo, setBillNo] = useState(generateBillNo())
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
  const [purposeAccount, setPurposeAccount] = useState("")
  const [projectSite, setProjectSite] = useState("")
  const [description, setDescription] = useState("")
  const [notes, setNotes] = useState("")
  const [exchangeRate, setExchangeRate] = useState(4026)
  const [items, setItems] = useState<BillItem[]>([{ ...emptyItem, id: "1" }])
  const [payments, setPayments] = useState<BillPayment[]>([])

  useEffect(() => {
    if (!open) return
    setPayments(effectiveMode === "edit" ? (editTarget?.payments ?? []) : [])
    if (editTarget) {
      setContactId(editTarget.contactId)
      setTaxId(editTarget.taxId)
      setRepresentative(editTarget.representative)
      setCurrency(editTarget.currency)
      setIssuerInfo(editTarget.issuerInfo)
      setBillNo(effectiveMode === "edit" ? editTarget.billNo : generateBillNo())
      resetPaymentTermsDates({
        paymentTerms: editTarget.paymentTerms,
        issueDate: effectiveMode === "edit" ? toIso(editTarget.issueDate) : new Date().toISOString().split("T")[0],
        dueDate: effectiveMode === "edit" ? toIso(editTarget.dueDate) : "",
      })
      setPurposeAccount(editTarget.purposeAccount)
      setProjectSite(editTarget.projectSite)
      setDescription(editTarget.description)
      setNotes(editTarget.notes)
      setItems(editTarget.items.length > 0 ? editTarget.items : [{ ...emptyItem, id: "1" }])
      setExchangeRate(editTarget.exchangeRate || 4026)
      setAttachedFiles([])
    } else {
      setContactId("")
      setTaxId("")
      setRepresentative("")
      setCurrency("USD")
      setIssuerInfo("")
      setBillNo(generateBillNo())
      resetPaymentTermsDates({
        paymentTerms: "net_30",
        issueDate: new Date().toISOString().split("T")[0],
        dueDate: "",
      })
      setPurposeAccount("")
      setProjectSite("")
      setDescription("")
      setNotes("")
      setItems([{ ...emptyItem, id: "1" }])
      setExchangeRate(4026)
      setAttachedFiles([])
    }
  }, [editTarget, open])

  useEffect(() => {
    if (open && !editTarget && initialContactId) {
      const contact = listContactsSync({ includeDeleted: true }).find(c => c.id === initialContactId)
      if (!contact) return
      setContactId(initialContactId)
      setTaxId(contact.taxId ?? "")
      setRepresentative(contact.representative?.nameEn ?? "")
      setCurrency(contact.currency)
      setIssuerInfo(`${contact.companyNameEn}\n${contact.address.line1}\n${contact.address.city}, ${contact.address.country}`)
    }
  }, [open, editTarget, initialContactId])

  const contactName = listContactsSync({ includeDeleted: true }).find(c => c.id === contactId)?.displayName || editTarget?.name || ""

  function handleContactSelect(cId: string) {
    setContactId(cId)
    const contact = listContactsSync({ includeDeleted: true }).find(c => c.id === cId)
    if (!contact) return
    setTaxId(contact.taxId ?? "")
    setRepresentative(contact.representative?.nameEn ?? "")
    setCurrency(contact.currency)
    setIssuerInfo(`${contact.companyNameEn}\n${contact.address.line1}\n${contact.address.city}, ${contact.address.country}`)
  }

  function updateItem(index: number, field: keyof BillItem, value: string | number) {
    setItems(prev => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      if (field !== "amount") {
        const qty = Number(updated[index].quantity) || 0
        const price = Number(updated[index].unitPrice) || 0
        updated[index].amount = qty * price
      }
      updated[index].taxAmount = updated[index].amount * getTaxRate(updated[index].taxation)
      return updated
    })
  }

  function applyItem(index: number, src: Item) {
    setItems(prev => {
      const updated = [...prev]
      const row = { ...updated[index] }
      row.item = src.name
      row.specification = src.specification
      row.uom = src.uom
      row.unitPrice = src.purchaseCost ?? src.unitPrice
      row.remarks = src.description
      if (src.taxation) row.taxation = src.taxation
      const qty = Number(row.quantity) || 0
      row.amount = qty * row.unitPrice
      row.taxAmount = row.amount * getTaxRate(row.taxation)
      updated[index] = row
      return updated
    })
  }

  function addItem() {
    setItems(prev => [...prev, { ...emptyItem, id: String(prev.length + 1) }])
  }

  function removeItem(index: number) {
    if (items.length <= 1) return
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0)
  const totalTax = items.reduce((sum, item) => sum + item.taxAmount, 0)
  const total = subtotal + totalTax
  const cur = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const paidAmount = payments.reduce((sum, p) => sum + p.amount, 0)
  const totalKHR = currency === "USD" ? Math.round(total * exchangeRate) : Math.round(total)

  const v1LabelStyle: React.CSSProperties = {
    color: "#494949",
    fontSize: "13px",
    fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
    margin: 0,
  }

  const whiteInputBg: React.CSSProperties = {
    backgroundColor: "#FFFFFF",
    color: "#494949",
    fontSize: "13px",
    fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
  }

  function resetToBlankCreate() {
    setContactId("")
    setTaxId("")
    setRepresentative("")
    setCurrency("USD")
    setIssuerInfo("")
    setBillNo(generateBillNo())
    resetPaymentTermsDates({
      paymentTerms: "net_30",
      issueDate: new Date().toISOString().split("T")[0],
      dueDate: "",
    })
    setPurposeAccount("")
    setProjectSite("")
    setDescription("")
    setNotes("")
    setItems([{ ...emptyItem, id: "1" }])
    setExchangeRate(4026)
    setAttachedFiles([])
    setPayments([])
  }

  function handleSave(keepOpen = false) {
    if (!contactId) {
      toast.error("Please select a contact")
      return
    }
    if (total <= 0) {
      toast.error("Amount cannot be 0")
      return
    }
    const now = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
    const id = effectiveMode === "edit" && editTarget?.id ? editTarget.id : String(Date.now())
    const isFullyPaid = paidAmount + 0.001 >= total && total > 0
    const baseStatus = effectiveMode === "edit" ? editTarget?.status : undefined
    const status: Bill["status"] = baseStatus
      ? (isFullyPaid ? "Paid" : baseStatus)
      : (isFullyPaid ? "Paid" : "Open")
    const bill: Bill = {
      id,
      billNo,
      date: effectiveMode === "edit" && editTarget?.date ? editTarget.date : now,
      name: contactName,
      contactId,
      taxId,
      representative,
      currency,
      exchangeRate,
      issuerInfo,
      paymentTerms,
      issueDate,
      dueDate,
      purposeAccount,
      projectSite,
      description,
      items,
      notes,
      subtotal,
      tax: totalTax,
      total,
      totalKHR: currency === "KHR" ? total : Math.round(total * exchangeRate),
      vat: totalTax,
      status,
      user: effectiveMode === "edit" ? (editTarget?.user ?? "Admin") : (useAuthStore.getState().user?.name ?? "Admin"),
      approvalRef: effectiveMode === "edit" ? (editTarget?.approvalRef ?? "") : "",
      paidAmount,
      payments,
      lastModifiedDate: now,
      lastModifiedBy: useAuthStore.getState().user?.name ?? "Admin",
    }
    onSave(bill)
    toast.success(effectiveMode === "edit" ? "Bill updated" : "Bill saved")
    if (keepOpen) {
      resetToBlankCreate()
    } else {
      onOpenChange(false)
    }
  }

  const titleLabel = effectiveMode === "edit" ? "Edit Bill" : effectiveMode === "copy" ? "Copy Bill" : "New Bill"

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
          {/* V1 two-column form */}
          <div className="flex items-start">
            {/* Left column (270 wide) */}
            <div className="flex-shrink-0" style={{ width: "270px" }}>
              <div>
                <p style={v1LabelStyle}>
                  Name <span style={{ color: "#E11D48", fontSize: "16px", lineHeight: 1, verticalAlign: "middle" }}>•</span>
                </p>
                <div style={{ marginTop: "6px", width: "270px" }}>
                  <ContactCombobox value={contactId} onSelect={(c) => handleContactSelect(c.id)} excludeDeleted={false} triggerClassName="h-[30px] text-[13px]" />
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
              <div style={{ marginTop: contactId && currency === "USD" ? "12px" : "43px" }}>
                <p style={v1LabelStyle}>Issuer Information</p>
                <textarea
                  value={issuerInfo}
                  onChange={(e) => setIssuerInfo(e.target.value)}
                  className="block whitespace-pre-line rounded-md border border-gray-200 outline-none focus:outline-none resize-none"
                  style={{
                    ...whiteInputBg,
                    padding: "7px",
                    margin: "3px 0 0",
                    width: "270px",
                    height: "102px",
                    color: "#575757",
                  }}
                />
              </div>
            </div>

            {/* Right column */}
            <div
              className="right flex-1 min-w-0"
              style={{
                margin: "0 0 0 30px",
                color: "#494949",
                fontSize: "13px",
                fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
              }}
            >
              {/* tax-infor-box */}
              <div
                className="tax-infor-box flex items-start justify-between"
                style={{
                  width: "100%",
                  margin: "7px 0 0",
                  color: "#494949",
                  fontSize: "13px",
                  fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                }}
              >
                <div className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 content-start">
                  <span style={{ color: "#494949", fontWeight: 700 }}>Tax ID</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{taxId || ""}</span>
                  <span style={{ color: "#494949", fontWeight: 700 }}>Representative</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{representative || ""}</span>
                  <span style={{ color: "#494949", fontWeight: 700 }}>Currency</span>
                  <span style={{ color: "#494949", fontWeight: 600 }}>{currency || ""}</span>
                </div>
                <div className="text-right">
                  <p style={{ color: "#888", fontSize: "13px", margin: 0 }}>Balance Due</p>
                  <p
                    className="balance-due"
                    style={{
                      color: total > 0 ? "#009688" : "#9CA3AF",
                      fontSize: "36px",
                      lineHeight: 1.2,
                      margin: "12px 0 0",
                      fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                    }}
                  >
                    {cur}{total.toLocaleString(undefined, { minimumFractionDigits: dec })}
                  </p>
                </div>
              </div>

              {/* invoice-form-box */}
              <div
                className="invoice-form-box"
                style={{
                  width: "100%",
                  margin: "23px 0 30px",
                  color: "#494949",
                  fontSize: "13px",
                  fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                }}
              >
                {/* Row 1: Bill No. / Payment Terms / Issue Date / Due Date */}
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p style={v1LabelStyle}>
                      Bill No. <span style={{ color: "#E11D48" }}>*</span>
                    </p>
                    <div style={{ marginTop: "6px" }}>
                      <Input
                        value={billNo}
                        onChange={(e) => setBillNo(e.target.value)}
                        className="h-[30px] text-[13px] bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Payment Terms</p>
                    <div style={{ marginTop: "6px" }}>
                      <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                        <SelectTrigger className="bg-white h-[30px] text-[13px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PAYMENT_TERM_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>
                      Issue Date <span style={{ color: "#E11D48" }}>*</span>
                    </p>
                    <div className="relative" style={{ marginTop: "6px" }}>
                      <Input
                        type="date"
                        value={issueDate}
                        onChange={(e) => setIssueDate(e.target.value)}
                        className="h-[30px] text-[13px] bg-white pr-2"
                      />
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Due Date</p>
                    <div className="relative" style={{ marginTop: "6px" }}>
                      <Input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        min={issueDate || undefined}
                        className="h-[30px] text-[13px] bg-white pr-2"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Purpose/Account / Project/Site / Description (col-span 2) */}
                <div className="grid grid-cols-4 gap-4" style={{ marginTop: "12px" }}>
                  <div>
                    <p style={v1LabelStyle}>Purpose/Account</p>
                    <div style={{ marginTop: "6px" }}>
                      <Select value={purposeAccount} onValueChange={setPurposeAccount}>
                        <SelectTrigger className="bg-white h-[30px] text-[13px]">
                          <SelectValue placeholder="Select purpose" />
                        </SelectTrigger>
                        <SelectContent>
                          {debitPurposes.map((p) => (
                            <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <p style={v1LabelStyle}>Project/Site</p>
                    <div style={{ marginTop: "6px" }}>
                      <Select value={projectSite || undefined} onValueChange={setProjectSite}>
                        <SelectTrigger className="bg-white h-[30px] text-[13px]">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {mockProjects
                            .filter((p) => p.status === "Active")
                            .slice()
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map((p) => (
                              <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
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
                fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                borderCollapse: "collapse",
              }}
            >
              <thead>
                <tr style={{ backgroundColor: "#EAEAEA", color: "#494949" }}>
                  <th className="text-left font-semibold px-3 py-2.5 w-[22%]">Item</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[14%]">Specification</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[7%]">Quantity</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[6%]">UOM</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[10%]">Unit Price</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[10%]">Amount</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[12%]">Taxation</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[14%]">Remarks</th>
                  <th className="text-left font-semibold px-3 py-2.5 w-[5%]"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={item.id || idx} className="border-t border-gray-100">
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
                        value={item.amount}
                        onChange={(e) => updateItem(idx, "amount", Number(e.target.value))}
                        className="h-[30px] text-[13px] bg-white text-right"
                        min={0}
                        step="0.01"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Select value={item.taxation} onValueChange={(v) => updateItem(idx, "taxation", v)}>
                        <SelectTrigger className="bg-white h-[30px] text-[13px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="VAT 10%">VAT 10%</SelectItem>
                          <SelectItem value="VAT 0%">VAT 0%</SelectItem>
                          <SelectItem value="Exclusive of VAT">Exclusive of VAT</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-2 py-2">
                      <Input value={item.remarks} onChange={(e) => updateItem(idx, "remarks", e.target.value)} className="h-[30px] text-[13px] bg-white" />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <div className="flex justify-center">
                        {idx === items.length - 1 ? (
                          <Button
                            size="icon"
                            className="h-5 w-5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full shadow-sm p-0 [&_svg]:size-3"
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
          <div>
            <AttachmentField files={attachedFiles} onChange={setAttachedFiles} />
          </div>

          {/* Notes + Totals */}
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-7">
              <p style={v1LabelStyle}>Notes</p>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter your message"
                className="block resize-none rounded-md border border-gray-200 outline-none focus:outline-none"
                style={{
                  ...whiteInputBg,
                  margin: "6px 0 0",
                  width: "100%",
                  maxWidth: "420px",
                  height: "64px",
                  padding: "7px",
                }}
              />
            </div>
            <div className="col-span-5 flex justify-end">
              <div
                className="invoice-summary rounded-md"
                style={{
                  width: "340px",
                  backgroundColor: "#F5F5F5",
                  color: "#575757",
                  fontSize: "13px",
                  fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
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
            style={{ fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif' }}
            onClick={() => onOpenChange(false)}
          >
            {effectiveMode === "edit" ? "Cancel" : "Close"}
          </Button>
          {effectiveMode === "edit" ? (
            <Button
              className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0] text-[13px]"
              style={{ fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif' }}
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
