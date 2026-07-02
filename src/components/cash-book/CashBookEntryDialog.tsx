"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { AttachExpenseDialog, type AttachedExpenseSelection } from "@/components/cash-book/AttachExpenseDialog"
import { NameInput, type NameMode } from "@/components/shared/NameInput"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { recordCashBookWithAdvanceMirror, isAdvanceLinkedPurpose, applyCashBookContactBalance, applyExpenseAttachmentStatus } from "@/lib/utils/cashFlowLink"
import { useCashBookStore } from "@/stores/cashBookStore"
import type { Currency } from "@/types/common"
import type { CashBookEntry } from "@/types/cashBook.types"
import { format } from "date-fns"
import { toast } from "@/lib/ui/app-toast"
import { FileText, X, ImageIcon } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currency: Currency
  editing?: CashBookEntry | null
  initialType?: "credit" | "debit"
}

interface FormState {
  entryType: "credit" | "debit"
  date: string
  amount: string
  nameMode: NameMode
  contactName: string
  contactId: string
  description: string
  purposeAccount: string
  advanceLedgerId: string
  proofFiles: File[]
  attachedExpense: CashBookEntry["attachedExpense"]
}

const INITIAL: FormState = {
  entryType: "credit",
  date: format(new Date(), "yyyy-MM-dd"),
  amount: "",
  nameMode: "manual",
  contactName: "",
  contactId: "",
  description: "",
  purposeAccount: "",
  advanceLedgerId: "",
  proofFiles: [],
  attachedExpense: undefined,
}

