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
import { DatePicker } from "@/components/shared/DatePicker"
import { X, Maximize2, Minimize2, Paperclip, CheckCircle2, Clock, XCircle, FileText, Copy, Users, Trash2, UserIcon, CalendarIcon, Plus, Check, Hash, Tag, Wallet, User, MoreHorizontal, ListOrdered, Receipt as ReceiptIcon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useConfirmStore } from "@/stores/confirmStore"
import { subDays } from "date-fns"
import { nextApprovalDocNo, type Approval, type ApprovalLineItem, type PayrollApprovalPayload } from "@/lib/mockData/approvals.mock"
import { mockContacts } from "@/lib/mockData/contacts.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { cn, parseDDMMYYYY } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useAuthStore } from "@/stores/authStore"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { ApprovalSignatureTable } from "@/components/shared/ApprovalSignatureTable"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { ReceiptDetailModal } from "@/components/expenses/ReceiptDetailModal"
import type { Bill } from "@/types/bill.types"
import type { Receipt } from "@/types/receipt.types"

const statusConfig: Record<string, { icon: React.ReactNode; label: string; className: string }> = {
  Pending: { icon: <Clock className="h-4 w-4" />, label: "Pending Approval", className: "bg-yellow-100 text-yellow-700" },
  Approved: { icon: <CheckCircle2 className="h-4 w-4" />, label: "Approved", className: "bg-green-100 text-green-700" },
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
  onUpdate?: (approval: Approval) => void
  onDelete?: (id: string) => void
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

export function ApprovalDrawer({ open, onClose, approval, onSave, onUpdate, onDelete, startInEditMode = false, defaults }: ApprovalDrawerProps) {
  const debitPurposes = useActivePurposesByDirection("debit")
  const currentUserName = useAuthStore((s) => s.user?.name) ?? "Admin"
  // Administrators have full control over every request; other roles only over their own.
  const isAdmin = useAuthStore((s) => s.user?.role) === "Administrator"
  // Current Approval print-format settings — snapshotted onto new approvals at creation time.
  const fmtUseApprovalTable = useInvoiceSettingsStore((s) => s.useApprovalTableForApproval)
  const fmtBlocks = useInvoiceSettingsStore((s) => s.approvalBlocks)
  const fmtColumnLabels = useInvoiceSettingsStore((s) => s.approvalColumnLabels)
  const fmtSigners = useInvoiceSettingsStore((s) => s.approvalSigners)
  const fmtShowLogo = useInvoiceSettingsStore((s) => s.displayLogoOnApproval)
  const fmtShowDrafter = useInvoiceSettingsStore((s) => s.displayDrafterOnApproval)
  const showConfirm = useConfirmStore((s) => s.show)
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
  const isOwner = isAdmin || !approval?.ownerId || approval.ownerId === currentUserName
  const requestorName = approval?.requestor || currentUserName
  const initials = requestorName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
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

  function handlePrint() {
    window.print()
  }

  async function handleStatusChange(newStatus: ApprovalStatus) {
    if (!approval || !onUpdate) return
    if (newStatus === "Approved") {
      const confirmed = await showConfirm("Mark this approval as Approved? This cannot be undone.")
      if (!confirmed) return
    }
    const now = new Date()
    const approvedAt = `${String(now.getDate()).padStart(2,"0")}-${String(now.getMonth()+1).padStart(2,"0")}-${now.getFullYear()} ${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`
    onUpdate({
      ...approval,
      status: newStatus,
      approvedBy: newStatus === "Approved" ? currentUserName : undefined,
      approvedAt: newStatus === "Approved" ? approvedAt : undefined,
    })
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

  function handleSave() {
    if (!title.trim()) { toast.error("Title is required"); return }
    if (!requestType.trim()) { toast.error("Request Type is required"); return }
    if (!requestedDate.trim()) { toast.error("Requested Date is required"); return }
    if (!scheduledDate.trim()) { toast.error("Scheduled Date is required"); return }
    if (!approver.trim()) { toast.error("Approver is required"); return }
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
    const committedKHR = committedLineItems.reduce((s, i) => s + (i.amountKHR || 0), 0)
    const committedUSD = committedLineItems.reduce((s, i) => s + (i.amountUSD || 0), 0)
    // Total Amount is required — must resolve to a positive value.
    // Payroll draws its total from the payload; all other types from the line-item sum.
    const totalIsPositive = isPayroll
      ? (payrollPayload?.netSalary ?? 0) > 0
      : committedKHR > 0 || committedUSD > 0
    if (!totalIsPositive) { toast.error("Total Amount is required"); return }
    const now = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
    const computedDocumentType = requestType === "Payroll approval" ? "Payroll Approval"
      : requestType === "Bill approval" ? "Bill Approval"
      : requestType === "Expense approval" ? "Expense Approval"
      : requestType === "Approval(Cash Advances)" ? "Approval(Cash Advances)"
      : "Approval"
    const documentType = defaults?.documentTypeOverride || computedDocumentType
    const updatedApproval: Approval = {
      id: approval?.id ?? String(Date.now()),
      ownerId: approval?.ownerId ?? currentUserName,
      documentType,
      documentNo: approval?.documentNo ?? draftDocNo,
      title,
      subject: title,
      expensesKHR: committedKHR,
      expensesUSD: committedUSD,
      date: approval?.date ?? now,
      scheduledDate,
      requestor: approval?.requestor ?? currentUserName,
      requestType,
      requestedDate,
      approver,
      totalAmountKHR: committedKHR,
      totalAmountUSD: committedUSD,
      status: approval?.status ?? "Pending",
      description,
      lineItems: committedLineItems,
      attachments: [],
      payrollPayload: payrollPayload,
      // Freeze the print format at creation. Existing approvals keep their original snapshot
      // (edits don't re-snapshot); only brand-new approvals capture the current settings.
      printFormat: approval?.printFormat ?? {
        useApprovalTable: fmtUseApprovalTable,
        blocks: fmtBlocks,
        columnLabels: fmtColumnLabels,
        signers: fmtSigners,
        showLogo: fmtShowLogo,
        showDrafter: fmtShowDrafter,
      },
    }
    if (approval && onUpdate) {
      onUpdate(updatedApproval)
    } else if (onSave) {
      onSave(updatedApproval)
    }
    toast.success(approval ? "Approval updated" : "Approval saved")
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
        {/* Header — tab strip (per design concept) */}
        <div className="flex items-center justify-between px-4 border-b">
          {!isViewMode ? (
            <div className="flex items-center gap-1.5 border-b-2 border-[#0069B9] py-3 -mb-px">
              <CheckCircle2 className="h-4 w-4 text-[#0069B9]" />
              <span className="text-sm font-semibold text-[#0069B9]">Approval</span>
            </div>
          ) : <div className="py-2" />}
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => setIsMaximized(!isMaximized)}>
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
            {!isViewMode && (
              <span className="rounded border border-gray-200 px-1.5 py-0.5 text-[11px] font-medium text-gray-400">Esc</span>
            )}
            <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex min-h-0 relative">
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-w-0">

          {/* \u2500\u2500 VIEW MODE: V1-style layout (\u00a73.3) \u2500\u2500 */}
          {isViewMode && approval && (
            <>
              {/* 1. Requestor card */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-sm font-semibold shrink-0">
                    {initials}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {requestorName}
                      <span className="text-gray-400 font-normal ml-2 text-xs">{approval.requestedDate}</span>
                    </p>
                    <p className="text-xs text-gray-500">{approval.requestType}</p>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400"><MoreHorizontal className="h-4 w-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={handlePrint}>Print</DropdownMenuItem>
                    {isOwner && approval.status === "Pending" && (
                      <>
                        <DropdownMenuItem onClick={handleEditClick}>Edit</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600" onClick={() => { onDelete?.(approval.id); onClose() }}>Delete</DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* 2. Title */}
              <h2 className="text-2xl font-bold text-gray-900 leading-tight">{approval.title}</h2>

              {/* 3. Status pill */}
              {sc && (
                <Badge className={cn("flex items-center gap-1.5 px-3 py-1 w-fit text-xs", sc.className)}>
                  {sc.icon}{sc.label}
                </Badge>
              )}

              {/* 4. Metadata rows \u2014 icon-prefixed */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2">
                  <Hash className="h-4 w-4 text-gray-400 shrink-0" />
                  <span className="text-xs text-gray-500 w-32 shrink-0">Document No.</span>
                  <span className="text-sm font-mono text-gray-900">{approval.documentNo}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-gray-400 shrink-0" />
                  <span className="text-xs text-gray-500 w-32 shrink-0">Request Type</span>
                  <span className="text-sm text-blue-600">{approval.requestType}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
                  <span className="text-xs text-gray-500 w-32 shrink-0">Request Date</span>
                  <span className="text-sm text-gray-900">{approval.requestedDate}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
                  <span className="text-xs text-gray-500 w-32 shrink-0">Scheduled Date</span>
                  <span className="text-sm text-gray-900">{approval.scheduledDate}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-gray-400 shrink-0" />
                  <span className="text-xs text-gray-500 w-32 shrink-0">Total Amount</span>
                  <div className="flex gap-1.5 flex-wrap">
                    {isPayroll ? <PayrollAmountChips payload={payrollPayload!} /> : (
                      <>
                        {approval.totalAmountKHR > 0 && <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs"><span className="text-gray-500">KHR</span><span className="font-medium">R{approval.totalAmountKHR.toLocaleString()}</span></span>}
                        {approval.totalAmountUSD > 0 && <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs"><span className="text-gray-500">USD</span><span className="font-medium">${approval.totalAmountUSD.toLocaleString(undefined,{minimumFractionDigits:2})}</span></span>}
                        {approval.totalAmountKHR === 0 && approval.totalAmountUSD === 0 && <span className="text-sm text-gray-400">\u2014</span>}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-400 shrink-0" />
                  <span className="text-xs text-gray-500 w-32 shrink-0">Approver</span>
                  {approval.approver ? (
                    <div className="flex items-center gap-1.5">
                      <span className="h-5 w-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-semibold shrink-0">
                        {approval.approver.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase()}
                      </span>
                      <span className="text-sm text-gray-900">{approval.approver}</span>
                      <span className={cn("text-xs", approval.status === "Approved" ? "text-green-600" : "text-gray-500")}>
                        {approval.status === "Approved" ? "is approved" : "is pending"}
                      </span>
                    </div>
                  ) : <span className="text-sm italic text-gray-400">No approver assigned</span>}
                </div>
                {approval.status === "Approved" && approval.approvedBy && (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                    <span className="text-xs text-gray-500 w-32 shrink-0">Approved By</span>
                    <span className="text-sm text-gray-900">{approval.approvedBy} \u00b7 <span className="text-gray-500">{approval.approvedAt}</span></span>
                  </div>
                )}
              </div>

              {/* 5. Description */}
              <div className="pt-1">
                {approval.description
                  ? <p className="text-sm text-gray-700 whitespace-pre-line">{approval.description}</p>
                  : <p className="text-sm italic text-gray-400">No description</p>}
              </div>

              {/* 6. Payroll breakdown */}
              {isPayroll && payrollPayload && <PayrollBreakdownPanel payload={payrollPayload} />}

              {/* 7. Line-item cards \u2014 horizontal row, boxed (\u00a73.3 #6) */}
              {approval.lineItems.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-3">
                  {approval.lineItems.map(item => {
                    const CardIcon = item.id.startsWith("bill-") ? FileText
                      : item.id.startsWith("receipt-") ? ReceiptIcon
                      : ListOrdered
                    return (
                      <div key={item.id} className="rounded-lg border border-gray-200 p-4 bg-white w-[280px] min-h-[360px] flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <CardIcon className="h-4 w-4 text-gray-400 shrink-0" />
                          <span className="text-sm font-medium text-gray-900 truncate">{item.purposeAccount || "\u2014"}</span>
                        </div>
                        {item.contact && <p className="text-sm font-bold text-gray-900 mb-1 truncate">{item.contact}</p>}
                        {item.description && <p className="text-xs text-gray-600">{item.description}</p>}
                        {/* Spacer \u2014 pushes currency footer to bottom */}
                        <div className="mt-auto pt-3">
                          <div className="border-t border-dashed border-gray-200 pt-2 space-y-0.5">
                            {item.amountUSD > 0 && (
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-500">USD</span>
                                <span className="font-bold text-gray-900">{item.amountUSD.toLocaleString(undefined,{minimumFractionDigits:2})}</span>
                              </div>
                            )}
                            {item.amountKHR > 0 && (
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-500">KHR</span>
                                <span className="font-bold text-gray-900">R{item.amountKHR.toLocaleString()}</span>
                              </div>
                            )}
                            {item.amountUSD === 0 && item.amountKHR === 0 && (
                              <div className="flex justify-between text-xs"><span className="text-gray-400">\u2014</span></div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* 8. Screen-only APPROVED stamp (\u00a72 step 6, \u00a73.6) \u2014 V1 rubber-stamp style, top-right */}
              {approval.status === "Approved" && (
                <div className="pointer-events-none select-none absolute top-16 right-6" style={{ zIndex: 1 }}>
                  <span style={{
                    fontFamily: "Georgia, serif",
                    fontSize: 28,
                    fontWeight: 700,
                    color: "#D86B6B",
                    border: "2.5px solid #D86B6B",
                    borderRadius: 4,
                    padding: "2px 10px",
                    opacity: 0.35,
                    transform: "rotate(-12deg)",
                    display: "inline-block",
                    letterSpacing: 3,
                    textTransform: "uppercase",
                  }}>APPROVED</span>
                </div>
              )}
            </>
          )}

          {/* \u2500\u2500 CREATE / EDIT MODE \u2500\u2500 */}
          {!isViewMode && (
          <div className="space-y-4">
          {/* Title — large borderless ghost input */}
          <div className="border-b pb-3">
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Title"
              className="w-full border-none bg-transparent p-0 rounded-none text-[27px] !font-bold text-[#1b1b1b] placeholder:text-gray-300 placeholder:font-normal focus:outline-none"
            />
          </div>

          {/* Metadata rows — icon-led, borderless (per design concept) */}
          <div className="[&>div]:py-[10px] [&_span]:!font-medium [&_input]:!font-medium [&_button]:!font-medium [&_input::placeholder]:!font-medium">
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="text-sm text-gray-500 w-32 shrink-0">Document No.</span>
              <span className="text-sm font-mono text-gray-900">{draftDocNo}</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="text-sm text-gray-500 w-32 shrink-0">Requestor</span>
              <span className="text-sm text-gray-900">{approval?.requestor || currentUserName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="text-sm text-gray-500 w-32 shrink-0">Request Type <RequiredMark /></span>
              {defaults?.lockRequestType ? (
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
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="text-sm text-gray-500 w-32 shrink-0">Requested Date <RequiredMark /></span>
              <DateInput value={requestedDate} onChange={setRequestedDate} />
            </div>
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="text-sm text-gray-500 w-32 shrink-0">Scheduled Date <RequiredMark /></span>
              <DateInput value={scheduledDate} onChange={setScheduledDate} />
            </div>
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="text-sm text-gray-500 w-32 shrink-0">Total Amount <RequiredMark /></span>
              <div className="flex gap-2 flex-1 flex-wrap">
                {isPayroll ? (
                  <PayrollAmountChips payload={payrollPayload!} />
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 rounded bg-gray-50 px-2.5 py-1 text-sm">
                      <span className="text-gray-500">KHR</span>
                      <span className="font-medium text-gray-800">R{amountKHR.toLocaleString()}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-gray-50 px-2.5 py-1 text-sm">
                      <span className="text-gray-500">USD</span>
                      <span className="font-medium text-gray-800">${amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <User className="h-4 w-4 text-gray-400 shrink-0 mt-2" />
              <span className="text-sm text-gray-500 w-32 shrink-0 mt-2">Approver <RequiredMark /></span>
              <ApproverMultiSelect
                value={approver}
                onChange={setApprover}
                options={subscribedEmployees.map((e) => `${e.nameEn.given} ${e.nameEn.family}`.trim()).filter(Boolean)}
              />
            </div>
          </div>

          {/* Description — borderless */}
          <div className="border-t pt-4">
            <Textarea
              value={description}
              onChange={e => setDescription(e.target.value.slice(0, 200))}
              placeholder="Enter content or description..."
              rows={3}
              className="text-sm !border-0 px-0 shadow-none focus-visible:ring-0 resize-none"
              maxLength={200}
            />
            {/* Attached files — listed at the bottom of the description */}
            {attachedFiles.length > 0 && (
              <div className="mt-3 space-y-2">
                {attachedFiles.map((file, idx) => {
                  const ext = file.name.split(".").pop()?.toLowerCase() || ""
                  const isPdf = ext === "pdf"
                  const isImg = ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)
                  const badge = isPdf ? "bg-red-50 text-red-500" : isImg ? "bg-blue-50 text-blue-500" : "bg-gray-100 text-gray-500"
                  const size = file.size >= 1024 * 1024
                    ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                    : `${(file.size / 1024).toFixed(0)} KB`
                  return (
                    <div key={`${file.name}-${idx}`} className="flex items-center gap-3 rounded-lg border bg-white px-3 py-2.5">
                      <div className={cn("flex h-9 w-9 items-center justify-center rounded-md shrink-0", badge)}>
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-400">{size}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAttachedFiles(prev => prev.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-600 shrink-0"
                        aria-label={`Remove ${file.name}`}
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Payroll-specific: No. of Employees breakdown panel */}
          {isPayroll && payrollPayload && (
            <PayrollBreakdownPanel payload={payrollPayload} />
          )}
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
                            className="h-[30px] px-3 text-xs bg-[#0069B9] hover:bg-[#0057A0] !text-white"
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

        </div>

        </div>{/* end body flex row */}

        {/* Footer — secondary actions (Print/Edit/Delete) live in the ⋯ menu, not here.
            In view mode the footer only carries the primary CTA, so hide it entirely when there is none. */}
        {(!isViewMode || (isOwner && status === "Pending")) && (
          <div className="px-5 py-4 border-t flex items-center justify-between">
            {isViewMode ? (
              /* Right — primary CTA only */
              <div className="flex w-full justify-end">
                <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => handleStatusChange("Approved")}>Mark Approved</Button>
              </div>
            ) : (
              <>
                <input ref={attachInputRef} type="file" multiple className="hidden" onChange={handleAttachChange} />
                <Button variant="ghost" size="sm" className="text-blue-600" onClick={handleAttach}>
                  <Paperclip className="h-3.5 w-3.5 mr-1" /> {attachedFiles.length > 0 ? `(${attachedFiles.length})` : ""}
                </Button>
                <div className="flex gap-2">
                  <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>Save</Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      </div>
      {/* Print voucher moved to page level as #print-root sibling (§4.6 Option A) */}
      {false && approval && (
        <div style={{ display: 'none' }}>
          {/* 1. Company header band */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 16, paddingBottom: 12, borderBottom: "2px solid #000", marginBottom: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 40, color: "#0069B9", fontFamily: "serif", fontStyle: "italic", lineHeight: 1 }}>W</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>WeBOOKS Co., Ltd.</div>
              <div style={{ fontSize: 10, color: "#555" }}>#C168 Tela Office Building, Russian Blvd., Phnom Penh, Cambodia</div>
              <div style={{ fontSize: 10, color: "#555" }}>Tel: +855 23 900 534 · Tax ID: L001-222222222211111</div>
            </div>
          </div>

          {/* 2. Document title */}
          <div style={{ textAlign: "center", marginBottom: 8 }}>
            <div style={{ fontSize: 18, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>
              {approval.documentType === "Expense Approval" ? "PAYMENT / EXPENSE VOUCHER"
                : approval.documentType === "Bill Approval" ? "BILL APPROVAL VOUCHER"
                : approval.documentType === "Payroll Approval" ? "PAYROLL APPROVAL VOUCHER"
                : "APPROVAL VOUCHER"}
            </div>
            <div style={{ fontFamily: "monospace", fontSize: 10, color: "#555", marginTop: 2 }}>Document No.: {approval.documentNo}</div>
          </div>

          {/* 3. Metadata grid — two columns */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10, marginBottom: 8 }}>
            <tbody>
              <tr>
                <td style={{ padding: "3px 6px", width: "15%", color: "#555" }}>Title:</td>
                <td style={{ padding: "3px 6px", width: "35%", fontWeight: 600 }}>{approval.title}</td>
                <td style={{ padding: "3px 6px", width: "20%", color: "#555" }}>Requested Date:</td>
                <td style={{ padding: "3px 6px" }}>{approval.requestedDate}</td>
              </tr>
              <tr>
                <td style={{ padding: "3px 6px", color: "#555" }}>Requestor:</td>
                <td style={{ padding: "3px 6px" }}>{approval.requestor}</td>
                <td style={{ padding: "3px 6px", color: "#555" }}>Scheduled Date:</td>
                <td style={{ padding: "3px 6px" }}>{approval.scheduledDate}</td>
              </tr>
              <tr>
                <td style={{ padding: "3px 6px", color: "#555" }}>Request Type:</td>
                <td style={{ padding: "3px 6px" }}>{approval.requestType}</td>
                <td style={{ padding: "3px 6px", color: "#555" }}>Total (KHR):</td>
                <td style={{ padding: "3px 6px" }}>R{approval.totalAmountKHR.toLocaleString()}</td>
              </tr>
              <tr>
                <td style={{ padding: "3px 6px", color: "#555" }}>Approver:</td>
                <td style={{ padding: "3px 6px" }}>{approval.approver || "—"}</td>
                <td style={{ padding: "3px 6px", color: "#555" }}>Total (USD):</td>
                <td style={{ padding: "3px 6px" }}>${approval.totalAmountUSD.toLocaleString(undefined,{minimumFractionDigits:2})}</td>
              </tr>
              {approval.approvedBy && (
                <tr>
                  <td style={{ padding: "3px 6px", color: "#555" }}>Approved By:</td>
                  <td colSpan={3} style={{ padding: "3px 6px" }}>{approval.approvedBy} · {approval.approvedAt}</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* 4. Description */}
          <div style={{ border: "1px solid #ccc", padding: "6px 8px", marginBottom: 10, minHeight: 40, fontSize: 10 }}>
            <span style={{ color: "#555", marginRight: 6 }}>Description:</span>
            {approval.description || <span style={{ fontStyle: "italic", color: "#999" }}>— No description —</span>}
          </div>

          {/* 5. Line items table */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10, marginBottom: 14 }}>
            <thead>
              <tr style={{ background: "#F3F4F6" }}>
                <th style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "left", fontFamily: "sans-serif", fontWeight: 600 }}>No.</th>
                <th style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "left", fontFamily: "sans-serif", fontWeight: 600 }}>Purpose / Account</th>
                <th style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "left", fontFamily: "sans-serif", fontWeight: 600 }}>Contact</th>
                <th style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "left", fontFamily: "sans-serif", fontWeight: 600 }}>Description</th>
                <th style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "right", fontFamily: "sans-serif", fontWeight: 600 }}>KHR</th>
                <th style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "right", fontFamily: "sans-serif", fontWeight: 600 }}>USD</th>
              </tr>
            </thead>
            <tbody>
              {approval.lineItems.length === 0 ? (
                <tr><td colSpan={6} style={{ border: "1px solid #ccc", padding: "8px", textAlign: "center", color: "#999" }}>—</td></tr>
              ) : approval.lineItems.map((li, i) => (
                <tr key={li.id} style={{ breakInside: "avoid" }}>
                  <td style={{ border: "1px solid #ccc", padding: "5px 8px" }}>{i + 1}</td>
                  <td style={{ border: "1px solid #ccc", padding: "5px 8px" }}>{li.purposeAccount}</td>
                  <td style={{ border: "1px solid #ccc", padding: "5px 8px" }}>{li.contact || "—"}</td>
                  <td style={{ border: "1px solid #ccc", padding: "5px 8px" }}>{li.description}</td>
                  <td style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "right" }}>{li.amountKHR > 0 ? `R${li.amountKHR.toLocaleString()}` : ""}</td>
                  <td style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "right" }}>{li.amountUSD > 0 ? `$${li.amountUSD.toLocaleString(undefined,{minimumFractionDigits:2})}` : ""}</td>
                </tr>
              ))}
              {/* TOTAL row */}
              <tr style={{ fontWeight: 700 }}>
                <td colSpan={4} style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "right" }}>TOTAL</td>
                <td style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "right" }}>
                  {approval.totalAmountKHR > 0 ? `R${approval.totalAmountKHR.toLocaleString()}` : "R0"}
                </td>
                <td style={{ border: "1px solid #ccc", padding: "5px 8px", textAlign: "right" }}>
                  ${approval.totalAmountUSD.toLocaleString(undefined,{minimumFractionDigits:2})}
                </td>
              </tr>
            </tbody>
          </table>

          {/* 6. Signature block */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10, pageBreakInside: "avoid" }}>
            <thead>
              <tr>
                {["Requester", "1st Manager", "Acc. Manager", "BM HQ", "Reviewer"].map(h => (
                  <th key={h} style={{ border: "1px solid #ccc", padding: "5px 8px", fontWeight: 700, textAlign: "center", fontFamily: "sans-serif" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {[approval.requestor, "", approval.approver || "", "", ""].map((v, i) => (
                  <td key={i} style={{ border: "1px solid #ccc", padding: "8px", height: 64, verticalAlign: "top", fontSize: 10 }}>{v}</td>
                ))}
              </tr>
              <tr>
                {Array(5).fill(null).map((_, i) => (
                  <td key={i} style={{ border: "1px solid #ccc", padding: "4px 8px", fontSize: 9, color: "#555" }}>Date: __________</td>
                ))}
              </tr>
            </tbody>
          </table>

          {/* 7. Footer */}
          <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", fontSize: 9, color: "#9CA3AF", borderTop: "1px solid #e5e7eb", paddingTop: 6 }}>
            <span>Drafted by: {approval.requestor}</span>
            <span>Printed: {new Date().toLocaleDateString("en-GB").replace(/\//g, "-")} · Page 1 of 1</span>
          </div>
        </div>
      )}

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

/** App-standard single-date picker (stores dd-MM-yyyy). */
function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const iso = /^\d{2}-\d{2}-\d{4}$/.test(value) ? value.split("-").reverse().join("-") : ""
  return (
    <DatePicker
      value={iso}
      onChange={(v) => onChange(v ? v.split("-").reverse().join("-") : "")}
      className="w-40"
    />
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
        className="flex flex-wrap items-center gap-1 min-h-[30px] bg-transparent px-0 py-1 text-[14px] cursor-text"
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
      <span className="inline-flex items-center gap-1 rounded bg-gray-50 px-2.5 py-1 text-sm">
        <span className="text-gray-500">Earnings</span>
        <span className="font-medium text-gray-800">{formatPayrollAmount(totalEarnings, currency)}</span>
      </span>
      <span className="inline-flex items-center gap-1 rounded bg-gray-50 px-2.5 py-1 text-sm">
        <span className="text-gray-500">Deductions</span>
        <span className="font-medium text-gray-800">{formatPayrollAmount(totalDeductions, currency)}</span>
      </span>
      <span className="inline-flex items-center gap-1 rounded bg-gray-50 px-2.5 py-1 text-sm">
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
    <div>
      <div className="rounded-md border overflow-hidden">
        {/* Header band */}
        <div className="flex items-center justify-between bg-gray-100 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-700" />
            <span className="text-sm font-semibold text-gray-900">No. of Employees</span>
          </div>
          <span className="text-sm font-semibold text-gray-900">{employeeCount} Employees</span>
        </div>
        {/* Bordered grid table */}
        <table className="w-full table-fixed border-collapse text-sm text-gray-900 [&_td]:border [&_td]:border-[#ECEFF1] [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-[#ECEFF1] [&_th]:px-3 [&_th]:py-2">
          <thead>
            <tr className="bg-gray-100">
              <th colSpan={2} className="text-left !font-semibold text-gray-900">Details</th>
              <th className="w-[28%] text-right !font-semibold text-gray-900">Amount</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.earnings.map((row, idx) => (
              <tr key={`e-${idx}`}>
                {idx === 0 && (
                  <td rowSpan={breakdown.earnings.length + 1} className="w-[36%] align-top">
                    Basic Salary and Allowances
                  </td>
                )}
                <td>{row.label}</td>
                <td className="text-right">{fmt(row.amount)}</td>
              </tr>
            ))}
            <tr>
              <td className="!font-medium">Total</td>
              <td className="text-right !font-semibold !text-emerald-600">{fmt(totalEarnings)}</td>
            </tr>

            {breakdown.deductions.map((row, idx) => (
              <tr key={`d-${idx}`}>
                {idx === 0 && (
                  <td rowSpan={breakdown.deductions.length + 1} className="align-top">
                    Deductions
                  </td>
                )}
                <td>{row.label}</td>
                <td className="text-right">{fmt(row.amount)}</td>
              </tr>
            ))}
            <tr>
              <td className="!font-medium">Total Deductions</td>
              <td className="text-right !font-semibold !text-red-600">{fmt(totalDeductions)}</td>
            </tr>

            <tr>
              <td className="!font-medium">Net Salary</td>
              <td></td>
              <td className="text-right !font-bold">{fmt(netSalary)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
