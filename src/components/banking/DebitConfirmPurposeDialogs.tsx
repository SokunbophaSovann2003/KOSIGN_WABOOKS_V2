"use client"

import { useState, useMemo, useEffect } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Info } from "lucide-react"
import { toast } from "sonner"
import { ContactCombobox } from "@/components/shared/ContactCombobox"
import { mockLoans } from "@/lib/mockData/loans.mock"
import { mockTimeDeposits } from "@/lib/mockData/timeDeposits.mock"
import { mockCashAdvances } from "@/lib/mockData/cashAdvances.mock"
import { mockBankTransactions } from "@/lib/mockData/bankTransactions.mock"
import { mockProjects } from "@/lib/mockData/projects.mock"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useBankAutoMatchStore } from "@/stores/bankAutoMatchStore"
import { PurposeGroupsList, BulkFieldRow, type PurposeGroupDef } from "@/components/banking/CreditConfirmPurposeDialogs"
import type { ConfirmOverrides } from "@/components/banking/CreditConfirmPurposeDialogs"
import { cn } from "@/lib/utils"

export type DebitPurposeType =
  | "ap-paid"
  | "advance-paid"
  | "loan-repayment"
  | "deposit-investment"
  | "interest-paid"
  | "transfer-between-accounts"
  | "withdrawal-to-cashbook"
  | "cash-out-to-cash-advances"
  | "other-transactions"

const DEBIT_PURPOSE_GROUPS = [
  {
    label: "A/P Payments",
    items: [
      { key: "ap-paid" as DebitPurposeType, label: "A/P Paid" },
      { key: "advance-paid" as DebitPurposeType, label: "Advance Paid" },
    ],
  },
  {
    label: "Banking Transactions",
    items: [
      { key: "loan-repayment" as DebitPurposeType, label: "Loan Repayment" },
      { key: "deposit-investment" as DebitPurposeType, label: "Deposit Investment" },
      { key: "interest-paid" as DebitPurposeType, label: "Interest Paid" },
      { key: "transfer-between-accounts" as DebitPurposeType, label: "Transfer between My Accounts" },
    ],
  },
  {
    label: "Cash Withdrawal",
    items: [
      { key: "withdrawal-to-cashbook" as DebitPurposeType, label: "Withdrawal to Cash Book" },
      { key: "cash-out-to-cash-advances" as DebitPurposeType, label: "Cash out to Cash Advances" },
    ],
  },
  {
    label: "Other Transactions",
    items: [
      { key: "other-transactions" as DebitPurposeType, label: "Other Transactions" },
    ],
  },
]

// ── Shared helpers ───────────────────────────────────────────────────────────
function FieldRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] items-center gap-3">
      <Label className="text-sm text-left">
        {label}{required && <span className="text-red-500 ml-0.5">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}

function AmountInput({ value, onChange, sym }: { value: string; onChange: (v: string) => void; sym?: string }) {
  return (
    <div className="relative">
      {sym && <span className="absolute left-2.5 top-2 text-sm text-gray-500">{sym}</span>}
      <Input
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
        className={cn("h-[30px]", sym && "pl-6")}
      />
    </div>
  )
}

function TxnHeader({ date, accountNo, remarks, amount, sym, dec, color = "blue" }: {
  date?: string; accountNo?: string; remarks?: string
  amount?: number; sym: string; dec: number
  color?: "blue" | "red"
}) {
  if (!date && !accountNo) return null
  return (
    <div className="bg-gray-50 rounded-lg px-4 py-3 flex items-start justify-between gap-4">
      <div>
        <div className="text-xs text-gray-400 mb-0.5">{date}</div>
        <div className="text-sm font-medium text-gray-800">{accountNo}</div>
      </div>
      <div className="text-right shrink-0">
        {remarks && <div className="text-xs text-gray-500 mb-0.5 max-w-[260px] text-right">{remarks}</div>}
        {amount !== undefined && (
          <div className={`text-base font-bold ${color === "red" ? "text-red-600" : "text-blue-600"}`}>
            {sym}{amount.toLocaleString(undefined, { minimumFractionDigits: dec })}
          </div>
        )}
      </div>
    </div>
  )
}