export function CashBookEntryDialog({ open, onOpenChange, currency, editing, initialType }: Props) {
  const [form, setForm] = useState<FormState>(INITIAL)
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const purposes = useActivePurposesByDirection(form.entryType)
  const ledgers = useCashAdvancesStore((s) => s.ledgers)
    .filter((l) => l.currency === currency && (l.isActive || (editing?.linkedAdvanceLedgerId === l.id)))
  const updateEntry = useCashBookStore((s) => s.updateEntry)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        entryType: editing.entryType === "credit" ? "credit" : "debit",
        date: editing.date ?? format(new Date(), "yyyy-MM-dd"),
        amount: String(editing.credit || editing.debit || ""),
        nameMode: "manual",
        contactName: editing.contactName ?? "",
        contactId: editing.contactId ?? "",
        description: editing.description,
        purposeAccount: editing.purposeAccount ?? "",
        advanceLedgerId: editing.linkedAdvanceLedgerId ?? "",
        proofFiles: [],
        attachedExpense: editing.attachedExpense,
      })
    } else {
      setForm({ ...INITIAL, date: format(new Date(), "yyyy-MM-dd"), entryType: initialType ?? "credit" })
    }
  }, [open, editing, initialType])

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  const requiresLedger = useMemo(
    () => isAdvanceLinkedPurpose(form.purposeAccount),
    [form.purposeAccount],
  )

  const handleExpenseSelected = (e: AttachedExpenseSelection) => {
    setForm((f) => ({
      ...f,
      proofFiles: [],
      attachedExpense: { kind: e.kind, id: e.id, documentNo: e.documentNo },
      contactName: f.contactName || e.contactName,
      purposeAccount: f.purposeAccount || e.purposeAccount,
      description: f.description || e.description,
      amount: f.amount || String(e.amount),
    }))
    toast.success(`Attached ${e.kind === "receipt" ? "Receipt" : "Bill"} ${e.documentNo}`)
  }

  const handleSave = () => {
    const amount = parseFloat(form.amount)
    if (!form.date) return toast.error("Date is required")
    if (!form.purposeAccount) return toast.error("Purpose / Account is required")
    if (isNaN(amount) || amount <= 0) return toast.error("Amount must be greater than 0")
    if (requiresLedger && !form.advanceLedgerId) {
      return toast.error("Pick an Advances Ledger for this purpose")
    }

    const attachments = form.proofFiles.length > 0
      ? form.proofFiles.map((f) => f.name)
      : undefined

    if (editing) {
      // Reverse old AR/AP adjustment if old entry had a contact
      if (editing.contactId) {
        const oldAmount = editing.credit || editing.debit
        applyCashBookContactBalance(editing.contactId, editing.entryType as "credit" | "debit", oldAmount, "reverse")
      }
      // Apply new AR/AP adjustment if new form has a contact
      if (form.contactId) {
        applyCashBookContactBalance(form.contactId, form.entryType, amount, "apply")
      }
      // Reverse old bill status if old expense attachment changed or removed
      const oldExp = editing.attachedExpense
      const newExp = form.attachedExpense
      if (oldExp && (!newExp || newExp.id !== oldExp.id)) {
        applyExpenseAttachmentStatus(oldExp.kind, oldExp.id, "reverse")
      }
      // Apply new bill status if new expense attachment added or changed
      if (newExp && (!oldExp || newExp.id !== oldExp.id)) {
        applyExpenseAttachmentStatus(newExp.kind, newExp.id, "apply")
      }
      updateEntry(editing.id, {
        date: form.date,
        description: form.description.trim(),
        contactName: form.contactName.trim() || undefined,
        contactId: form.contactId || undefined,
        purposeAccount: form.purposeAccount,
        entryType: form.entryType,
        debit: form.entryType === "debit" ? amount : 0,
        credit: form.entryType === "credit" ? amount : 0,
        attachments,
        attachedExpense: form.attachedExpense,
      })
      toast.success("Entry updated")
    } else {
      // Apply AR/AP on new entry if a contact was selected
      if (form.contactId) {
        applyCashBookContactBalance(form.contactId, form.entryType, amount, "apply")
      }
      // Mark bill as Paid on new entry
      if (form.attachedExpense) {
        applyExpenseAttachmentStatus(form.attachedExpense.kind, form.attachedExpense.id, "apply")
      }
      recordCashBookWithAdvanceMirror(
        {
          date: form.date,
          description: form.description.trim(),
          contactName: form.contactName.trim() || undefined,
          contactId: form.contactId || undefined,
          purposeAccount: form.purposeAccount,
          entryType: form.entryType,
          amount,
          currency,
          attachments,
          attachedExpense: form.attachedExpense,
        },
        requiresLedger ? form.advanceLedgerId : undefined,
      )
      toast.success(requiresLedger ? "Entry saved & mirrored to Cash Advances" : "Entry saved")
    }

    onOpenChange(false)
  }

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit" : "Add"} Cash {form.entryType === "credit" ? "Credit" : "Debit"} ({currency})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">

          <FormRow label="Date" required>
            <DatePicker
              value={form.date}
              onChange={(v) => update("date", v)}
            />
          </FormRow>

          <FormRow label="Amount" required>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                {currency === "USD" ? "$" : "R"}
              </span>
              <Input
                type="number"
                step={currency === "USD" ? "0.01" : "1"}
                min="0"
                placeholder="0.00"
                className="pl-7"
                value={form.amount}
                onChange={(e) => update("amount", e.target.value)}
              />
            </div>
          </FormRow>

          <FormRow label="Name">
            <NameInput
              mode={form.nameMode}
              onModeChange={(m) => update("nameMode", m)}
              value={form.contactName}
              onManualChange={(v) => update("contactName", v)}
              contactId={form.contactId}
              onContactSelect={(id, name) => setForm((f) => ({ ...f, contactId: id, contactName: name }))}
            />
          </FormRow>

          <FormRow label="Purpose / Account" required>
            <Select
              value={form.purposeAccount}
              onValueChange={(v) => update("purposeAccount", v)}
            >
              <SelectTrigger><SelectValue placeholder="Select purpose" /></SelectTrigger>
              <SelectContent>
                {purposes.map((p) => (
                  <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormRow>

          {requiresLedger && (
            <FormRow label="Advances Ledger" required>
              <Select
                value={form.advanceLedgerId}
                onValueChange={(v) => update("advanceLedgerId", v)}
              >
                <SelectTrigger><SelectValue placeholder="Pick a ledger" /></SelectTrigger>
                <SelectContent>
                  {ledgers.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-gray-400">No {currency} ledgers</div>
                  ) : ledgers.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormRow>
          )}

          <FormRow label="Description">
            <Textarea
              rows={2}
              placeholder="Please input the details."
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
            />
          </FormRow>

          <FormRow label="Proof">
            <div className="space-y-2">
              <div className="flex items-center gap-6">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const picked = e.target.files?.[0]
                    if (!picked) return
                    setForm((f) => ({ ...f, proofFiles: [picked], attachedExpense: undefined }))
                    toast.success("File attached")
                    e.target.value = ""
                  }}
                />
                <button
                  type="button"
                  className="text-sm font-semibold text-blue-600 underline-offset-2 hover:underline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Attach from PC
                </button>
                {form.entryType === "debit" && (
                  <button
                    type="button"
                    className="text-sm font-semibold text-blue-600 underline-offset-2 hover:underline"
                    onClick={() => setExpenseDialogOpen(true)}
                  >
                    Attach from Expenses
                  </button>
                )}
              </div>

              {form.proofFiles.length > 0 && (
                <span className="inline-flex items-center gap-2 text-blue-600 text-sm">
                  <ImageIcon className="h-4 w-4 shrink-0 text-blue-400" />
                  <span className="truncate max-w-[150px]">{form.proofFiles[0].name}</span>
                  <span className="shrink-0 text-gray-500 text-xs">({formatFileSize(form.proofFiles[0].size)})</span>
                  <button
                    type="button"
                    onClick={() => {
                      update("proofFiles", [])
                      toast.success("File removed")
                    }}
                    className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-blue-500 text-white hover:bg-blue-600"
                    aria-label="Remove file"
                  >
                    <X className="h-3 w-3" strokeWidth={3} />
                  </button>
                </span>
              )}

              {form.attachedExpense && (
                <div className="inline-flex items-center gap-2 text-sm bg-amber-50 border border-amber-200 rounded px-2 py-1 w-fit">
                  <FileText className="h-3.5 w-3.5 text-amber-600" />
                  <span className="font-mono text-amber-700">{form.attachedExpense.documentNo}</span>
                  <span className="text-xs text-gray-500">
                    ({form.attachedExpense.kind === "receipt" ? "Receipt" : "Bill"})
                  </span>
                  <button
                    type="button"
                    onClick={() => update("attachedExpense", undefined)}
                    className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-amber-500 text-white hover:bg-amber-600"
                    aria-label="Remove attached expense"
                  >
                    <X className="h-3 w-3" strokeWidth={3} />
                  </button>
                </div>
              )}
            </div>
          </FormRow>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>
            {editing ? "Update" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AttachExpenseDialog
      open={expenseDialogOpen}
      onOpenChange={setExpenseDialogOpen}
      currency={currency}
      onSelect={handleExpenseSelected}
      restrictTo="receipt"
    />
    </>
  )
}

function FormRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[150px_1fr] items-start gap-3">
      <Label className="text-sm font-medium text-gray-700 pt-2">
        {label} {required && <span className="text-red-500">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
