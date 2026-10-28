"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { X, Maximize2, Minimize2, Paperclip, CheckCircle2, Clock, XCircle, FileText, Copy, Users, Trash2, UserIcon, CalendarIcon, Plus, Check } from "lucide-react"
import { format, parse, isValid, subDays } from "date-fns"
import { nextApprovalDocNo, type Approval, type ApprovalLineItem, type PayrollApprovalPayload } from "@/lib/mockData/approvals.mock"
import { mockContacts } from "@/lib/mockData/contacts.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { cn, parseDDMMYYYY } from "@/lib/utils"
import { toast } from "sonner"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useAuthStore } from "@/stores/authStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { ApprovalSignatureTable } from "@/components/shared/ApprovalSignatureTable"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { ReceiptDetailModal } from "@/components/expenses/ReceiptDetailModal"
import type { Bill } from "@/types/bill.types"
import type { Receipt } from "@/types/receipt.types"

const statusConfig: Record<string, { icon: React.ReactNode; label: string; className: string }> = {
  Pending: { icon: <Clock className="h-4 w-4" />, label: "Pending Approval", className: "bg-yellow-100 text-yellow-700" },
  Completed: { icon: <CheckCircle2 className="h-4 w-4" />, label: "Completed", className: "bg-green-100 text-green-700" },
  Rejected: { icon: <XCircle className="h-4 w-4" />, label: "Rejected", className: "bg-red-100 text-red-700" },
  Draft: { icon: <FileText className="h-4 w-4" />, label: "Draft", className: "bg-gray-100 text-gray-600" },
}

/** Pre-filled line item sourced from another document (e.g. a Bill).
 * Amount/currency are locked to the source's value; the user only picks
 * Purpose/Account and optionally writes a description. */
export interface ApprovalSourceLineItem {
  /** Stable id; reused as the ApprovalLineItem id so duplicates can't collide. */
  id: string
  /** Display label for the source — e.g. "BL-20260401003". */
  sourceLabel: string
  /** Display name shown read-only (vendor for bills). Maps to lineItem.contact. */
  contact: string
  currency: "USD" | "KHR"
  amount: number
}

interface ApprovalDrawerProps {
  open: boolean
  onClose: () => void
  approval?: Approval | null
  onSave?: (approval: Approval) => void
  /** When true, opens an existing approval directly in edit mode (skips the read-only view). */
  startInEditMode?: boolean
  /** Pre-fill draft fields when opening a new approval (e.g. from Payroll Book Request Approval). */
  defaults?: {
    title?: string
    requestType?: string
    payrollPayload?: PayrollApprovalPayload
    /** When set, line items are sourced from external documents and have
     * locked amount/currency/contact. Used by Bill → Request Approval. */
    sourceLineItems?: ApprovalSourceLineItem[]
    /** Override the documentType stamped on the saved Approval (e.g. "Bill Approval"). */
    documentTypeOverride?: string
    /** Restrict the Request Type dropdown to a single option (no other values selectable). */
    lockRequestType?: boolean
    /** Called when the user clicks the source label (e.g. BL-XXXXX) on a locked line item card. */
    onSourceLinkClick?: (sourceLineItemId: string) => void
  }
}