// ── A/P Paid Dialog ──────────────────────────────────────────────────────────
function ApPaidDialog({
  open, onOpenChange, debitAmount, currency, accountNo, date, remarks, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  debitAmount?: number; currency: "USD" | "KHR"
  accountNo?: string; date?: string; remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [taxId, setTaxId] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")
  const [discount, setDiscount] = useState("")
  const [autoMatch, setAutoMatch] = useState(false)

  const { getRule, setRule } = useBankAutoMatchStore()

  useEffect(() => {
    if (!open || !accountNo) return
    const rule = getRule(accountNo)
    if (rule && !contactId) { setContactId(rule.contactId); setContactName(rule.contactName) }
  }, [open, accountNo]) // eslint-disable-line react-hooks/exhaustive-deps

  const paid = useMemo(() => {
    if (debitAmount === undefined) return undefined
    const f = parseFloat(fee) || 0
    const d = parseFloat(discount) || 0
    return Math.max(0, debitAmount - f - d)
  }, [debitAmount, fee, discount])

  function reset() {
    setContactId(""); setContactName(""); setTaxId("")
    setDescription(""); setFee(""); setDiscount(""); setAutoMatch(false)
  }

  function handleSave() {
    if (!contactId) { toast.error("Name is required"); return }
    if (autoMatch && accountNo) setRule(accountNo, { contactId, contactName })
    onConfirm({
      fromContactId: contactId,
      fromName: contactName,
      purpose: "A/P Paid",
      description,
      fee: parseFloat(fee) || 0,
      discount: parseFloat(discount) || 0,
      received: paid,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>A/P Paid</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Name" required>
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <ContactCombobox
                  value={contactId}
                  onSelect={(c) => { setContactId(c.id); setContactName(c.displayName); setTaxId(c.taxId || "") }}
                  placeholder="Search Contacts name"
                />
              </div>
              <span className="text-sm text-blue-600 whitespace-nowrap shrink-0">Tax ID: {taxId}</span>
            </div>
          </FieldRow>
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please input the details."  />
          </FieldRow>
          <div className="bg-gray-50 rounded-lg px-4 py-3 flex items-center gap-2">
            <span className="text-sm text-gray-600 whitespace-nowrap">Fee(+)</span>
            <Input type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} className="flex-1 min-w-0 bg-white text-right" placeholder="0.00" />
            <span className="text-sm text-gray-600 whitespace-nowrap">Discount(-)</span>
            <Input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} className="flex-1 min-w-0 bg-white text-right" placeholder="0.00" />
            <span className="text-sm text-gray-600 whitespace-nowrap">Paid</span>
            <Input
              type="text"
              value={paid !== undefined ? `${sym}${paid.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}` : ""}
              readOnly
              className="flex-1 min-w-0 bg-gray-100 cursor-default text-right"
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="ap-auto" checked={autoMatch} onCheckedChange={(v) => setAutoMatch(v === true)} />
            <Label htmlFor="ap-auto" className="text-sm cursor-pointer">Auto matching for Account Transaction History (Debit)</Label>
            <Info className="h-4 w-4 text-gray-400 shrink-0" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Advance Paid Dialog ──────────────────────────────────────────────────────
function AdvancePaidDialog({
  open, onOpenChange, debitAmount, currency, accountNo, date, remarks, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  debitAmount?: number; currency: "USD" | "KHR"
  accountNo?: string; date?: string; remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [taxId, setTaxId] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")
  const [discount, setDiscount] = useState("")
  const [autoMatch, setAutoMatch] = useState(false)

  const { getRule, setRule } = useBankAutoMatchStore()

  useEffect(() => {
    if (!open || !accountNo) return
    const rule = getRule(accountNo)
    if (rule && !contactId) { setContactId(rule.contactId); setContactName(rule.contactName) }
  }, [open, accountNo]) // eslint-disable-line react-hooks/exhaustive-deps

  const paid = useMemo(() => {
    if (debitAmount === undefined) return undefined
    const f = parseFloat(fee) || 0
    const d = parseFloat(discount) || 0
    return Math.max(0, debitAmount - f + d)
  }, [debitAmount, fee, discount])

  function reset() {
    setContactId(""); setContactName(""); setTaxId("")
    setDescription(""); setFee(""); setDiscount(""); setAutoMatch(false)
  }

  function handleSave() {
    if (!contactId) { toast.error("Name is required"); return }
    if (autoMatch && accountNo) setRule(accountNo, { contactId, contactName })
    onConfirm({
      fromContactId: contactId,
      fromName: contactName,
      purpose: "Advance Paid",
      description,
      fee: parseFloat(fee) || 0,
      discount: parseFloat(discount) || 0,
      received: paid,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Advance Paid</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Name" required>
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <ContactCombobox
                  value={contactId}
                  onSelect={(c) => { setContactId(c.id); setContactName(c.displayName); setTaxId(c.taxId || "") }}
                  placeholder="Search Contacts name"
                />
              </div>
              <span className="text-sm text-blue-600 whitespace-nowrap shrink-0">Tax ID: {taxId}</span>
            </div>
          </FieldRow>
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please input the details."  />
          </FieldRow>
          <div className="bg-gray-50 rounded-lg px-4 py-3 flex items-center gap-2">
            <span className="text-sm text-gray-600 whitespace-nowrap">Fee(+)</span>
            <Input type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} className="flex-1 min-w-0 bg-white text-right" placeholder="0.00" />
            <span className="text-sm text-gray-600 whitespace-nowrap">Discount(+)</span>
            <Input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} className="flex-1 min-w-0 bg-white text-right" placeholder="0.00" />
            <span className="text-sm text-gray-600 whitespace-nowrap">Paid</span>
            <Input type="text" value={paid !== undefined ? `${sym}${paid.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}` : ""} readOnly className="flex-1 min-w-0 bg-gray-100 cursor-default text-right" />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="adv-paid-auto" checked={autoMatch} onCheckedChange={(v) => setAutoMatch(v === true)} />
            <Label htmlFor="adv-paid-auto" className="text-sm cursor-pointer">Auto matching for Account Transaction History (Debit)</Label>
            <Info className="h-4 w-4 text-gray-400 shrink-0" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Loan Repayment Dialog ────────────────────────────────────────────────────
function LoanRepaymentDialog({
  open, onOpenChange, currency, date, remarks, debitAmount, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  date?: string; remarks?: string; debitAmount?: number; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [loanId, setLoanId] = useState("")
  const [principal, setPrincipal] = useState("")
  const [interest, setInterest] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")

  const loans = useMemo(() => mockLoans.filter((l) => l.currency === currency), [currency])

  function reset() { setLoanId(""); setPrincipal(""); setInterest(""); setDescription(""); setFee("") }

  function handleSave() {
    const loan = loans.find((l) => l.id === loanId)
    onConfirm({
      purpose: "Loan Repayment",
      description: description || `Loan repayment: ${loan?.accountNickname || ""}`,
      loanAccountId: loanId,
      fee: parseFloat(fee) || 0,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Loan Repayment</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Loan Account">
            <Select value={loanId} onValueChange={setLoanId}>
              <SelectTrigger ><SelectValue placeholder="Please select" /></SelectTrigger>
              <SelectContent>
                {loans.length === 0
                  ? <SelectItem value="_none" disabled>No {currency} loan accounts</SelectItem>
                  : loans.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.accountNickname || l.accountNo} — {sym}{l.loanBalance.toLocaleString()}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="Principal"><AmountInput value={principal} onChange={setPrincipal} sym={sym} /></FieldRow>
          <FieldRow label="Interest"><AmountInput value={interest} onChange={setInterest} sym={sym} /></FieldRow>
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please enter description"  />
          </FieldRow>
          <FieldRow label="Fee"><AmountInput value={fee} onChange={setFee} sym={sym} /></FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Deposit Investment Dialog ────────────────────────────────────────────────
function DepositInvestmentDialog({
  open, onOpenChange, currency, date, remarks, debitAmount, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  date?: string; remarks?: string; debitAmount?: number; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [depositId, setDepositId] = useState("")
  const [investmentAmount, setInvestmentAmount] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")

  const deposits = useMemo(() => mockTimeDeposits.filter((d) => d.currency === currency), [currency])

  function reset() { setDepositId(""); setInvestmentAmount(""); setDescription(""); setFee("") }

  function handleSave() {
    if (!depositId) { toast.error("Deposit Account is required"); return }
    const dep = deposits.find((d) => d.id === depositId)
    onConfirm({
      purpose: "Deposit Investment",
      description: description || `Deposit investment: ${dep?.accountNickname || ""}`,
      depositAccountId: depositId,
      fee: parseFloat(fee) || 0,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Deposit Investment</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Deposit Account" required>
            <Select value={depositId} onValueChange={setDepositId}>
              <SelectTrigger ><SelectValue placeholder="Please select" /></SelectTrigger>
              <SelectContent>
                {deposits.length === 0
                  ? <SelectItem value="_none" disabled>No {currency} deposit accounts</SelectItem>
                  : deposits.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.accountNickname || d.accountNo} — {sym}{d.balance.toLocaleString()}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="Investment Amount"><AmountInput value={investmentAmount} onChange={setInvestmentAmount} sym={sym} /></FieldRow>
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please enter description"  />
          </FieldRow>
          <FieldRow label="Fee"><AmountInput value={fee} onChange={setFee} sym={sym} /></FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Interest Paid Dialog ─────────────────────────────────────────────────────
function InterestPaidDialog({
  open, onOpenChange, date, remarks, debitAmount, currency, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  date?: string; remarks?: string; debitAmount?: number; currency?: "USD" | "KHR"; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [description, setDescription] = useState("")

  function reset() { setDescription("") }

  function handleSave() {
    onConfirm({ purpose: "Interest Paid", description })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Interest Paid</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please enter description"  />
          </FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Transfer between My Accounts (Debit) Dialog ──────────────────────────────
function TransferBetweenAccountsDialog({
  open, onOpenChange, debitAmount, currency, currentAccountNo, date, remarks, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  debitAmount?: number; currency: "USD" | "KHR"
  currentAccountNo?: string
  date?: string; remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [bankFilter, setBankFilter] = useState("all")
  const [showEqual, setShowEqual] = useState(false)
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null)
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")

  // Debit side: look for matching CREDIT transactions in other accounts
  const creditTxns = useMemo(() => {
    let list = mockBankTransactions.filter((t) => {
      if (t.currency !== currency) return false
      if (t.deposit <= 0) return false
      if (currentAccountNo && t.accountNo === currentAccountNo) return false
      return true
    })
    if (bankFilter !== "all") list = list.filter((t) => t.bank === bankFilter)
    if (showEqual && debitAmount !== undefined) list = list.filter((t) => t.deposit === debitAmount)
    return list
  }, [currency, currentAccountNo, bankFilter, showEqual, debitAmount])

  const banks = useMemo(() =>
    Array.from(new Set(mockBankTransactions.filter((t) => t.currency === currency && t.deposit > 0).map((t) => t.bank))).sort(),
    [currency]
  )

  function reset() { setBankFilter("all"); setShowEqual(false); setSelectedTxnId(null); setDescription(""); setFee("") }

  function handleSave() {
    if (!selectedTxnId) { toast.error("Please select the matching credit transaction"); return }
    const txn = creditTxns.find((t) => t.id === selectedTxnId)
    onConfirm({
      purpose: "Transfer between My Accounts",
      fromName: txn ? `${txn.bank} ${txn.accountNo}` : "",
      description: description || `Transfer to ${txn?.accountNickname || txn?.accountNo || ""}`,
      fee: parseFloat(fee) || 0,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Transfer between My Accounts</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={currentAccountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <div className="flex items-center gap-2">
            <Select value={bankFilter} onValueChange={setBankFilter}>
              <SelectTrigger className="w-32"><SelectValue placeholder="All Banks" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Banks</SelectItem>
                {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1.5 ml-auto">
              <Checkbox id="debit-show-equal" checked={showEqual} onCheckedChange={(v) => setShowEqual(v === true)} />
              <Label htmlFor="debit-show-equal" className="text-xs cursor-pointer">
                Show equal amounts{debitAmount !== undefined ? ` (${sym}${debitAmount.toLocaleString(undefined, { minimumFractionDigits: dec })})` : ""}
              </Label>
            </div>
          </div>
          <div className="border rounded max-h-[260px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 text-xs">
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead className="text-right">Deposit</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {creditTxns.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center text-gray-400 py-8 text-xs">No matching credit transactions found.</TableCell></TableRow>
                ) : creditTxns.map((t) => {
                  const isSelected = selectedTxnId === t.id
                  return (
                    <TableRow
                      key={t.id}
                      className={cn("cursor-pointer text-xs", isSelected && "bg-blue-50")}
                      onClick={() => setSelectedTxnId(isSelected ? null : t.id)}
                    >
                      <TableCell><Checkbox checked={isSelected} onCheckedChange={() => setSelectedTxnId(isSelected ? null : t.id)} /></TableCell>
                      <TableCell>{t.date}</TableCell>
                      <TableCell>{t.bank} {t.accountNickname || t.accountNo}</TableCell>
                      <TableCell className="text-right font-medium text-emerald-600">
                        {sym}{t.deposit.toLocaleString(undefined, { minimumFractionDigits: dec })}
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate text-gray-500" title={t.remarks}>{t.remarks}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please enter description"  />
          </FieldRow>
          <FieldRow label="Fee"><AmountInput value={fee} onChange={setFee} sym={sym} /></FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Withdrawal to Cash Book Dialog ───────────────────────────────────────────
function WithdrawalToCashBookDialog({
  open, onOpenChange, date, remarks, debitAmount, currency, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  date?: string; remarks?: string; debitAmount?: number; currency?: "USD" | "KHR"; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [description, setDescription] = useState("")

  function reset() { setDescription("") }

  function handleSave() {
    onConfirm({ purpose: "Withdrawal to Cash Book", description })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Withdrawal to Cash Book</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please enter description"  />
          </FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Cash out to Cash Advances Dialog ────────────────────────────────────────
function CashOutToCashAdvancesDialog({
  open, onOpenChange, currency, date, remarks, debitAmount, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  date?: string; remarks?: string; debitAmount?: number; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [ledgerId, setLedgerId] = useState("")
  const ledgers = useMemo(() => mockCashAdvances.filter((l) => l.currency === currency && l.isActive), [currency])

  function reset() { setLedgerId("") }

  function handleSave() {
    if (!ledgerId) { toast.error("Cash Advances Ledger is required"); return }
    const ledger = ledgers.find((l) => l.id === ledgerId)
    onConfirm({
      purpose: "Cash out to Cash Advances",
      description: `Cash out to ${ledger?.name || ""}`,
      cashAdvanceLedgerId: ledgerId,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Cash out to Cash Advances</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Cash Advances Ledger" required>
            <Select value={ledgerId} onValueChange={setLedgerId}>
              <SelectTrigger ><SelectValue placeholder="Please select" /></SelectTrigger>
              <SelectContent>
                {ledgers.length === 0
                  ? <SelectItem value="_none" disabled>No active {currency} ledgers</SelectItem>
                  : ledgers.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name} — {sym}{Math.abs(l.balance).toLocaleString()} balance
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Other Transactions Dialog (Debit) ────────────────────────────────────────
function OtherTransactionsDialog({
  open, onOpenChange, date, remarks, debitAmount, currency, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  date?: string; remarks?: string; debitAmount?: number; currency?: "USD" | "KHR"; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [purposeId, setPurposeId] = useState("")
  const [description, setDescription] = useState("")
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [autoMatch, setAutoMatch] = useState(false)

  const debitPurposes = useActivePurposesByDirection("debit")

  function reset() { setPurposeId(""); setDescription(""); setContactId(""); setContactName(""); setAutoMatch(false) }

  function handleSave() {
    if (!purposeId) { toast.error("Purpose/Account is required"); return }
    const purposeItem = debitPurposes.find((p) => p.id === purposeId)
    onConfirm({
      purpose: purposeItem?.name || purposeId,
      description,
      fromContactId: contactId || undefined,
      fromName: contactName || undefined,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Other Transactions</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={debitAmount} sym={sym} dec={dec} color="red" />
          <FieldRow label="Purpose/Account" required>
            <Select value={purposeId} onValueChange={setPurposeId}>
              <SelectTrigger ><SelectValue placeholder="Please select" /></SelectTrigger>
              <SelectContent>
                {debitPurposes.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please enter description"  />
          </FieldRow>
          <FieldRow label="To">
            <ContactCombobox
              value={contactId}
              onSelect={(c) => { setContactId(c.id); setContactName(c.displayName) }}
              placeholder="Search Contacts name"
            />
          </FieldRow>
          <div className="flex items-center gap-2">
            <Checkbox id="debit-other-auto" checked={autoMatch} onCheckedChange={(v) => setAutoMatch(v === true)} />
            <Label htmlFor="debit-other-auto" className="text-sm cursor-pointer">Auto matching for Account Transaction History(Debit)</Label>
            <Info className="h-4 w-4 text-gray-400 shrink-0" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Shared dialogs orchestrator ──────────────────────────────────────────────
interface DebitPurposeDialogsProps {
  activePurpose: DebitPurposeType | null
  onClose: () => void
  currency: "USD" | "KHR"
  debitAmount?: number
  accountNo?: string
  date?: string
  remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}

function DebitPurposeDialogs({ activePurpose, onClose, currency, debitAmount, accountNo, date, remarks, onConfirm }: DebitPurposeDialogsProps) {
  const close = (v: boolean) => { if (!v) onClose() }
  return (
    <>
      <ApPaidDialog open={activePurpose === "ap-paid"} onOpenChange={close} debitAmount={debitAmount} currency={currency} accountNo={accountNo} date={date} remarks={remarks} onConfirm={onConfirm} />
      <AdvancePaidDialog open={activePurpose === "advance-paid"} onOpenChange={close} debitAmount={debitAmount} currency={currency} accountNo={accountNo} date={date} remarks={remarks} onConfirm={onConfirm} />
      <LoanRepaymentDialog open={activePurpose === "loan-repayment"} onOpenChange={close} currency={currency} date={date} remarks={remarks} debitAmount={debitAmount} accountNo={accountNo} onConfirm={onConfirm} />
      <DepositInvestmentDialog open={activePurpose === "deposit-investment"} onOpenChange={close} currency={currency} date={date} remarks={remarks} debitAmount={debitAmount} accountNo={accountNo} onConfirm={onConfirm} />
      <InterestPaidDialog open={activePurpose === "interest-paid"} onOpenChange={close} date={date} remarks={remarks} debitAmount={debitAmount} currency={currency} accountNo={accountNo} onConfirm={onConfirm} />
      <TransferBetweenAccountsDialog open={activePurpose === "transfer-between-accounts"} onOpenChange={close} debitAmount={debitAmount} currency={currency} currentAccountNo={accountNo} date={date} remarks={remarks} onConfirm={onConfirm} />
      <WithdrawalToCashBookDialog open={activePurpose === "withdrawal-to-cashbook"} onOpenChange={close} date={date} remarks={remarks} debitAmount={debitAmount} currency={currency} accountNo={accountNo} onConfirm={onConfirm} />
      <CashOutToCashAdvancesDialog open={activePurpose === "cash-out-to-cash-advances"} onOpenChange={close} currency={currency} date={date} remarks={remarks} debitAmount={debitAmount} accountNo={accountNo} onConfirm={onConfirm} />
      <OtherTransactionsDialog open={activePurpose === "other-transactions"} onOpenChange={close} date={date} remarks={remarks} debitAmount={debitAmount} currency={currency} accountNo={accountNo} onConfirm={onConfirm} />
    </>
  )
}

// ── Single-row debit confirm flow (Popover trigger) ──────────────────────────
interface DebitConfirmPurposeFlowProps {
  debitAmount: number
  currency: "USD" | "KHR"
  accountNo: string
  date?: string
  remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}

export function DebitConfirmPurposeFlow({ debitAmount, currency, accountNo, date, remarks, onConfirm }: DebitConfirmPurposeFlowProps) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [activePurpose, setActivePurpose] = useState<DebitPurposeType | null>(null)

  function selectPurpose(p: DebitPurposeType) {
    setPanelOpen(false)
    setActivePurpose(p)
  }

  return (
    <>
      <Popover open={panelOpen} onOpenChange={setPanelOpen}>
        <PopoverTrigger asChild>
          <Button size="sm" variant="outline" className="h-[30px] text-xs">Confirm</Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 p-0">
          <PurposeGroupsList
            groups={DEBIT_PURPOSE_GROUPS as PurposeGroupDef[]}
            onSelect={(p) => selectPurpose(p as DebitPurposeType)}
          />
        </PopoverContent>
      </Popover>

      <DebitPurposeDialogs
        activePurpose={activePurpose}
        onClose={() => setActivePurpose(null)}
        currency={currency}
        debitAmount={debitAmount}
        accountNo={accountNo}
        date={date}
        remarks={remarks}
        onConfirm={(overrides) => { onConfirm(overrides); setActivePurpose(null) }}
      />
    </>
  )
}

// ── Bulk debit confirm flow (flat form dialog) ───────────────────────────────
const ALL_DEBIT_PURPOSES = DEBIT_PURPOSE_GROUPS.flatMap((g) => g.items)

interface BulkDebitConfirmPurposeFlowProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  onConfirm: (overrides: ConfirmOverrides) => void
}

export function BulkDebitConfirmPurposeFlow({ open, onOpenChange, onConfirm }: BulkDebitConfirmPurposeFlowProps) {
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [purpose, setPurpose] = useState("")
  const [projectSite, setProjectSite] = useState("")
  const [description, setDescription] = useState("")

  function reset() {
    setContactId(""); setContactName(""); setPurpose(""); setProjectSite(""); setDescription("")
  }

  function handleSave() {
    if (!purpose) { toast.error("Purpose is required"); return }
    onConfirm({
      fromContactId: contactId || undefined,
      fromName: contactName || undefined,
      purpose,
      projectSite: projectSite || undefined,
      description: description || undefined,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Bulk Debit Confirmation</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <BulkFieldRow label="To">
            <ContactCombobox
              value={contactId}
              onSelect={(c) => { setContactId(c.id); setContactName(c.displayName) }}
              placeholder="Search Contact Name"
            />
          </BulkFieldRow>
          <BulkFieldRow label="Purpose" required>
            <Select value={purpose} onValueChange={setPurpose}>
              <SelectTrigger ><SelectValue placeholder="Please select" /></SelectTrigger>
              <SelectContent>
                {ALL_DEBIT_PURPOSES.map((p) => (
                  <SelectItem key={p.key} value={p.label}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </BulkFieldRow>
          <BulkFieldRow label="Project/Site">
            <Select value={projectSite} onValueChange={setProjectSite}>
              <SelectTrigger ><SelectValue placeholder="Please select" /></SelectTrigger>
              <SelectContent>
                {mockProjects.map((p) => (
                  <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </BulkFieldRow>
          <BulkFieldRow label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please input the details"  />
          </BulkFieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
