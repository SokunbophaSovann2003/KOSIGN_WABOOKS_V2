"use client"

import { useEffect, useMemo, useState } from "react"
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
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { toast } from "@/lib/ui/app-toast"

export type CreditMethod = "Cash" | "Cheque" | "Transfer"

interface CreditConfirmationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  method: CreditMethod
  currency: "USD" | "KHR"
  outstandingAmount: number
  invoiceNo: string
  direction?: "credit" | "debit"
  onConfirm: (payload: { method: CreditMethod; date: string; amount: number; reference?: string; bank?: string }) => void
}

export function CreditConfirmationModal({
  open, onOpenChange, method, currency, outstandingAmount, invoiceNo, direction = "credit", onConfirm,
}: CreditConfirmationModalProps) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [amount, setAmount] = useState(0)
  const [reference, setReference] = useState("")
  const [bank, setBank] = useState("")

  useEffect(() => {
    if (!open) return
    setDate(new Date().toISOString().split("T")[0])
    setAmount(outstandingAmount)
    setReference("")
    setBank("")
  }, [open, outstandingAmount])

  const banks = useMemo(() => {
    const set = new Set<string>([...mockUSDAccounts, ...mockKHRAccounts].map((a) => a.bank))
    return Array.from(set).sort()
  }, [])

  function handleSave() {
    if (amount <= 0) { toast.error("Amount must be greater than 0"); return }
    if (amount > outstandingAmount) { toast.error("Amount cannot exceed outstanding balance"); return }
    if (method === "Cheque") {
      if (!bank.trim()) { toast.error("Bank is required"); return }
      if (!reference.trim()) { toast.error("Cheque No. is required"); return }
    }
    onConfirm({ method, date, amount, reference: reference || undefined, bank: bank || undefined })
    onOpenChange(false)
  }

  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{direction === "debit" ? "Pay" : "Receive"} by {method} ({currency})</DialogTitle>
          <p className="text-xs text-gray-500">
            {direction === "debit" ? "Bill" : "Invoice"} {invoiceNo} — Outstanding: {sym}{outstandingAmount.toLocaleString(undefined, { minimumFractionDigits: dec })}
          </p>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label className="text-sm">Credit Date <span className="text-red-500">*</span></Label>
            <DatePicker value={date} onChange={setDate} />
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label className="text-sm">Amount <span className="text-red-500">*</span></Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="text-right"
              min={0}
              step={currency === "USD" ? "0.01" : "1"}
            />
          </div>
          {method === "Cheque" && (
            <>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Bank <span className="text-red-500">*</span></Label>
                <Select value={bank} onValueChange={setBank}>
                  <SelectTrigger ><SelectValue placeholder="Select bank" /></SelectTrigger>
                  <SelectContent>
                    {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Cheque No. <span className="text-red-500">*</span></Label>
                <Input value={reference} onChange={(e) => setReference(e.target.value)}  placeholder="e.g. 12345678" />
              </div>
            </>
          )}
          {method === "Transfer" && (
            <>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Bank</Label>
                <Input value={bank} onChange={(e) => setBank(e.target.value)}  placeholder="e.g. ACLEDA Bank" />
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Reference No.</Label>
                <Input value={reference} onChange={(e) => setReference(e.target.value)}  placeholder="Transaction ID" />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