export function ApprovalDrawer({ open, onClose, approval, onSave, startInEditMode = false, defaults }: ApprovalDrawerProps) {
  const debitPurposes = useActivePurposesByDirection("debit")
  const currentUserName = useAuthStore((s) => s.user?.name) ?? "Admin"
  const employees = useEmployeesStore((s) => s.employees)
  const subscribedEmployees = useMemo(
    () => employees.filter((e) => e.subscribed && e.status === "Active"),
    [employees],
  )
  const sourceLineItems = defaults?.sourceLineItems
  // Source-locked card variant is only used in the Create-from-Bill / Create-from-Receipt flow,
  // i.e. when `defaults.sourceLineItems` is provided. Editing an existing approval (even one
  // originally created from a Bill) reuses the same editable card design as Create-from-Approvals;
  // the BL/RC link is still rendered inside the editable card via `sourceMetaById`.
  const hasSourceLineItems = !!sourceLineItems && sourceLineItems.length > 0
  const sourceLineItemsToApprovalLineItems = (src: ApprovalSourceLineItem[]): ApprovalLineItem[] =>
    src.map((s) => ({
      id: s.id,
      purposeAccount: "",
      contact: s.contact,
      description: "",
      amountKHR: s.currency === "KHR" ? s.amount : 0,
      amountUSD: s.currency === "USD" ? s.amount : 0,
    }))
  const sourceMetaById = useMemo(() => {
    const m: Record<string, { label: string; currency: "USD" | "KHR" }> = {}
    sourceLineItems?.forEach((s) => { m[s.id] = { label: s.sourceLabel, currency: s.currency } })
    // Reconstruct source metadata for existing approvals (no defaults.sourceLineItems available)
    // by inspecting line item id prefixes.
    approval?.lineItems?.forEach((li) => {
      if (m[li.id]) return
      if (li.id.startsWith("bill-")) {
        const bill = mockBills.find((b) => b.id === li.id.slice("bill-".length))
        if (bill) m[li.id] = { label: bill.billNo, currency: bill.currency as "USD" | "KHR" }
      } else if (li.id.startsWith("receipt-")) {
        const receipt = mockReceipts.find((r) => r.id === li.id.slice("receipt-".length))
        if (receipt) m[li.id] = { label: receipt.receiptNo, currency: receipt.currency as "USD" | "KHR" }
      }
    })
    return m
  }, [sourceLineItems, approval])
  // Internal previews used when no external onSourceLinkClick handler is provided (e.g. editing
  // from the approval detail page).
  const [internalPreviewBill, setInternalPreviewBill] = useState<Bill | null>(null)
  const [internalPreviewReceipt, setInternalPreviewReceipt] = useState<Receipt | null>(null)
  function handleSourceLinkClick(liId: string) {
    if (defaults?.onSourceLinkClick) { defaults.onSourceLinkClick(liId); return }
    if (liId.startsWith("bill-")) {
      const bill = mockBills.find((b) => b.id === liId.slice("bill-".length))
      if (bill) setInternalPreviewBill(bill)
    } else if (liId.startsWith("receipt-")) {
      const receipt = mockReceipts.find((r) => r.id === liId.slice("receipt-".length))
      if (receipt) setInternalPreviewReceipt(receipt)
    }
  }

  const [isEditing, setIsEditing] = useState(startInEditMode)
  const isViewMode = !!approval && !isEditing
  const [isMaximized, setIsMaximized] = useState(false)
  const [title, setTitle] = useState(approval?.title || defaults?.title || "")
  const [requestType, setRequestType] = useState(approval?.requestType || defaults?.requestType || "Expense approval")
  const [requestedDate, setRequestedDate] = useState(approval?.requestedDate || new Date().toLocaleDateString("en-GB").replace(/\//g, "-"))
  const [scheduledDate, setScheduledDate] = useState(approval?.scheduledDate || new Date().toLocaleDateString("en-GB").replace(/\//g, "-"))
  const [approver, setApprover] = useState(approval?.approver || "")
  const [description, setDescription] = useState(approval?.description || "")
  const [lineItems, setLineItems] = useState<ApprovalLineItem[]>(
    approval?.lineItems ?? (sourceLineItems ? sourceLineItemsToApprovalLineItems(sourceLineItems) : [])
  )
  // Tracks which non-source line items the user has committed via the per-card "Save" button.
  // Source-locked cards (from Bill/Receipt) are implicitly saved.
  const [savedLineItemIds, setSavedLineItemIds] = useState<Set<string>>(() => {
    const ids = new Set<string>()
    if (approval) approval.lineItems.forEach((li) => ids.add(li.id))
    return ids
  })
  const [attachedFiles, setAttachedFiles] = useState<File[]>([])
  const [pickerTab, setPickerTab] = useState<"bill" | "receipt">("bill")
  const [pickerDays, setPickerDays] = useState<30 | 60 | 90>(30)
  const [pickedSourceIds, setPickedSourceIds] = useState<Set<string>>(new Set())
  // Doc no for a new draft is computed once when the drawer opens so the number
  // shown to the user matches the number saved on submit.
  const [draftDocNo, setDraftDocNo] = useState<string>(() => (approval ? approval.documentNo : nextApprovalDocNo()))

  const amountKHR = useMemo(() => lineItems.reduce((s, i) => s + (i.amountKHR || 0), 0), [lineItems])
  const amountUSD = useMemo(() => lineItems.reduce((s, i) => s + (i.amountUSD || 0), 0), [lineItems])
  const attachInputRef = useRef<HTMLInputElement>(null)

  const pickerCutoff = useMemo(() => subDays(new Date(), pickerDays), [pickerDays])
  const pickedLineItemIds = useMemo(() => new Set(lineItems.map((li) => li.id)), [lineItems])

  const pickerItems = useMemo(() => {
    if (pickerTab === "bill") {
      return mockBills
        .filter((b) => {
          try { return parseDDMMYYYY(b.issueDate) >= pickerCutoff } catch { return false }
        })
        .map((b) => ({
          id: b.id,
          lineItemId: `bill-${b.id}`,
          docNo: b.billNo,
          contact: b.name,
          currency: b.currency as "USD" | "KHR",
          amount: b.total,
          date: b.issueDate,
          isAdded: pickedLineItemIds.has(`bill-${b.id}`),
        }))
        .sort((a, b) => parseDDMMYYYY(b.date).getTime() - parseDDMMYYYY(a.date).getTime())
    }
    return mockReceipts
      .filter((r) => {
        try { return parseDDMMYYYY(r.date) >= pickerCutoff } catch { return false }
      })
      .map((r) => ({
        id: r.id,
        lineItemId: `receipt-${r.id}`,
        docNo: r.receiptNo,
        contact: r.name,
        currency: r.currency as "USD" | "KHR",
        amount: r.amount,
        date: r.date,
        isAdded: pickedLineItemIds.has(`receipt-${r.id}`),
      }))
      .sort((a, b) => parseDDMMYYYY(b.date).getTime() - parseDDMMYYYY(a.date).getTime())
  }, [pickerTab, pickerCutoff, pickedLineItemIds])

  function handlePickerAdd(lineItemId: string, contact: string, currency: "USD" | "KHR", amount: number) {
    if (pickedLineItemIds.has(lineItemId)) return
    const newLi: ApprovalLineItem = {
      id: lineItemId,
      purposeAccount: "",
      contact,
      description: "",
      amountKHR: currency === "KHR" ? amount : 0,
      amountUSD: currency === "USD" ? amount : 0,
    }
    setLineItems((prev) => {
      const draft = prev.filter((li) => !savedLineItemIds.has(li.id) && !pickedSourceIds.has(li.id))
      const saved = prev.filter((li) => savedLineItemIds.has(li.id) || pickedSourceIds.has(li.id))
      return [...saved, newLi, ...draft]
    })
    setPickedSourceIds((prev) => new Set(prev).add(lineItemId))
    setSavedLineItemIds((prev) => new Set(prev).add(lineItemId))
  }

  // Payroll-specific payload — viewing existing → from approval; new draft → from defaults.
  const payrollPayload = approval?.payrollPayload ?? defaults?.payrollPayload
  const isPayroll = requestType === "Payroll approval" && !!payrollPayload

  useEffect(() => {
    if (!open) return
    setIsEditing(startInEditMode)
  }, [open, startInEditMode])

  // Sync local state from props only when the drawer first opens or the underlying
  // approval identity changes. Re-running this on every parent re-render (e.g. when
  // the detail page re-references its `approval` state) would clobber user edits like
  // Request Type while editing.
  useEffect(() => {
    if (!open) return
    if (approval) {
      setTitle(approval.title)
      setRequestType(approval.requestType)
      setRequestedDate(approval.requestedDate)
      setScheduledDate(approval.scheduledDate)
      setApprover(approval.approver)
      setDescription(approval.description)
      setLineItems(approval.lineItems ?? [])
      setSavedLineItemIds(new Set((approval.lineItems ?? []).map((li) => li.id)))
      setDraftDocNo(approval.documentNo)
    } else {
      // Reset all draft fields each time a new draft is opened — otherwise a previous
      // session's approver/description/dates leak into the new one.
      const today = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
      setDraftDocNo(nextApprovalDocNo())
      setTitle(defaults?.title || "")
      setRequestType(defaults?.requestType || "Expense approval")
      setRequestedDate(today)
      setScheduledDate(today)
      setApprover("")
      setDescription("")
      const seeded = defaults?.sourceLineItems ? sourceLineItemsToApprovalLineItems(defaults.sourceLineItems) : []
      setLineItems(seeded)
      // Source-locked cards (Bill/Receipt) are implicitly saved.
      setSavedLineItemIds(new Set(defaults?.sourceLineItems ? seeded.map((li) => li.id) : []))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, approval?.id])

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) { if (e.key === "Escape") onClose() }
    if (open) document.addEventListener("keydown", handleEsc)
    return () => document.removeEventListener("keydown", handleEsc)
  }, [open, onClose])

  // Non-source mode (new approval from Approvals page) always shows one trailing draft
  // card so the user has somewhere to enter the next line item.
  useEffect(() => {
    if (!open || isViewMode || isPayroll || hasSourceLineItems) return
    const hasDraft = lineItems.some((li) => !savedLineItemIds.has(li.id))
    if (!hasDraft) {
      setLineItems((prev) => [
        ...prev,
        { id: `li-${Date.now()}-${prev.length}`, purposeAccount: "", contact: "", description: "", amountKHR: 0, amountUSD: 0 },
      ])
    }
  }, [open, isViewMode, isPayroll, hasSourceLineItems, lineItems, savedLineItemIds])

  function handleSaveDraft() {
    toast.success("Saved as draft")
    onClose()
  }

  function updateLineItem(id: string, patch: Partial<ApprovalLineItem>) {
    setLineItems(prev => prev.map(li => (li.id === id ? { ...li, ...patch } : li)))
  }
  function removeLineItem(id: string) {
    setLineItems(prev => prev.filter(li => li.id !== id))
    setSavedLineItemIds(prev => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }
  /** Commit a draft line item card. Validates the minimum fields, then marks it saved
   *  and appends a fresh empty draft so the user can add another. */
  function saveLineItem(id: string) {
    const li = lineItems.find((x) => x.id === id)
    if (!li) return
    if (!li.purposeAccount) { toast.error("Select a Purpose/Account"); return }
    if (!li.contact) { toast.error("Select a Contact"); return }
    if ((li.amountUSD || 0) <= 0 && (li.amountKHR || 0) <= 0) { toast.error("Amount cannot be 0"); return }
    const liCurrency: "USD" | "KHR" = li.amountUSD > 0 ? "USD" : "KHR"
    const existingCurrency = lineItems
      .filter((x) => savedLineItemIds.has(x.id))
      .map((x) => (x.amountUSD > 0 ? "USD" : "KHR"))
      .find(Boolean) as "USD" | "KHR" | undefined
    if (existingCurrency && existingCurrency !== liCurrency) {
      toast.error(`All line items must use the same currency (${existingCurrency})`)
      return
    }
    setSavedLineItemIds(prev => new Set(prev).add(id))
    setLineItems(prev => [
      ...prev,
      { id: `li-${Date.now()}-${prev.length}`, purposeAccount: "", contact: "", description: "", amountKHR: 0, amountUSD: 0 },
    ])
  }

  function handleAttach() {
    attachInputRef.current?.click()
  }
  function handleAttachChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    setAttachedFiles(prev => [...prev, ...files])
    toast.success(`${files.length} file(s) attached`)
    e.target.value = ""
  }

  function handleEditClick() {
    setIsEditing(true)
    toast.info("Editing enabled — make your changes and click Save")
  }

  function handleCopyApproval() {
    if (!approval) return
    toast.success(`Copy of ${approval.documentNo} created as a new draft`)
    onClose()
  }

  function handleRequest() {
    if (!title.trim()) { toast.error("Title is required"); return }
    if (!requestedDate.trim()) { toast.error("Requested Date is required"); return }
    if (!scheduledDate.trim()) { toast.error("Scheduled Date is required"); return }
    if (!approver.trim()) { toast.error("Approver is required"); return }
    if (!description.trim()) { toast.error("Description is required"); return }
    if (hasSourceLineItems && lineItems.length === 0) {
      toast.error("At least one line item is required")
      return
    }
    if (hasSourceLineItems && lineItems.some((li) => !li.purposeAccount)) {
      toast.error("Please select a Purpose/Account for each line item")
      return
    }
    // Non-source mode: drop fully-empty cards; validate the rest and enforce a single currency.
    let committedLineItems: ApprovalLineItem[]
    if (hasSourceLineItems) {
      committedLineItems = lineItems
    } else {
      const nonEmpty = lineItems.filter((li) =>
        li.purposeAccount || li.contact || li.description || (li.amountUSD || 0) > 0 || (li.amountKHR || 0) > 0
      )
      for (const li of nonEmpty) {
        if (!li.purposeAccount) { toast.error("Each line item needs a Purpose/Account"); return }
        if (!li.contact) { toast.error("Each line item needs a Contact"); return }
        if ((li.amountUSD || 0) <= 0 && (li.amountKHR || 0) <= 0) { toast.error("Each line item amount must be > 0"); return }
      }
      const currencies = new Set(nonEmpty.map((li) => (li.amountUSD > 0 ? "USD" : "KHR")))
      if (currencies.size > 1) {
        toast.error("All line items must use the same currency")
        return
      }
      committedLineItems = nonEmpty
    }
    if (!hasSourceLineItems && !isPayroll && committedLineItems.length === 0) {
      toast.error("Add at least one line item")
      return
    }
    if (onSave) {
      const committedKHR = committedLineItems.reduce((s, i) => s + (i.amountKHR || 0), 0)
      const committedUSD = committedLineItems.reduce((s, i) => s + (i.amountUSD || 0), 0)
      const now = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
      const computedDocumentType = requestType === "Payroll approval" ? "Payroll Approval"
        : requestType === "Bill approval" ? "Bill Approval"
        : requestType === "Expense approval" ? "Expense Approval"
        : requestType === "Approval(Cash Advances)" ? "Approval(Cash Advances)"
        : "Approval"
      const documentType = defaults?.documentTypeOverride || computedDocumentType
      onSave({
        id: String(Date.now()),
        documentType,
        documentNo: draftDocNo,
        title,
        subject: title,
        expensesKHR: committedKHR,
        expensesUSD: committedUSD,
        date: now,
        scheduledDate,
        requestor: currentUserName,
        requestType,
        requestedDate,
        approver,
        totalAmountKHR: committedKHR,
        totalAmountUSD: committedUSD,
        status: "Pending",
        description,
        lineItems: committedLineItems,
        attachments: [],
        payrollPayload: payrollPayload,
      })
    }
    toast.success("Approval request submitted")
    onClose()
  }

  if (!open) return null

  const status = approval?.status
  const sc = status ? statusConfig[status] : null

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={onClose}>
      {/* Modal */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "bg-white shadow-xl rounded-lg flex flex-col transition-all duration-300",
          isMaximized
            ? "w-full h-full max-w-none max-h-none rounded-none"
            : !isViewMode && !isPayroll
              ? "w-full max-w-[1100px] max-h-[90vh]"
              : "w-full max-w-[720px] max-h-[90vh]"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            <span className="text-base font-semibold">Approval</span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => setIsMaximized(!isMaximized)}>
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex min-h-0">
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-w-0">
          {/* Title */}
          <div>
            <Label className="text-xs text-gray-400">Title <RequiredMark /></Label>
            {isViewMode ? (
              <p className="text-lg font-semibold mt-1">{title}</p>
            ) : (
              <Input value={title} onChange={e => setTitle(e.target.value)} className="text-lg font-semibold mt-1" placeholder="Enter approval title..." />
            )}
          </div>

          <div className="border-t pt-4 space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0">Document No.</span>
              <span className="text-sm font-mono">{draftDocNo}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0">Requestor</span>
              <span className="text-sm">{approval?.requestor || currentUserName}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0">Request Type</span>
              {isViewMode || defaults?.lockRequestType ? (
                <span className="text-sm text-blue-600">{requestType}</span>
              ) : (
                <Select value={requestType} onValueChange={setRequestType}>
                  <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Expense approval">Expense approval</SelectItem>
                    <SelectItem value="Bill approval">Bill approval</SelectItem>
                    <SelectItem value="Payroll approval">Payroll approval</SelectItem>
                    <SelectItem value="Approval(Cash Advances)">Approval(Cash Advances)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0">Requested Date <RequiredMark /></span>
              {isViewMode ? <span className="text-sm">{requestedDate}</span> : <DateInput value={requestedDate} onChange={setRequestedDate} />}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0">Scheduled Date <RequiredMark /></span>
              {isViewMode ? <span className="text-sm">{scheduledDate}</span> : <DateInput value={scheduledDate} onChange={setScheduledDate} />}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0">Total Amount</span>
              <div className="flex gap-2 flex-1 flex-wrap">
                {isPayroll ? (
                  <PayrollAmountChips payload={payrollPayload!} />
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs">
                      <span className="text-gray-500">KHR</span>
                      <span className="font-medium text-gray-800">R{amountKHR.toLocaleString()}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs">
                      <span className="text-gray-500">USD</span>
                      <span className="font-medium text-gray-800">${amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-xs text-gray-400 w-28 shrink-0 mt-2">Approver <RequiredMark /></span>
              {isViewMode ? (
                <span className="text-sm">{approver || "\u2014"}</span>
              ) : (
                <ApproverMultiSelect
                  value={approver}
                  onChange={setApprover}
                  options={subscribedEmployees.map((e) => `${e.nameEn.given} ${e.nameEn.family}`.trim()).filter(Boolean)}
                />
              )}
            </div>
          </div>

          {/* Description */}
          <div className="border-t pt-4">
            {isViewMode ? (
              description ? <p className="text-sm text-gray-700">{description}</p> : <p className="text-sm text-gray-400">No description</p>
            ) : (
              <div>
                <Label className="text-xs text-gray-400 mb-1 block">Description <RequiredMark /></Label>
                <Textarea
                  value={description}
                  onChange={e => setDescription(e.target.value.slice(0, 200))}
                  placeholder="Enter content or description..."
                  rows={3}
                  className="text-sm"
                  maxLength={200}
                />
                <p className="text-xs text-gray-400 text-right mt-1">{description.length}/200</p>
              </div>
            )}
          </div>

          {/* Payroll-specific: No. of Employees breakdown panel */}
          {isPayroll && payrollPayload && (
            <PayrollBreakdownPanel payload={payrollPayload} />
          )}

          {/* Line Items */}
          {isViewMode && approval?.lineItems && approval.lineItems.length > 0 && (
            <div className="border-t pt-4">
              <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Line Items</p>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-sm">Purpose</TableHead>
                      <TableHead className="text-sm">Contact</TableHead>
                      <TableHead className="text-sm">Description</TableHead>
                      <TableHead className="text-sm text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approval.lineItems.map(item => (
                      <TableRow key={item.id}>
                        <TableCell className="text-xs">{item.purposeAccount}</TableCell>
                        <TableCell className="text-xs">{item.contact || "\u2014"}</TableCell>
                        <TableCell className="text-xs">{item.description}</TableCell>
                        <TableCell className="text-xs text-right">
                          {item.amountUSD > 0 ? `$${item.amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : `R${item.amountKHR.toLocaleString()}`}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* Unified line items: source-locked cards (from defaults OR picker) + editable cards */}
          {!isViewMode && !isPayroll && (
            <div className="border-t pt-4">
              <div className="flex flex-wrap gap-4">
                {lineItems.map((li) => {
                  const isSourceLocked = hasSourceLineItems || pickedSourceIds.has(li.id)

                  if (isSourceLocked) {
                    // sourceMetaById covers defaults.sourceLineItems + approval.lineItems.
                    // Picker-added items on a new draft need an inline fallback.
                    const meta = sourceMetaById[li.id] ?? (() => {
                      if (li.id.startsWith("bill-")) {
                        const b = mockBills.find((x) => x.id === li.id.slice("bill-".length))
                        if (b) return { label: b.billNo, currency: b.currency as "USD" | "KHR" }
                      } else if (li.id.startsWith("receipt-")) {
                        const r = mockReceipts.find((x) => x.id === li.id.slice("receipt-".length))
                        if (r) return { label: r.receiptNo, currency: r.currency as "USD" | "KHR" }
                      }
                      return undefined
                    })()
                    const currency: "KHR" | "USD" = meta?.currency ?? (li.amountUSD > 0 ? "USD" : "KHR")
                    const amount = currency === "USD" ? li.amountUSD : li.amountKHR
                    const sourceLabel = meta?.label
                    return (
                      <div key={li.id} className="rounded-md border p-3 bg-white w-[240px] min-h-[380px] flex flex-col">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <Select value={li.purposeAccount} onValueChange={(v) => updateLineItem(li.id, { purposeAccount: v })}>
                            <SelectTrigger className="bg-white flex-1 border-0 shadow-none font-medium text-[#0069B9] data-[placeholder]:text-[#0069B9] data-[placeholder]:font-medium hover:bg-gray-50"><SelectValue placeholder="Select Purpose/Account" /></SelectTrigger>
                            <SelectContent>
                              {debitPurposes.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-gray-400 hover:text-red-600 hover:bg-red-50 flex-shrink-0"
                            onClick={() => {
                              removeLineItem(li.id)
                              setPickedSourceIds((prev) => { const next = new Set(prev); next.delete(li.id); return next })
                            }}
                            aria-label="Remove line item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <p className="text-sm font-semibold text-gray-900 mb-2 leading-snug">{li.contact}</p>
                        <Textarea
                          value={li.description}
                          onChange={(e) => updateLineItem(li.id, { description: e.target.value.slice(0, 200) })}
                          placeholder="Description (Max 200 characters)"
                          className="text-xs bg-white flex-1 min-h-[80px] border-0 shadow-none px-0 focus-visible:ring-0 resize-none"
                          maxLength={200}
                        />
                        <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                          <span>{li.description.length} / 200</span>
                          {sourceLabel && (
                            <button
                              type="button"
                              className="text-[#0069B9] underline hover:text-[#0057A0]"
                              onClick={() => handleSourceLinkClick(li.id)}
                            >
                              {sourceLabel}
                            </button>
                          )}
                        </div>
                        <div className="border-t border-dashed border-gray-300 pt-2 flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">{currency}</span>
                          <span className="text-base font-semibold text-gray-900">
                            {currency === "USD"
                              ? amount.toLocaleString(undefined, { minimumFractionDigits: 2 })
                              : amount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    )
                  }

                  // Editable card (non-source-locked, manual entry)
                  const isSaved = savedLineItemIds.has(li.id)
                  const selectedContact = li.contact ? mockContacts.find((c) => c.displayName === li.contact) : undefined
                  const liHasAmount = (li.amountUSD || 0) > 0 || (li.amountKHR || 0) > 0
                  const currency: "KHR" | "USD" = liHasAmount
                    ? (li.amountUSD > 0 ? "USD" : "KHR")
                    : ((selectedContact?.currency as "KHR" | "USD") ?? "KHR")
                  const currentAmount = currency === "USD" ? li.amountUSD : li.amountKHR
                  const sourceMeta = sourceMetaById[li.id]
                  return (
                    <div key={li.id} className="rounded-md border p-3 bg-white w-[240px] min-h-[380px] flex flex-col">
                      <div className="flex justify-end mb-1 min-h-[28px]">
                        {isSaved ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-[30px] w-7 text-gray-400 hover:text-red-600 hover:bg-red-50"
                            onClick={() => removeLineItem(li.id)}
                            aria-label="Remove line item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => saveLineItem(li.id)}
                            className="h-[30px] px-3 text-xs bg-[#0069B9] hover:bg-[#0057A0] text-white"
                          >
                            Save
                          </Button>
                        )}
                      </div>
                      <Select value={li.purposeAccount} onValueChange={(v) => updateLineItem(li.id, { purposeAccount: v })}>
                        <SelectTrigger className="bg-white border-0 shadow-none font-medium text-[#0069B9] data-[placeholder]:text-[#0069B9] data-[placeholder]:font-medium hover:bg-gray-50 mb-2 px-2"><SelectValue placeholder="Select Purpose/Account" /></SelectTrigger>
                        <SelectContent>
                          {debitPurposes.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select
                        value={li.contact || undefined}
                        onValueChange={(v) => {
                          const next = mockContacts.find((c) => c.displayName === v)
                          const existing = li.amountUSD || li.amountKHR
                          if (next?.currency === "KHR") {
                            updateLineItem(li.id, { contact: v, amountKHR: existing, amountUSD: 0 })
                          } else {
                            updateLineItem(li.id, { contact: v, amountUSD: existing, amountKHR: 0 })
                          }
                        }}
                      >
                        <SelectTrigger className="bg-white border-0 shadow-none font-medium text-[#0069B9] data-[placeholder]:text-[#0069B9] data-[placeholder]:font-medium hover:bg-gray-50 mb-2 px-2">
                          <SelectValue placeholder="Select Contact" />
                        </SelectTrigger>
                        <SelectContent>
                          {mockContacts.map((c) => (
                            <SelectItem key={c.id} value={c.displayName}>
                              <span className="flex items-center gap-2">
                                <span>{c.displayName}</span>
                                <span className="text-[10px] font-medium text-gray-500 px-1.5 py-0.5 rounded bg-gray-100">{c.currency}</span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Textarea
                        value={li.description}
                        onChange={(e) => updateLineItem(li.id, { description: e.target.value.slice(0, 200) })}
                        placeholder="Description (Max 200 characters)"
                        className="text-xs bg-white flex-1 min-h-[80px] border-0 shadow-none px-0 focus-visible:ring-0 resize-none"
                        maxLength={200}
                      />
                      <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                        <span>{li.description.length} / 200</span>
                        {sourceMeta && (
                          <button
                            type="button"
                            className="text-[#0069B9] underline hover:text-[#0057A0]"
                            onClick={() => handleSourceLinkClick(li.id)}
                          >
                            {sourceMeta.label}
                          </button>
                        )}
                      </div>
                      <div className="border-t border-dashed border-gray-300 pt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-gray-700 w-[44px]">{selectedContact || liHasAmount ? currency : ""}</span>
                        <Input
                          type="number"
                          value={currentAmount || ""}
                          onChange={(e) => {
                            const n = Number(e.target.value) || 0
                            if (currency === "USD") updateLineItem(li.id, { amountUSD: n, amountKHR: 0 })
                            else updateLineItem(li.id, { amountKHR: n, amountUSD: 0 })
                          }}
                          placeholder="0"
                          disabled={!selectedContact && !liHasAmount}
                          className="text-base font-semibold text-right border-0 shadow-none px-0 focus-visible:ring-0 flex-1 disabled:opacity-100 disabled:cursor-not-allowed"
                          step={currency === "USD" ? "0.01" : "1"}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Approval Signature Table — gated by useApprovalTableForApproval in Environment Settings. */}
          {isViewMode && (
            <div className="border-t pt-4">
              <ApprovalSignatureTable
                signers={[approval?.requestor || currentUserName, undefined, approver, undefined, undefined]}
                drafter={approval?.requestor || currentUserName}
              />
            </div>
          )}
        </div>

        {/* Right: Bill / Receipt picker panel — only in create/edit mode */}
        {!isViewMode && !isPayroll && (
          <div className="w-72 shrink-0 border-l flex flex-col bg-white">
            {/* Panel header */}
            <div className="px-3 py-2.5 border-b">
              <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2">Attach Bill / Receipt</p>
              <div className="inline-flex w-full border rounded-md overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setPickerTab("bill")}
                  className={cn("flex-1 py-1.5 transition-colors", pickerTab === "bill" ? "bg-blue-50 text-blue-700 font-medium" : "bg-white text-gray-500 hover:bg-gray-50")}
                >
                  Bill
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTab("receipt")}
                  className={cn("flex-1 py-1.5 border-l transition-colors", pickerTab === "receipt" ? "bg-blue-50 text-blue-700 font-medium" : "bg-white text-gray-500 hover:bg-gray-50")}
                >
                  Receipt
                </button>
              </div>
            </div>
            {/* Days filter */}
            <div className="px-3 py-2 border-b">
              <Select value={String(pickerDays)} onValueChange={(v) => setPickerDays(Number(v) as 30 | 60 | 90)}>
                <SelectTrigger ><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">Last 30 Days</SelectItem>
                  <SelectItem value="60">Last 60 Days</SelectItem>
                  <SelectItem value="90">Last 90 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* Items list */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {pickerItems.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-10">
                  No {pickerTab === "bill" ? "bills" : "receipts"} in last {pickerDays} days
                </p>
              ) : pickerItems.map((item) => (
                <div key={item.id} className="bg-gray-50 rounded border border-gray-200 p-2 flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-mono text-blue-600 truncate">{item.docNo}</p>
                    <p className="text-[11px] text-gray-600 truncate" title={item.contact}>{item.contact}</p>
                    <p className="text-xs font-semibold text-gray-800">
                      {item.currency === "USD"
                        ? `$${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                        : `R${item.amount.toLocaleString()}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickerAdd(item.lineItemId, item.contact, item.currency, item.amount)}
                    disabled={item.isAdded}
                    title={item.isAdded ? "Already added" : "Add to approval"}
                    className={cn(
                      "shrink-0 mt-0.5 h-6 w-6 rounded flex items-center justify-center transition-colors",
                      item.isAdded
                        ? "bg-green-100 text-green-600 cursor-default"
                        : "bg-blue-50 text-blue-600 hover:bg-blue-100"
                    )}
                  >
                    {item.isAdded ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>{/* end body flex row */}

        {/* Footer */}
        <div className="px-5 py-4 border-t flex items-center justify-between">
          {isViewMode ? (
            <>
              {sc && (
                <Badge className={cn("flex items-center gap-1.5 px-3 py-1", sc.className)}>
                  {sc.icon} {sc.label}
                </Badge>
              )}
              <div className="flex gap-2">
                {(status === "Draft" || status === "Pending") && <Button variant="outline" size="sm" onClick={handleEditClick}>Edit</Button>}
                {(status === "Completed" || status === "Rejected") && <Button variant="outline" size="sm" onClick={handleCopyApproval}><Copy className="h-3.5 w-3.5 mr-1" /> Copy</Button>}
              </div>
            </>
          ) : (
            <>
              <input ref={attachInputRef} type="file" multiple className="hidden" onChange={handleAttachChange} />
              <Button variant="ghost" size="sm" className="text-blue-600" onClick={handleAttach}>
                <Paperclip className="h-3.5 w-3.5 mr-1" /> {attachedFiles.length > 0 ? `(${attachedFiles.length})` : ""}
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleSaveDraft}>Save Draft</Button>
                <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleRequest}>Request</Button>
              </div>
            </>
          )}
        </div>
      </div>
      </div>
      {internalPreviewBill && (
        <BillDetailModal
          open={!!internalPreviewBill}
          onOpenChange={(o) => { if (!o) setInternalPreviewBill(null) }}
          bill={internalPreviewBill}
          previewOnly
        />
      )}
      {internalPreviewReceipt && (
        <ReceiptDetailModal
          open={!!internalPreviewReceipt}
          onOpenChange={(o) => { if (!o) setInternalPreviewReceipt(null) }}
          receipt={internalPreviewReceipt}
          previewOnly
        />
      )}
    </>
  )
}

function RequiredMark() {
  return <span className="text-red-500">*</span>
}

/** Hybrid date picker: type freely in dd-MM-yyyy, or click the icon to pick. */
function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const parsed = parse(value, "dd-MM-yyyy", new Date())
  const selectedDate = isValid(parsed) ? parsed : undefined
  return (
    <div className="relative flex-1">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="dd-MM-yyyy"
        className="h-[30px] pr-9"
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
            aria-label="Open calendar"
          >
            <CalendarIcon className="h-4 w-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            selected={selectedDate}
            defaultMonth={selectedDate}
            onSelect={(d) => {
              if (d) onChange(format(d, "dd-MM-yyyy"))
              setOpen(false)
            }}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

function ApproverMultiSelect({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  const selected = value ? value.split(",").map((s) => s.trim()).filter(Boolean) : []
  const selectedSet = new Set(selected)
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [open])

  // Carry over any persisted approver that's no longer in the employee list.
  const orphan = selected.filter((n) => !options.includes(n))
  const allOptions = [...orphan, ...options]
  const q = query.trim().toLowerCase()
  const filtered = allOptions.filter((n) => !selectedSet.has(n) && (!q || n.toLowerCase().includes(q)))

  function add(name: string) {
    if (selectedSet.has(name)) return
    onChange([...selected, name].join(", "))
    setQuery("")
    inputRef.current?.focus()
  }
  function remove(name: string) {
    onChange(selected.filter((s) => s !== name).join(", "))
  }
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !query && selected.length > 0) {
      remove(selected[selected.length - 1])
    }
  }

  return (
    <div ref={containerRef} className="flex-1 relative">
      <div
        className="flex flex-wrap items-center gap-1 min-h-[30px] rounded-[5px] border border-[#ECEFF1] bg-transparent pl-[10px] pr-[8px] py-1 text-[14px] focus-within:ring-1 focus-within:ring-ring cursor-text"
        onClick={() => { inputRef.current?.focus(); setOpen(true) }}
      >
        {selected.map((name) => (
          <span key={name} className="inline-flex items-center gap-1 rounded-full border bg-gray-50 pl-1 pr-1.5 py-0.5 text-xs">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-gray-200">
              <UserIcon className="h-2.5 w-2.5 text-gray-600" />
            </span>
            <span>{name}</span>
            <button
              type="button"
              className="ml-0.5 text-gray-400 hover:text-gray-700"
              onClick={(e) => { e.stopPropagation(); remove(name) }}
              aria-label={`Remove ${name}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={selected.length ? "" : "Enter name"}
          className="flex-1 min-w-[100px] bg-transparent text-sm outline-none placeholder:text-gray-400"
        />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 rounded-md border bg-white shadow-md max-h-48 overflow-auto">
          {filtered.map((name) => (
            <button
              key={name}
              type="button"
              className="w-full text-left px-3 py-1.5 text-sm hover:bg-accent/40"
              onMouseDown={(e) => { e.preventDefault(); add(name) }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function formatPayrollAmount(amount: number, currency: "USD" | "KHR"): string {
  return currency === "USD"
    ? `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
    : `R${amount.toLocaleString()}`
}

function PayrollAmountChips({ payload }: { payload: PayrollApprovalPayload }) {
  const { currency, totalEarnings, totalDeductions, netSalary } = payload
  return (
    <>
      <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs">
        <span className="text-gray-500">Earnings</span>
        <span className="font-medium text-gray-800">{formatPayrollAmount(totalEarnings, currency)}</span>
      </span>
      <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs">
        <span className="text-gray-500">Deductions</span>
        <span className="font-medium text-gray-800">{formatPayrollAmount(totalDeductions, currency)}</span>
      </span>
      <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs">
        <span className="text-gray-500">Net Salary</span>
        <span className="font-medium text-gray-800">{formatPayrollAmount(netSalary, currency)}</span>
      </span>
    </>
  )
}

function PayrollBreakdownPanel({ payload }: { payload: PayrollApprovalPayload }) {
  const { employeeCount, currency, totalEarnings, totalDeductions, netSalary, breakdown } = payload
  const fmt = (n: number) => formatPayrollAmount(n, currency)
  return (
    <div className="border-t pt-4">
      <div className="rounded-md border">
        <div className="flex items-center justify-between bg-gray-50 px-3 py-2 border-b">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">No. of Employees</span>
          </div>
          <span className="text-sm font-medium text-gray-700">{employeeCount} Employees</span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-sm w-[50%]">Details</TableHead>
              <TableHead className="text-sm"></TableHead>
              <TableHead className="text-sm text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {breakdown.earnings.map((row, idx) => (
              <TableRow key={`e-${idx}`}>
                {idx === 0 && (
                  <TableCell rowSpan={breakdown.earnings.length + 1} className="text-xs align-top text-gray-700 font-medium">
                    Basic Salary and Allowances
                  </TableCell>
                )}
                <TableCell className="text-xs">{row.label}</TableCell>
                <TableCell className="text-xs text-right">{fmt(row.amount)}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="text-xs font-medium">Total</TableCell>
              <TableCell className="text-xs text-right font-medium text-green-600">{fmt(totalEarnings)}</TableCell>
            </TableRow>

            {breakdown.deductions.map((row, idx) => (
              <TableRow key={`d-${idx}`}>
                {idx === 0 && (
                  <TableCell rowSpan={breakdown.deductions.length + 1} className="text-xs align-top text-gray-700 font-medium">
                    Deductions
                  </TableCell>
                )}
                <TableCell className="text-xs">{row.label}</TableCell>
                <TableCell className="text-xs text-right">{fmt(row.amount)}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="text-xs font-medium">Total Deductions</TableCell>
              <TableCell className="text-xs text-right font-medium text-red-600">{fmt(totalDeductions)}</TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="text-xs font-medium text-gray-700">Net Salary</TableCell>
              <TableCell></TableCell>
              <TableCell className="text-xs text-right font-bold">{fmt(netSalary)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
