"use client"

import { useState, useEffect } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Maximize2, Minimize2 } from "lucide-react"
import { AttachmentField } from "@/components/shared/AttachmentField"
import { ContactCombobox } from "@/components/shared/ContactCombobox"
import { generateReceiptNo } from "@/lib/utils/docNumber"
import { listContactsSync } from "@/lib/api/contacts"
import type { Receipt } from "@/lib/mockData/receipts.mock"
import { mockProjects } from "@/lib/mockData/projects.mock"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useAuthStore } from "@/stores/authStore"

interface NewReceiptModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (receipt: Receipt) => void
  editTarget?: Receipt | null
  initialContactId?: string
  mode?: "create" | "edit" | "copy"
}

export function NewReceiptModal({ open, onOpenChange, onSave, editTarget, initialContactId, mode }: NewReceiptModalProps) {
  const effectiveMode: "create" | "edit" | "copy" = mode ?? (editTarget ? "edit" : "create")
  const debitPurposes = useActivePurposesByDirection("debit")
  const [isMaximized, setIsMaximized] = useState(false)
  const [attachedFiles, setAttachedFiles] = useState<File[]>([])
  const [contactId, setContactId] = useState("")
  const [name, setName] = useState("")
  const [useContacts, setUseContacts] = useState(true)
  const [typeOfSupplier, setTypeOfSupplier] = useState<"taxable_person" | "non_taxable" | "overseas_company">("taxable_person")
  const [taxId, setTaxId] = useState("")
  const [currency, setCurrency] = useState<"USD" | "KHR">("USD")
  const [amount, setAmount] = useState(0)
  const [withholdingTax, setWithholdingTax] = useState("")
  const [purposeAccount, setPurposeAccount] = useState("")
  const [description, setDescription] = useState("")
  const [projectSite, setProjectSite] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("None")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [receiptNo, setReceiptNo] = useState(generateReceiptNo())
  // V1 collapses Purpose/Description/Project/Payment/Proof under a "+ Details" link.
  // Expand by default in edit mode (so users see the values they're editing) — collapse on create.
  const [detailsOpen, setDetailsOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editTarget) {
      setContactId(editTarget.contactId)
      setName(editTarget.name)
      setUseContacts(!!editTarget.contactId)
      setTypeOfSupplier(editTarget.typeOfSupplier)
      setTaxId(editTarget.taxId)
      setCurrency(editTarget.currency)
      setAmount(editTarget.amount)
      setWithholdingTax(editTarget.withholdingTax)
      setPurposeAccount(editTarget.purposeAccount)
      setDescription(editTarget.description)
      setProjectSite(editTarget.projectSite)
      setPaymentMethod(editTarget.paymentMethod)
      if (effectiveMode === "edit") {
        // date stored as dd-mm-yyyy — convert back to yyyy-mm-dd for input
        const parts = editTarget.date.split("-")
        if (parts.length === 3) setDate(`${parts[2]}-${parts[1]}-${parts[0]}`)
      } else {
        setDate(new Date().toISOString().split("T")[0])
      }
      setReceiptNo(effectiveMode === "edit" ? editTarget.receiptNo : generateReceiptNo())
      setAttachedFiles([])
      // Auto-expand if any of the detail fields have content
      setDetailsOpen(
        Boolean(
          editTarget.purposeAccount ||
          editTarget.description ||
          editTarget.projectSite ||
          (editTarget.paymentMethod && editTarget.paymentMethod !== "None") ||
          editTarget.proof
        )
      )
    } else {
      setContactId("")
      setName("")
      setUseContacts(true)
      setTypeOfSupplier("taxable_person")
      setTaxId("")
      setCurrency("USD")
      setAmount(0)
      setWithholdingTax("")
      setPurposeAccount("")
      setDescription("")
      setProjectSite("")
      setPaymentMethod("None")
      setDate(new Date().toISOString().split("T")[0])
      setReceiptNo(generateReceiptNo())
      setAttachedFiles([])
      setDetailsOpen(false)
    }
  }, [editTarget, open])

  useEffect(() => {
    if (open && !editTarget && initialContactId) {
      const contact = listContactsSync({ includeDeleted: true }).find(c => c.id === initialContactId)
      if (!contact) return
      setContactId(initialContactId)
      setName(contact.displayName)
      setUseContacts(true)
      setTaxId(contact.taxId ?? "")
      setTypeOfSupplier(contact.typeOfSupplier)
      setCurrency(contact.currency)
    }
  }, [open, editTarget, initialContactId])

  function handleContactSelect(cId: string) {
    setContactId(cId)
    const contact = listContactsSync({ includeDeleted: true }).find(c => c.id === cId)
    if (!contact) return
    setName(contact.displayName)
    setTaxId(contact.taxId ?? "")
    setTypeOfSupplier(contact.typeOfSupplier)
    setCurrency(contact.currency)
  }

  function handleSave() {
    // In Contacts mode, resolve by id; fall back to the stored name when the id isn't in the list (e.g. removed contact).
    const displayName = useContacts ? (listContactsSync({ includeDeleted: true }).find(c => c.id === contactId)?.displayName || name) : name
    if (!displayName) { toast.error("Name is required"); return }
    const id = effectiveMode === "edit" && editTarget?.id ? editTarget.id : String(Date.now())
    const receipt: Receipt = {
      id,
      receiptNo,
      date: new Date(date).toLocaleDateString("en-GB").replace(/\//g, "-"),
      name: displayName,
      contactId: useContacts ? contactId : "",
      typeOfSupplier,
      taxId,
      currency,
      exchangeRate: 4026,
      amount,
      amountKHR: currency === "KHR" ? amount : Math.round(amount * 4026),
      withholdingTax,
      taxAmount: effectiveMode === "edit" ? (editTarget?.taxAmount ?? 0) : 0,
      purposeAccount,
      description,
      projectSite,
      paymentMethod,
      proof: effectiveMode === "edit" ? (editTarget?.proof ?? "") : "",
      status: effectiveMode === "edit" ? (editTarget?.status ?? "Not Yet Approved") : "Not Yet Approved",
      requestedBy: effectiveMode === "edit" ? (editTarget?.requestedBy ?? "Admin") : (useAuthStore.getState().user?.name ?? "Admin"),
      approvedBy: effectiveMode === "edit" ? (editTarget?.approvedBy ?? "") : "",
      approvalRef: effectiveMode === "edit" ? (editTarget?.approvalRef ?? "") : "",
      createdAt: effectiveMode === "edit" ? (editTarget?.createdAt ?? new Date().toISOString()) : new Date().toISOString(),
    }
    onSave(receipt)
    toast.success(effectiveMode === "edit" ? "Receipt updated" : "Receipt saved")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("overflow-hidden flex flex-col", isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-lg max-h-[90vh]")}>
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle>{effectiveMode === "edit" ? "Edit Receipt" : effectiveMode === "copy" ? "Copy Receipt" : "New Receipt"}</DialogTitle>
            <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => setIsMaximized(!isMaximized)}>
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          <div>
            <Label className="text-xs text-gray-400">Receipt No.</Label>
            <p className="text-sm font-mono mt-1">{receiptNo}</p>
          </div>

          <div>
            <Label className="text-xs">Date <span className="text-red-500">*</span></Label>
            <DatePicker value={date} onChange={setDate} className="mt-1" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <Label className="text-xs">Contacts <span className="text-red-500">*</span></Label>
              <div className="flex gap-1">
                <button className={cn("text-xs px-2 py-0.5 rounded", useContacts ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500")} onClick={() => setUseContacts(true)}>Contacts</button>
                <button className={cn("text-xs px-2 py-0.5 rounded", !useContacts ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500")} onClick={() => setUseContacts(false)}>Manual</button>
              </div>
            </div>
            {useContacts ? (
              <ContactCombobox value={contactId} onSelect={(c) => handleContactSelect(c.id)} fallbackLabel={name} />
            ) : (
              <Input value={name} onChange={e => setName(e.target.value)}  placeholder="Enter name manually" />
            )}
          </div>

          <div>
            <Label className="text-xs">Type of Supplier <span className="text-red-500">*</span></Label>
            <Select value={typeOfSupplier} onValueChange={v => setTypeOfSupplier(v as typeof typeOfSupplier)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="taxable_person">Taxable Person</SelectItem>
                <SelectItem value="non_taxable">Non-Taxable Person</SelectItem>
                <SelectItem value="overseas_company">Overseas Company</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Tax ID</Label>
            <Input value={taxId} onChange={e => setTaxId(e.target.value)} className="mt-1" placeholder="E/K/L000-000000000" />
          </div>

          <div>
            <Label className="text-xs">Currency <span className="text-red-500">*</span></Label>
            <RadioGroup value={currency} onValueChange={v => setCurrency(v as "USD" | "KHR")} className="flex gap-4 mt-1">
              <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="khr" /><Label htmlFor="khr">KHR</Label></div>
              <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="usd" /><Label htmlFor="usd">USD</Label></div>
            </RadioGroup>
          </div>

          <div>
            <Label className="text-xs">Amount <span className="text-red-500">*</span></Label>
            <Input type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} className="mt-1 text-right" min={0} step="0.01" />
          </div>

          <div>
            <Label className="text-xs">Withholding Tax</Label>
            <Select value={withholdingTax} onValueChange={setWithholdingTax}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="None">None</SelectItem>
                <SelectItem value="WHT 15%">WHT 15%</SelectItem>
                <SelectItem value="WHT 6%">WHT 6%</SelectItem>
                <SelectItem value="WHT 4%">WHT 4%</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!detailsOpen && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setDetailsOpen(true)}
                className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 focus:outline-none"
              >
                + Details
              </button>
            </div>
          )}

          {detailsOpen && (
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Purpose/Account</Label>
                <Select value={purposeAccount} onValueChange={setPurposeAccount}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select purpose" /></SelectTrigger>
                  <SelectContent>
                    {debitPurposes.map((p) => (
                      <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Description</Label>
                <Input value={description} onChange={e => setDescription(e.target.value)} className="mt-1" placeholder="Please enter description" />
              </div>

              <div>
                <Label className="text-xs">Project/Site</Label>
                <Select value={projectSite || undefined} onValueChange={setProjectSite}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Please select" /></SelectTrigger>
                  <SelectContent>
                    {mockProjects
                      .filter(p => p.status === "Active")
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map(p => (
                        <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Payment method</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="Cash (Advances)">Cash (Advances)</SelectItem>
                    <SelectItem value="Cheque">Cheque</SelectItem>
                    <SelectItem value="Wing">Wing</SelectItem>
                    <SelectItem value="ABA Pay">ABA Pay</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Proof</Label>
                <AttachmentField files={attachedFiles} onChange={setAttachedFiles} />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0 pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
