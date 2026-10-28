"use client"

import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { toast } from "sonner"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockBankTransactions, saveBankTransactions, type BankTransaction } from "@/lib/mockData/bankTransactions.mock"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currency: "USD" | "KHR"
  /** Pre-existing transaction to edit. If absent, creates a new one. */
  editing?: BankTransaction
  onSaved?: (txn: BankTransaction) => void
}

function todayDDMMYYYY(): string {
  const d = new Date()
  const dd = String(d.getDate()).padStart(2, "0")
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  return `${dd}-${mm}-${d.getFullYear()}`
}

function nowHHMMSS(): string {
  const d = new Date()
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((n) => String(n).padStart(2, "0"))
    .join(":")
}

export function ManualTransactionDialog({ open, onOpenChange, currency, editing, onSaved }: Props) {
  const accounts: BankAccount[] = useMemo(
    () => (currency === "USD" ? mockUSDAccounts : mockKHRAccounts),
    [currency],
  )
  const banks = useMemo(() => Array.from(new Set(accounts.map((a) => a.bank))).sort(), [accounts])

  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const [bank, setBank] = useState("")
  const [accountNo, setAccountNo] = useState("")
  const [type, setType] = useState<"credit" | "debit">("credit")
  const [amount, setAmount] = useState("")
  const [balance, setBalance] = useState("")
  const [remarks, setRemarks] = useState("")
  useEffect(() => {
    if (!open) return
    if (editing) {
      setDate(editing.date)
      setTime(editing.time || nowHHMMSS())
      setBank(editing.bank)
      setAccountNo(editing.accountNo)
      setType(editing.deposit > 0 ? "credit" : "debit")
      setAmount(String(editing.deposit > 0 ? editing.deposit : editing.withdrawal))
      setBalance(String(editing.balance || ""))
      setRemarks(editing.remarks || "")
    } else {
      setDate(todayDDMMYYYY())
      setTime(nowHHMMSS())
      setBank("")
      setAccountNo("")
      setType("credit")
      setAmount("")
      setBalance("")
      setRemarks("")
    }
  }, [open, editing])

  const accountsForBank = useMemo(
    () => accounts.filter((a) => a.bank === bank),
    [accounts, bank],
  )

  const handleSave = () => {
    const numAmount = parseFloat(amount)
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      toast.error("Amount must be greater than 0")
      return
    }
    if (!bank) {
      toast.error("Please select a bank")
      return
    }
    const account = accounts.find((a) => a.accountNo === accountNo && a.bank === bank)
    if (!account) {
      toast.error("Please select an account")
      return
    }
    const numBalance = balance === "" ? account.balance + (type === "credit" ? numAmount : -numAmount) : parseFloat(balance)

    if (editing) {
      // Edit mode: mutate the existing transaction
      const target = mockBankTransactions.find((t) => t.id === editing.id)
      if (target) {
        target.date = date
        target.time = time
        target.bank = bank
        target.accountNo = accountNo
        target.accountNickname = account.accountNickname
        target.deposit = type === "credit" ? numAmount : 0
        target.withdrawal = type === "debit" ? numAmount : 0
        target.balance = numBalance
        target.remarks = remarks
      }
      saveBankTransactions()
      toast.success("Transaction updated")
      onSaved?.(target!)
      onOpenChange(false)
      return
    }

    const newTxn: BankTransaction = {
      id: `bt-${Date.now()}`,
      date,
      time,
      bank,
      accountNo,
      accountType: account.accountType,
      accountNickname: account.accountNickname,
      deposit: type === "credit" ? numAmount : 0,
      withdrawal: type === "debit" ? numAmount : 0,
      balance: numBalance,
      remarks,
      memo: "",
      currency,
      inputType: "manual",
    }
    mockBankTransactions.unshift(newTxn)
    saveBankTransactions()

    const sym = currency === "USD" ? "$" : "R"
    const formatted = currency === "USD"
      ? numAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })
      : numAmount.toLocaleString()
    toast.success(`Manual ${type} recorded · ${sym}${formatted}`)
    onSaved?.(newTxn)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Transaction" : "Manual Transaction Registration"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label htmlFor="mt-date" className="text-sm">Date <span className="text-red-500">•</span></Label>
            <Input id="mt-date" type="date" value={
              // dd-mm-yyyy → yyyy-mm-dd for HTML date input
              /^\d{2}-\d{2}-\d{4}$/.test(date) ? date.split("-").reverse().join("-") : date
            } onChange={(e) => {
              const [y, m, d] = e.target.value.split("-")
              setDate(d && m && y ? `${d}-${m}-${y}` : e.target.value)
            }} />
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label htmlFor="mt-time" className="text-sm">Time <span className="text-red-500">•</span></Label>
            <Input id="mt-time" value={time} onChange={(e) => setTime(e.target.value)} placeholder="HH:MM:SS" />
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label htmlFor="mt-bank" className="text-sm">Bank <span className="text-red-500">•</span></Label>
            <Select value={bank} onValueChange={(v) => { setBank(v); setAccountNo("") }}>
              <SelectTrigger id="mt-bank"><SelectValue placeholder="Please select a bank" /></SelectTrigger>
              <SelectContent>
                {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label htmlFor="mt-acc" className="text-sm">Account No. <span className="text-red-500">•</span></Label>
            <Select value={accountNo} onValueChange={setAccountNo} disabled={!bank}>
              <SelectTrigger id="mt-acc"><SelectValue placeholder="Please select an account." /></SelectTrigger>
              <SelectContent>
                {accountsForBank.map((a) => (
                  <SelectItem key={a.id} value={a.accountNo}>{a.accountNo} · {a.accountNickname}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label className="text-sm">Type <span className="text-red-500">•</span></Label>
            <RadioGroup value={type} onValueChange={(v) => setType(v as "credit" | "debit")} className="flex gap-6">
              <div className="flex items-center gap-2"><RadioGroupItem value="credit" id="mt-credit" /><Label htmlFor="mt-credit" className="font-normal cursor-pointer">Credit</Label></div>
              <div className="flex items-center gap-2"><RadioGroupItem value="debit" id="mt-debit" /><Label htmlFor="mt-debit" className="font-normal cursor-pointer">Debit</Label></div>
            </RadioGroup>
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label htmlFor="mt-amount" className="text-sm">Amount <span className="text-red-500">•</span></Label>
            <Input id="mt-amount" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label htmlFor="mt-balance" className="text-sm">Balance</Label>
            <Input id="mt-balance" type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="Auto" />
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-3">
            <Label htmlFor="mt-remarks" className="text-sm">Remarks</Label>
            <Input id="mt-remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
