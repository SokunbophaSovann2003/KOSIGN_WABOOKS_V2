"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { NameInput, type NameMode } from "@/components/shared/NameInput"
import { recordAdvanceWithCashBookMirror } from "@/lib/utils/cashFlowLink"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { format } from "date-fns"
import { toast } from "@/lib/ui/app-toast"
import type { CashAdvanceLedger, CashAdvanceTransaction } from "@/types/cashAdvances.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  ledger: CashAdvanceLedger
  editing?: CashAdvanceTransaction
}

interface FormState {
  date: string
  nameMode: NameMode
  name: string
  contactId: string
  amount: string
  purposeAccount: string
  description: string
}

const INITIAL: FormState = {
  date: format(new Date(), "yyyy-MM-dd"),
  nameMode: "manual",
  name: "",
  contactId: "",
  amount: "",
  purposeAccount: "",
  description: "",
}

export function CashAdvanceTxDialog({ open, onOpenChange, ledger, editing }: Props) {
  const isEdit = !!editing
  const [form, setForm] = useState<FormState>(INITIAL)
  const txType = editing?.type ?? "Debit"
  const purposes = useActivePurposesByDirection(txType === "Debit" ? "debit" : "credit")
  const updateTransaction = useCashAdvancesStore((s) => s.updateTransaction)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        date: editing.date,
        nameMode: "manual",
        name: editing.name,
        contactId: "",
        amount: String(editing.amount),
        purposeAccount: editing.purposeAccount ?? "",
        description: editing.description ?? "",
      })
    } else {
      setForm({ ...INITIAL, date: format(new Date(), "yyyy-MM-dd") })
    }
  }, [open, editing])

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  const handleSave = () => {
    const amount = parseFloat(form.amount)
    if (!form.date) return toast.error("Date is required")
    if (isNaN(amount) || amount <= 0) return toast.error("Amount must be greater than 0")

    if (isEdit && editing) {
      updateTransaction(ledger.id, editing.id, {
        date: form.date,
        name: form.name.trim(),
        amount,
        purposeAccount: form.purposeAccount.trim(),
        description: form.description.trim(),
      })
      toast.success(
        editing.linkedCashBookEntryId
          ? "Transaction updated & Cash Book synced"
          : "Transaction updated",
      )
      onOpenChange(false)
      return
    }

    recordAdvanceWithCashBookMirror(
      ledger.id,
      {
        date: form.date,
        name: form.name.trim(),
        amount,
        type: txType,
        purposeAccount: form.purposeAccount.trim() || undefined,
        description: form.description.trim() || undefined,
      },
      true,
    )

    toast.success("Transaction saved & mirrored to Cash Book")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit" : "Add"} Advances {txType === "Credit" ? "Credit" : "Debit"} ({ledger.currency})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <FormRow label="Date" required>
            <DatePicker value={form.date} onChange={(v) => update("date", v)} />
          </FormRow>

          <FormRow label="Name">
            <NameInput
              mode={form.nameMode}
              onModeChange={(m) => update("nameMode", m)}
              value={form.name}
              onManualChange={(v) => update("name", v)}
              contactId={form.contactId}
              onContactSelect={(id, name) => setForm((f) => ({ ...f, contactId: id, name }))}
            />
          </FormRow>

          <FormRow label="Amount" required>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                {ledger.currency === "USD" ? "$" : "R"}
              </span>
              <Input
                type="number"
                step={ledger.currency === "USD" ? "0.01" : "1"}
                min="0"
                placeholder="0.00"
                className="pl-7"
                value={form.amount}
                onChange={(e) => update("amount", e.target.value)}
              />
            </div>
          </FormRow>

          <FormRow label="Purpose / Account">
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

          <FormRow label="Description">
            <Textarea
              rows={2}
              placeholder="Please input the details."
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
            />
          </FormRow>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FormRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[170px_1fr] items-start gap-3">
      <Label className="text-sm font-medium text-gray-700 pt-2">
        {label} {required && <span className="text-red-500">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}

